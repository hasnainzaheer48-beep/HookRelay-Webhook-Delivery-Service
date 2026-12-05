/**
 * Seed script: 3 endpoints + 500 events + 1500 deliveries (one per event per
 * endpoint) with a realistic mix of statuses and fake delivery attempts.
 *
 * Attaches the data to a user you already registered through the UI:
 *   SEED_USER_EMAIL=you@example.com pnpm --filter @hookrelay/shared db:seed
 *
 * Safe to re-run: it deletes its own earlier rows first. Seeded rows are tagged
 *   - endpoints: description starts with "[seed]"
 *   - events:    idempotencyKey starts with "seed-"
 * Deliveries and attempts disappear with them through onDelete: Cascade.
 */
import "dotenv/config"
import { randomBytes, randomUUID } from "node:crypto"
import { prisma } from "../src/prisma"
import { DeliveryStatus, EndpointStatus } from "../src/generated/prisma/enums"

const EVENT_COUNT = 500
const SEED_TAG = "[seed]"
const MAX_ATTEMPTS = 5
const DAYS_OF_HISTORY = 14

const EVENT_TYPES = [
  "invoice.paid",
  "invoice.failed",
  "user.created",
  "user.deleted",
  "order.shipped",
  "subscription.renewed",
] as const

// Three endpoints with different "health", so filters have something to filter.
const ENDPOINTS = [
  {
    url: "https://seed.example.com/hooks/billing",
    description: `${SEED_TAG} Billing service (healthy)`,
    status: EndpointStatus.active,
    rateLimitPerSec: 20,
    weights: { delivered: 80, retrying: 8, failed: 5, pending: 7 },
  },
  {
    url: "https://seed.example.com/hooks/crm",
    description: `${SEED_TAG} CRM sync (some trouble)`,
    status: EndpointStatus.active,
    rateLimitPerSec: 10,
    weights: { delivered: 65, retrying: 12, failed: 13, pending: 10 },
  },
  {
    url: "https://seed.example.com/hooks/legacy",
    description: `${SEED_TAG} Legacy system (flaky, paused)`,
    status: EndpointStatus.paused,
    rateLimitPerSec: 2,
    weights: { delivered: 40, retrying: 15, failed: 35, pending: 10 },
  },
] satisfies {
  url: string
  description: string
  status: EndpointStatus
  rateLimitPerSec: number
  weights: Record<DeliveryStatus, number>
}[]

const FAILURES = [
  { statusCode: 500, error: null, responseBody: "Internal Server Error" },
  { statusCode: 502, error: null, responseBody: "Bad Gateway" },
  { statusCode: 503, error: null, responseBody: "Service Unavailable" },
  { statusCode: 429, error: null, responseBody: "Too Many Requests" },
  { statusCode: null, error: "Request timed out after 10000ms", responseBody: null },
  { statusCode: null, error: "connect ECONNREFUSED", responseBody: null },
]

// ---------- small helpers ----------

const rand = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min

const pick = <T>(items: readonly T[]): T => items[rand(0, items.length - 1)]

function pickStatus(weights: Record<DeliveryStatus, number>): DeliveryStatus {
  const total = Object.values(weights).reduce((a, b) => a + b, 0)
  let roll = Math.random() * total
  for (const [status, weight] of Object.entries(weights)) {
    roll -= weight
    if (roll < 0) return status as DeliveryStatus
  }
  return DeliveryStatus.delivered
}

async function insertInChunks<T>(
  rows: T[],
  insert: (chunk: T[]) => Promise<unknown>,
  size = 500,
) {
  for (let i = 0; i < rows.length; i += size) {
    await insert(rows.slice(i, i + size))
  }
}

function makePayload(type: string, n: number) {
  return {
    id: `evt_seed_${n}`,
    type,
    data: {
      customer_id: `cus_${rand(1000, 9999)}`,
      amount: rand(500, 50_000),
      currency: pick(["usd", "eur", "pkr"]),
      reference: randomBytes(4).toString("hex"),
    },
  }
}

/** Builds the fake attempts for one delivery, based on its final status. */
function buildAttempts(deliveryId: string, createdAt: Date, status: DeliveryStatus) {
  let failures = 0
  let succeeds = false

  if (status === DeliveryStatus.delivered) {
    failures = Math.random() < 0.8 ? 0 : rand(1, 3) // most succeed first time
    succeeds = true
  } else if (status === DeliveryStatus.failed) {
    failures = MAX_ATTEMPTS // gave up after the maximum
  } else if (status === DeliveryStatus.retrying) {
    failures = rand(1, 3) // failed so far, another try is scheduled
  } // pending: no attempts yet

  const attempts: {
    id: string
    deliveryId: string
    attemptNumber: number
    statusCode: number | null
    responseBody: string | null
    error: string | null
    latencyMs: number
    startedAt: Date
  }[] = []

  let time = createdAt.getTime()
  for (let n = 1; n <= failures; n++) {
    const failure = pick(FAILURES)
    time += 2 ** n * 30_000 // exponential-ish gap between attempts
    attempts.push({
      id: randomUUID(),
      deliveryId,
      attemptNumber: n,
      ...failure,
      latencyMs: failure.statusCode === null ? 10_000 : rand(40, 900),
      startedAt: new Date(time),
    })
  }
  if (succeeds) {
    time += 2 ** (failures + 1) * 30_000
    attempts.push({
      id: randomUUID(),
      deliveryId,
      attemptNumber: failures + 1,
      statusCode: 200,
      responseBody: '{"ok":true}',
      error: null,
      latencyMs: rand(40, 900),
      startedAt: new Date(time),
    })
  }
  return attempts
}

// ---------- main ----------

async function main() {
  const email = process.env.SEED_USER_EMAIL
  if (!email) {
    throw new Error(
      "Set SEED_USER_EMAIL to the email of a user you already registered in the app.",
    )
  }
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    throw new Error(`No user with email ${email}. Sign up in the app first.`)
  }
  const userId = user.id

  console.log("Removing earlier seed data...")
  await prisma.event.deleteMany({
    where: { userId, idempotencyKey: { startsWith: "seed-" } },
  })
  await prisma.endpoint.deleteMany({
    where: { userId, description: { startsWith: SEED_TAG } },
  })

  // IDs are generated here so we can build children without reading parents back.
  const endpoints = ENDPOINTS.map((e) => ({
    id: randomUUID(),
    userId,
    url: e.url,
    description: e.description,
    secret: `whsec_${randomBytes(32).toString("base64")}`,
    eventTypes: [] as string[], // empty = receives every event type
    status: e.status,
    rateLimitPerSec: e.rateLimitPerSec,
    weights: e.weights,
  }))

  const now = Date.now()
  const events = Array.from({ length: EVENT_COUNT }, (_, i) => {
    const type = pick(EVENT_TYPES)
    return {
      id: randomUUID(),
      userId,
      type,
      payload: makePayload(type, i),
      idempotencyKey: `seed-${i}`,
      createdAt: new Date(now - rand(0, DAYS_OF_HISTORY * 24 * 60) * 60_000),
    }
  })

  const deliveries = []
  const attempts = []
  for (const event of events) {
    for (const endpoint of endpoints) {
      const status = pickStatus(endpoint.weights)
      const deliveryId = randomUUID()
      const deliveryAttempts = buildAttempts(deliveryId, event.createdAt, status)
      const last = deliveryAttempts.at(-1)

      deliveries.push({
        id: deliveryId,
        eventId: event.id,
        endpointId: endpoint.id,
        status,
        attemptCount: deliveryAttempts.length,
        nextAttemptAt:
          status === DeliveryStatus.retrying
            ? new Date(now + rand(1, 30) * 60_000)
            : null,
        lastStatusCode: last?.statusCode ?? null,
        deliveredAt:
          status === DeliveryStatus.delivered && last
            ? new Date(last.startedAt.getTime() + last.latencyMs)
            : null,
        createdAt: event.createdAt,
      })
      attempts.push(...deliveryAttempts)
    }
  }

  console.log(
    `Inserting ${endpoints.length} endpoints, ${events.length} events, ` +
      `${deliveries.length} deliveries, ${attempts.length} attempts...`,
  )

  // Parents before children, because of the foreign keys.
  await prisma.endpoint.createMany({
    data: endpoints.map(({ weights, ...row }) => row),
  })
  await insertInChunks(events, (data) => prisma.event.createMany({ data }))
  await insertInChunks(deliveries, (data) => prisma.delivery.createMany({ data }))
  await insertInChunks(attempts, (data) => prisma.deliveryAttempt.createMany({ data }))

  const byStatus = await prisma.delivery.groupBy({
    by: ["status"],
    where: { endpoint: { userId, description: { startsWith: SEED_TAG } } },
    _count: true,
  })
  console.log("Done. Deliveries by status:")
  for (const row of byStatus) console.log(`  ${row.status}: ${row._count}`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())