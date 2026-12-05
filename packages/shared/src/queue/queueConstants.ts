export const DELIVERY_QUEUE_NAME = "deliveries"
export type DeliveryJobData = {deliveryId: string}
export type RedisRole = 'producer' | 'worker'