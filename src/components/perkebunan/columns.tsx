
'use client';

import { ColumnDef } from '@tanstack/react-table';
import { SectorObject } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Trash2 } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';

type ColumnsProps = {
  onDelete: (id: string) => void;
};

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

const RowActions = ({ row, onDelete }: { row: any, onDelete: (id: string) => void }) => {
  const item = row.original as SectorObject;
  const { user } = useUser();
  const { toast } = useToast();

  return (
    <AlertDialog>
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
          <DropdownMenuItem
            disabled={user?.role !== 'Admin'}
            onSelect={() => window.location.href = `/perkebunan/${item.id}/edit`}
          >
            Edit
          </DropdownMenuItem>
          <AlertDialogTrigger asChild>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              disabled={user?.role !== 'Admin'}
              onSelect={(e) => e.preventDefault()}
            >
              <Trash2 className="mr-2 h-4 w-4"/> Delete
            </DropdownMenuItem>
          </AlertDialogTrigger>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialogContent>
          <AlertDialogHeader>
              <AlertDialogTitle>Anda Yakin?</AlertDialogTitle>
              <AlertDialogDescription>
                  Tindakan ini tidak dapat dibatalkan. Ini akan menghapus data perkebunan secara permanen.
              </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction onClick={() => onDelete(item.id)}>Lanjutkan</AlertDialogAction>
          </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export const columns = ({ onDelete }: ColumnsProps): ColumnDef<SectorObject>[] => [
  {
    accessorKey: 'name',
    header: 'Nama Perusahaan',
  },
  {
    accessorKey: 'subType',
    header: 'Kategori',
  },
  {
    accessorKey: 'location',
    header: 'Lokasi',
  },
  {
    accessorKey: 'owner',
    header: 'Pemilik',
  },
  {
    accessorKey: 'legalStatus',
    header: 'Legalitas',
    cell: ({ row }) => {
      const status = row.original.legalStatus || 'Belum diketahui';
      return (
        <Badge variant={status === 'Legal' ? 'default' : status === 'Illegal' ? 'destructive' : 'secondary'}>
          {status}
        </Badge>
      );
    }
  },
    {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.getValue('status')} />,
  },
  {
    id: 'actions',
    cell: ({ row }) => <RowActions row={row} onDelete={onDelete} />,
  },
];
