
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
import { MoreHorizontal } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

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

const RowActions = ({ row }: { row: any }) => {
  const item = row.original as User;
  const { user: currentUser } = useUser();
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
        <DropdownMenuItem onClick={() => navigator.clipboard.writeText(item.email)}>
          Copy Email
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>Edit</DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive"
          disabled={currentUser?.role !== 'Admin'}
          onClick={() => toast({ title: "Action Disabled", description: "Delete action is for administrators only."})}
        >
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export const columns: ColumnDef<User>[] = [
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
    header: 'Last Login',
    cell: ({ row }) => {
        const lastLogin = row.getValue('lastLogin') as Date | undefined;
        if (!lastLogin) return <span className="text-muted-foreground">-</span>;
        return format(new Date(lastLogin), 'dd MMM yyyy, HH:mm', { locale: id });
    }
  },
  {
    id: 'actions',
    cell: ({ row }) => <RowActions row={row} />,
  },
];
