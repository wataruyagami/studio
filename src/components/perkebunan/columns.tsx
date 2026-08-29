
'use client';

import { ColumnDef } from '@tanstack/react-table';
import { SectorObject } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { formatShortAddress } from '@/lib/utils';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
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

import { useRouter } from 'next/navigation';
import { canEditSectorObject, canDeleteDocument } from '@/lib/role-permissions';

const RowActions = ({ row, onDelete }: { row: any, onDelete: (id: string) => void }) => {
  const item = row.original as SectorObject;
  const router = useRouter();
  const { user } = useUser();
  const { toast } = useToast();

  const canEdit = canEditSectorObject(user);
  const canDelete = canDeleteDocument(user);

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
          <DropdownMenuItem onClick={() => router.push(`/perkebunan/${item.id}`)}>View details</DropdownMenuItem>
          <DropdownMenuItem
            disabled={!canEdit}
            onSelect={() => router.push(`/perkebunan/${item.id}/edit`)}
          >
            Edit
          </DropdownMenuItem>
          <AlertDialogTrigger asChild>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              disabled={!canDelete}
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
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Nama Perusahaan" />
    ),
  },
  {
    accessorKey: 'subType',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Kategori" />
    ),
  },
  {
    accessorKey: 'location',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Alamat" />
    ),
    cell: ({ row }) => {
      return formatShortAddress(row.getValue('location'));
    },
  },
  {
    accessorKey: 'owner',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Pemilik" />
    ),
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
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Tanggal" />
    ),
    cell: ({ row }) => {
      const createdAt = row.original.createdAt;
      if (!createdAt) return '-';
      const date = createdAt.toDate ? createdAt.toDate() : new Date(createdAt.seconds ? createdAt.seconds * 1000 : createdAt);
      return format(date, 'dd MMM yyyy', { locale: id });
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => <RowActions row={row} onDelete={onDelete} />,
  },
];
