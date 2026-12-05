"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { type DataTableFeatures } from "../../../../../../../components/ui/data-table-features"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";


export interface DeliveryAttempt {
    id:string
    deliveryId:string   
    attemptNumber: number     
    statusCode: number | null
    responseBody  :string | null 
    error: string | null
    latencyMs: number | null    
}


// Use `accessor` for data columns and `display` for columns without one.
const columnHelper = createColumnHelper<DataTableFeatures, DeliveryAttempt>()

export const columns = columnHelper.columns([
    columnHelper.accessor("id", {
      header: "Id",
    }),
    columnHelper.accessor("deliveryId", {
      header: "Delivery Id",
    }),
  columnHelper.accessor("attemptNumber", {
    header: "Attempt Number",
  }),
  columnHelper.accessor("statusCode", {
    header: "Status Code",
  }),
  columnHelper.accessor("responseBody", {
    header: "Response Body",
  }),
  columnHelper.accessor("error", {
    header: "Error",
  }),

  columnHelper.accessor("latencyMs", {
    header: "Latency Ms",
  }),
  

  columnHelper.display({
    id: "actions",
    cell: ({ row }) => {
      const event = row.original
        const router = useRouter()
      
      return (
       <DropdownMenu>
               <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => navigator.clipboard.writeText(event.id)}
              >
              Copy Endpoint ID
            </DropdownMenuItem>   
          </DropdownMenuContent>
        </DropdownMenu>
                
      )
    },
  }),
])