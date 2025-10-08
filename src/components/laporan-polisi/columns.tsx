
'use client';

import { ColumnDef } from '@tanstack/react-table';
import { CriminalCase } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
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
import { format } from 'date-fns';

const StatusBadge = ({ status }: { status: CriminalCase['status_perkara'] }) => {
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

  return <Badge variant={variant} className={cn("whitespace-nowrap", statusColor)}>{status}</Badge>;
};

const RowActions = ({ row }: { row: any }) => {
  const caseItem = row.original as CriminalCase;
  const { user } = useUser();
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
          disabled={user?.role !== 'Admin'}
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
    accessorKey: 'nomor_laporan',
    header: 'Nomor LP',
    cell: ({ row }) => <div className="truncate w-32">{row.getValue('nomor_laporan')}</div>
  },
  {
    accessorKey: 'perkara',
    header: 'Perkara',
    cell: ({ row }) => <div className="truncate w-48">{row.getValue('perkara')}</div>
  },
   {
    accessorKey: 'tanggal_laporan',
    header: 'Tanggal',
    cell: ({ row }) => {
      const value = row.getValue('tanggal_laporan') as any;
      if (!value) return null;
      // Firestore Timestamps have a toDate() method.
      const date = value.toDate ? value.toDate() : new Date(value);
      try {
        return format(date, 'dd/MM/yy');
      } catch (e) {
        return "Invalid Date";
      }
    },
  },
  {
    accessorKey: 'status_perkara',
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.getValue('status_perkara')} />,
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
