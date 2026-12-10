
'use client';

import { useCallback, useMemo } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { columns as usersColumns } from '@/components/users/columns';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, deleteDoc, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/types';

const EMPTY_USERS: User[] = [];
const USERS_TOOLBAR_PROPS = {
  filterColumnId: "name",
  addHref: "/users/new",
  addLabel: "Tambah Pengguna",
  showExport: false,
};

export default function UsersPage() {
  const { firestore } = useFirebase();
  const { toast } = useToast();

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  const { data: usersData, isLoading: isDataLoading } = useCollection<User>(usersQuery);

  const handleDeleteUser = useCallback(async (userId: string) => {
      if (!firestore) return;
      const userDocRef = doc(firestore, 'users', userId);
      try {
        await deleteDoc(userDocRef);
        toast({
          title: 'Pengguna Dihapus',
          description: 'Data pengguna telah berhasil dihapus dari sistem.',
        });
      } catch (error) {
        console.error("Error deleting user:", error);
        toast({
          variant: 'destructive',
          title: 'Gagal Menghapus',
          description: 'Terjadi kesalahan saat menghapus pengguna.',
        });
      }
  }, [firestore, toast]);
  
  const tableColumns = useMemo(() => usersColumns({ onDelete: handleDeleteUser }), [handleDeleteUser]);

  return (
    <div className="space-y-4 h-full flex flex-col p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">Manajemen Pengguna</h2>
          <p className="text-muted-foreground">
            Tambah, edit, atau hapus data pengguna sistem.
          </p>
        </div>
      </div>
      <DataTable
        columns={tableColumns}
        data={usersData || EMPTY_USERS}
        isLoading={isDataLoading}
        toolbarProps={USERS_TOOLBAR_PROPS}
      />
    </div>
  );
}
