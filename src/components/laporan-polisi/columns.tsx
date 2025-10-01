'use client';

import { ColumnDef } from '@tanstack/react-table';
import { CriminalCase } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const StatusBadge = ({ status }: { status: CriminalCase['status'] }) => {
  const variant: 'default' | 'secondary' | 'destructive' | 'outline' =
    status === 'P21'
      ? 'default'
      : ['Lidik', 'Sidik'].includes(status)
      ? 'outline'
      : ['Henti Lidik', 'Henti Sidik'].includes(status)
      ? 'destructive'
      : 'secondary';
  
  const statusColor = status === 'P21' ? 'bg-green-500 hover:bg-green-600' :
                      status === 'Sidik' ? 'border-amber-500 text-amber-500' :
                      '';

  return <Badge variant={variant} className={cn(statusColor)}>{status}</Badge>;
};

const RowActions = ({ row }: { row: any }) => {
  const caseItem = row.original as CriminalCase;
  const { role } = useUser();
  const { toast } = useToast();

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
        <DropdownMenuItem onClick={() => navigator.clipboard.writeText(caseItem.id)}>
          Copy Case ID
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>View details</DropdownMenuItem>
        <DropdownMenuItem>Edit</DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive"
          disabled={role !== 'administrator'}
          onClick={() => toast({ title: "Action Disabled", description: "Delete action is for administrators only."})}
        >
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export const columns: ColumnDef<CriminalCase>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected()}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'caseNumber',
    header: 'Nomor LP',
  },
  {
    accessorKey: 'date',
    header: 'Tanggal',
    cell: ({ row }) => new Date(row.getValue('date')).toLocaleDateString('id-ID'),
  },
  {
    accessorKey: 'reporter',
    header: 'Pelapor',
  },
  {
    accessorKey: 'suspect',
    header: 'Terlapor',
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.getValue('status')} />,
  },
  {
    accessorKey: 'unit',
    header: 'Unit',
  },
  {
    id: 'actions',
    cell: ({ row }) => <RowActions row={row} />,
  },
];
