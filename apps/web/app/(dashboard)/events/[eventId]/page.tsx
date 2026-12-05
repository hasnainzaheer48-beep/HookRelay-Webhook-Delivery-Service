
import { DataTable } from "@/components/ui/data-table";
import getSession from "@/lib/session";
import { prisma } from "@hookrelay/shared";
import { notFound, redirect } from "next/navigation";
import { columns } from "./tables/columns";



export default async function Page({
  params,
}: {
  params: Promise<{ eventId: string }>;
})
{
   const session = await getSession()
       if(!session?.user)
       {
           redirect("/auth/login")
       }
    const {eventId} = await params
  
    const eventData = await prisma.event.findFirst({
    where: {
        userId: session?.user.id,
        id: eventId
    }
   })
    
    if(!eventData)
    {
        notFound()
    }
    const {
    createdAt,
    id: ID,
    type,
    payload,
    idempotencyKey
    } = eventData;


    //Fetching Event Delivery Data
    const deliveryData = await prisma.delivery.findMany({
        where:{
            eventId: eventId
        }
    })

    return(
            <div className="px-8 py-16 container mx-auto max-w-full space-y-8 ">
                <div>

            <div className="space-y-8 ">
                <h1 className="text-3xl font-bold ">Endpoint Details</h1>
            </div>
            ID: {ID} <br />
            Type: {type} <br />
            Idempotency Key: {idempotencyKey} <br />
            Created At: {createdAt?.toLocaleDateString()} <br />
            <hr />
            Payload: <br />
            <code className="bg-gray-300 overflow-clip">
                {JSON.stringify(payload, null, 3)}
            </code>
            </div>
            <h1 className="text-2xl font-bold ">Deliveries</h1>
            <DataTable data={deliveryData} columns={columns} />
            </div>
        )
}