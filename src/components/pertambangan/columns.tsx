'use client';

import { ColumnDef } from '@tanstack/react-table';
import { SectorObject } from '@/lib/types';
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

const StatusBadge = ({ status }: { status: SectorObject['status'] }) => {
  const variant: 'default' | 'secondary' | 'destructive' | 'outline' =
    status === 'active'
      ? 'default'
      : status === 'disputed'
      ? 'destructive'
      : 'secondary';
  
  const statusColor = status === 'active' ? 'bg-green-500 hover:bg-green-600' : '';

  return <Badge variant={variant} className={statusColor}>{status}</Badge>;
};

const RowActions = ({ row }: { row: any }) => {
  const item = row.original as SectorObject;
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
        <DropdownMenuItem onClick={() => navigator.clipboard.writeText(item.id)}>
          Copy Object ID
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

export const columns: ColumnDef<SectorObject>[] = [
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
    accessorKey: 'name',
    header: 'Nama Objek',
  },
  {
    accessorKey: 'location',
    header: 'Lokasi',
  },
  {
    accessorKey: 'area',
    header: 'Luas (Ha)',
    cell: ({ row }) => `${row.getValue('area')} Ha`,
  },
  {
    accessorKey: 'owner',
    header: 'Pemilik',
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.getValue('status')} />,
  },
  {
    id: 'actions',
    cell: ({ row }) => <RowActions row={row} />,
  },
];
