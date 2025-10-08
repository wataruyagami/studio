
'use client';

import { ColumnDef } from '@tanstack/react-table';
import { User } from '@/lib/types';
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
import { Edit, MoreHorizontal, Trash2 } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { useRouter } from 'next/navigation';

type ColumnsProps = {
  onDelete: (user: User) => void;
};

const RoleBadge = ({ role, subRole }: { role: User['role'], subRole?: User['subRole'] }) => {
  const variant: 'default' | 'secondary' | 'destructive' | 'outline' =
    role === 'Admin'
      ? 'default'
      : role === 'Pimpinan'
      ? 'destructive'
      : 'secondary';
  
  const displayRole = role === 'Pimpinan' && subRole ? subRole : role;

  return <Badge variant={variant} className="capitalize">{displayRole}</Badge>;
};

const RowActions = ({ user, onDelete }: { user: User, onDelete: (user: User) => void }) => {
  const { user: currentUser } = useUser();
  const router = useRouter();

  const handleEdit = () => {
    router.push(`/users/${user.uid}/edit`);
  };
  
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Aksi</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleEdit}>
          <Edit className="mr-2 h-4 w-4" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive"
          disabled={currentUser?.role !== 'Admin' || currentUser?.uid === user.uid}
          onClick={() => onDelete(user)}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Hapus
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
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
    accessorKey: 'unit',
    header: 'Unit',
  },
  {
    accessorKey: 'lastLogin',
    header: 'Login Terakhir',
    cell: ({ row }) => {
        const lastLoginValue = row.getValue('lastLogin');
        if (!lastLoginValue) return <span className="text-muted-foreground">-</span>;
        
        // Firestore Timestamps can be objects, so we need to convert them
        const lastLogin = (lastLoginValue as any).toDate ? (lastLoginValue as any).toDate() : new Date(lastLoginValue as string);
        
        if (isNaN(lastLogin.getTime())) return <span className="text-muted-foreground">-</span>;

        return format(lastLogin, 'dd MMM yyyy, HH:mm', { locale: id });
    }
  },
  {
    id: 'actions',
    cell: ({ row }) => <RowActions user={row.original} onDelete={onDelete} />,
  },
];
