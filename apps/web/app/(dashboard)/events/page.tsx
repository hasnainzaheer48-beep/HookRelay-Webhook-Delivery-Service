import { DataTable } from "@/components/ui/data-table";
import getSession from "@/lib/session";
import { prisma } from "@hookrelay/shared";
import { notFound, redirect } from "next/navigation";
import { columns } from "./ui/table/columns";

export default async function Page()
{
    const session = await getSession()
    if(!session)
    {
        redirect("/auth/login")
    }

    const result = await prisma.event.findMany({
        where:{
          userId: session.user.id  
        }
    })

    if(!result)
    {
        notFound()
    }

     return(
            <div className="px-8 py-16 container mx-auto max-w-5xl space-y-8  ">
    
            <div className="space-y-8 ">
                <h1 className="text-3xl font-bold ">Events</h1>
            </div>
           
            
            <DataTable columns={columns} data={result}/>
            </div>

        )
}