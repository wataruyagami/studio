
'use client';

import { ColumnDef } from '@tanstack/react-table';
import type { User } from '@/lib/types';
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
import { MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

type ColumnsConfig = {
    handleDelete: (user: User) => void;
}

export const columns = ({ handleDelete }: ColumnsConfig): ColumnDef<User>[] => {
  const router = useRouter();

  return [
    {
      accessorKey: 'name',
      header: 'Nama',
    },
    {
      accessorKey: 'email',
      header: 'Email',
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
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }) => <Badge>{row.getValue('role')}</Badge>,
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="text-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                  <span className="sr-only">Open menu</span>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => router.push(`/users/${user.uid}/edit`)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Pengguna
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive"
                  onClick={() => handleDelete(user)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Hapus Pengguna
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];
};
