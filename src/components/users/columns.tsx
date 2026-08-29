
'use client';

import { ColumnDef } from '@tanstack/react-table';
import { User } from '@/lib/types';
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
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const RoleBadge = ({ role, subRole }: { role: User['role'], subRole?: User['subRole'] }) => {
  const normRole = (role || '').trim().toLowerCase();
  const variant: 'default' | 'secondary' | 'destructive' | 'outline' =
    normRole === 'admin'
      ? 'default'
      : normRole === 'pimpinan'
      ? 'destructive'
      : 'secondary';
  
  const displayRole = normRole === 'pimpinan' && subRole ? subRole : role;

  return <Badge variant={variant} className="capitalize">{displayRole}</Badge>;
};

type ColumnsProps = {
  onDelete: (userId: string) => void;
};

import { useRouter } from 'next/navigation';
import { canDeleteDocument } from '@/lib/role-permissions';

const RowActions = ({ row, onDelete }: { row: any, onDelete: (userId: string) => void }) => {
  const item = row.original as User;
  const router = useRouter();
  const { user: currentUser } = useUser();
  const canDelete = canDeleteDocument(currentUser);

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
            <DropdownMenuLabel>Aksi</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => navigator.clipboard.writeText(item.email)}>
            Salin Email
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
                disabled={!canDelete}
                onSelect={() => router.push(`/users/${item.uid}/edit`)}
            >
                Edit Pengguna
            </DropdownMenuItem>
            <AlertDialogTrigger asChild>
                <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    disabled={!canDelete || currentUser?.uid === item.uid}
                    onSelect={(e) => e.preventDefault()}
                >
                    <Trash2 className="mr-2 h-4 w-4"/> Hapus
                </DropdownMenuItem>
            </AlertDialogTrigger>
        </DropdownMenuContent>
        </DropdownMenu>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Anda Yakin?</AlertDialogTitle>
                <AlertDialogDescription>
                    Tindakan ini tidak dapat dibatalkan. Ini akan menghapus pengguna secara permanen.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(item.uid)}>Lanjutkan</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
  );
};


export const columns = ({ onDelete }: ColumnsProps): ColumnDef<User>[] => [
  {
    accessorKey: 'name',
    header: 'Nama',
  },
  {
    accessorKey: 'email',
    header: 'Email',
  },
  {
    accessorKey: 'role',
    header: 'Role',
    cell: ({ row }) => {
        const user = row.original as User;
        return <RoleBadge role={user.role} subRole={user.subRole} />;
    },
  },
  {
    accessorKey: 'nrp',
    header: 'NRP',
  },
  {
    accessorKey: 'pangkat',
    header: 'Pangkat',
  },
  {
    header: 'Unit/Satuan',
    accessorFn: (row) => row.unit || row.satuan,
    cell: ({ row }) => {
      const user = row.original as User;
      return user.unit || user.satuan || <span className="text-muted-foreground">-</span>;
    }
  },
  {
    accessorKey: 'lastLogin',
    header: 'Last Login',
    cell: ({ row }) => {
        const lastLoginTimestamp = row.getValue('lastLogin') as any;
        if (!lastLoginTimestamp) return <span className="text-muted-foreground">-</span>;
        
        // Firestore Timestamps can be objects with seconds and nanoseconds
        const date = lastLoginTimestamp.toDate ? lastLoginTimestamp.toDate() : new Date(lastLoginTimestamp);
        
        return format(date, 'dd MMM yyyy, HH:mm', { locale: id });
    }
  },
  {
    id: 'actions',
    cell: ({ row }) => <RowActions row={row} onDelete={onDelete} />,
  },
];
