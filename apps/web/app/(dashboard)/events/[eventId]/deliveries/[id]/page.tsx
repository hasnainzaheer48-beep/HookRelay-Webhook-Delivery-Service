
import { DataTable } from "@/components/ui/data-table";
import getSession from "@/lib/session";
import { prisma } from "@hookrelay/shared";
import { notFound, redirect } from "next/navigation";
import { columns } from "./tables/columns";




export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
})
{
   const session = await getSession()
       if(!session?.user)
       {
           redirect("/auth/login")
       }
    const {id} = await params
  
    const eventData = await prisma.delivery.findFirst({
    where: {
        id
    }
   })
    
    if(!eventData)
    {
        console.log("Reached Page")
        notFound()
    }
    const {
    createdAt,
    id: ID,
    eventId,
    endpointId,
    status,
    attemptCount,
    nextAttemptAt,
    lastStatusCode,
    deliveredAt
    } = eventData;

    const attemptData = await prisma.deliveryAttempt.findMany({
        where: {
            deliveryId: id
        }
    })

    return(
            <div className="px-8 py-16 container mx-auto max-w-full space-y-8 ">
                <div>

            <div className="space-y-8 ">
                <h1 className="text-3xl font-bold ">Delivery Details</h1>
            </div>
            ID: {ID} <br />
            Event ID: {eventId} <br />
            Endpoint ID: {endpointId}<br />
            Status:  {status}<br />
            Attempt Count: {attemptCount}<br />
            Next Attempt At: {nextAttemptAt?.toLocaleDateString()} <br />
            Last Status Code: {lastStatusCode}<br />
            Delivered At: {deliveredAt?.toLocaleDateString()}<br />
            Created At: {createdAt?.toLocaleDateString()} <br />
            </div>

            <DataTable data={attemptData} columns={columns} />
            </div>
        )
}