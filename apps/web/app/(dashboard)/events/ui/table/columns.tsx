"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { type DataTableFeatures } from "../../../../../components/ui/data-table-features"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";


export interface Event {
  id: string;
  type: string;
  createdAt: Date; 
  idempotencyKey: string | null;
}


// Use `accessor` for data columns and `display` for columns without one.
const columnHelper = createColumnHelper<DataTableFeatures, Event>()

export const columns = columnHelper.columns([
    columnHelper.accessor("id", {
      header: "Id",
    }),
    columnHelper.accessor("type", {
      header: "Type",
    }),
  columnHelper.accessor("idempotencyKey", {
    header: "Idempotency Key",
  }),

  columnHelper.accessor("createdAt", {
    header: "Created At",
     cell: ({getValue}) => (getValue()? getValue()?.toLocaleDateString() : '-')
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
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push(`/events/${event.id}`)} >View Details</DropdownMenuItem>
                         
           
          </DropdownMenuContent>
        </DropdownMenu>
                
      )
    },
  }),
])