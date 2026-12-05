import { Queue } from "bullmq";
import { DELIVERY_QUEUE_NAME, DeliveryJobData } from "./queueConstants";
import { createRedisConnection } from "./connection";

export const deliveryQueue = new Queue<DeliveryJobData>(
    DELIVERY_QUEUE_NAME,
    {
        connection: createRedisConnection('producer'),
        defaultJobOptions: {
            attempts: 1, // retries arrive in week 4
            removeOnComplete: { count: 1000 },
            removeOnFail: { count: 5000 },
        },
      },
)


export async function enqueueDeliveries(deliveryIds: string[]){

      if (deliveryIds.length === 0) return;

    await deliveryQueue.addBulk(
        deliveryIds.map((deliveryId)=>({
            name: 'delivery-webhook',
            data: {deliveryId},
            opts: {jobId : deliveryId}
        }))
    )
}