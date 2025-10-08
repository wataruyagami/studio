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
import { useFirebase } from '@/firebase';
import { deleteDoc, doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

const RowActions = ({ row }: { row: { original: User } }) => {
  const userItem = row.original;
  const { user: currentUser } = useUser();
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const router = useRouter();

  const handleDelete = async () => {
    if (!firestore || !userItem.uid) return;
    if (currentUser?.uid === userItem.uid) {
        toast({
            variant: "destructive",
            title: "Aksi Dilarang",
            description: "Anda tidak dapat menghapus akun Anda sendiri.",
        });
        return;
    }
    
    try {
        // This only deletes the Firestore document, not the Auth user.
        // For a full implementation, you'd need a server-side function to delete the Auth user.
        const userDocRef = doc(firestore, 'users', userItem.uid);
        await deleteDoc(userDocRef);
        toast({
            title: "Pengguna Dihapus",
            description: `Data profil untuk ${userItem.name} telah berhasil dihapus.`,
        });
    } catch (error) {
        console.error("Error deleting user document:", error);
        toast({
            variant: "destructive",
            title: "Gagal Menghapus",
            description: "Terjadi kesalahan saat menghapus data pengguna.",
        });
    }
  };

  const handleEdit = () => {
    router.push(`/users/${userItem.uid}/edit`);
  }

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
        <DropdownMenuItem onClick={() => navigator.clipboard.writeText(userItem.uid)}>
          Salin User ID
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleEdit}>Edit Pengguna</DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive"
          onClick={handleDelete}
        >
          Hapus Pengguna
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
    cell: ({ row }) => <RowActions row={row} />,
  },
];
