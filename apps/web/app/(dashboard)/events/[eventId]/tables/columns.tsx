"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { type DataTableFeatures } from "../../../../../components/ui/data-table-features"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { DeliveryStatus } from "@hookrelay/shared/src/generated/prisma/enums";


export interface Delivery {
  id: string,
  eventId: string,
  endpointId: string,
  status: DeliveryStatus,
  attemptCount: number, 
  nextAttemptAt: Date | null,
  lastStatusCode: number | null,
  deliveredAt  : Date | null,
  createdAt    :  Date,
}


// Use `accessor` for data columns and `display` for columns without one.
const columnHelper = createColumnHelper<DataTableFeatures, Delivery>()

export const columns = columnHelper.columns([
    columnHelper.accessor("id", {
      header: "Id",
    }),
    columnHelper.accessor("eventId", {
      header: "Event Id",
    }),
  columnHelper.accessor("endpointId", {
    header: "Endpoint Id",
  }),
  columnHelper.accessor("status", {
    header: "Status",
  }),
  columnHelper.accessor("attemptCount", {
    header: "Attempt Count",
  }),
  columnHelper.accessor("nextAttemptAt", {
    header: "Next Attempt At",cell: ({getValue}) => (getValue()? getValue()?.toLocaleDateString() : '-')
  }),
  columnHelper.accessor("lastStatusCode", {
    header: "Last Status Code", 
  }),
  columnHelper.accessor("deliveredAt", {
    header: "Delivered At", cell: ({getValue}) => (getValue()? getValue()?.toLocaleDateString() : '-')
  }),

  columnHelper.accessor("createdAt", {
    header: "Created At",
     cell: ({getValue}) => (getValue()? getValue()?.toLocaleDateString() : '-')
  }),
  

  columnHelper.display({
    id: "actions",
    cell: ({ row }) => {
      const delivery = row.original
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
              onClick={() => navigator.clipboard.writeText(delivery.id)}
              >
              Copy Delivery ID
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push(`/events/${delivery.eventId}/deliveries/${delivery.id}`)} >View Details</DropdownMenuItem>
                         
           
          </DropdownMenuContent>
        </DropdownMenu>
                
      )
    },
  }),
])