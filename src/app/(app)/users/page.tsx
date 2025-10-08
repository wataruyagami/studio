
'use client';

import { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/data-table/data-table';
import { columns as usersColumns } from '@/components/users/columns';
import { useUser } from '@/hooks/use-user';
import { Skeleton } from '@/components/ui/skeleton';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, deleteDoc, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/types';

export default function UsersPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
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
  
  const tableColumns = usersColumns({ onDelete: handleDeleteUser });

  useEffect(() => {
    // Wait until user loading is complete
    if (isUserLoading) return;

    // If loading is finished and the user is defined, check their role.
    // If they are not an Admin, redirect them.
    if (user && user.role !== 'Admin') {
      router.replace('/dashboard');
    }
    
    // If loading is finished and there is no user, they are not logged in.
    // The main layout will handle the redirect to /login.
  }, [user, isUserLoading, router]);

  // Show a loading skeleton while we verify the user's role
  if (isUserLoading || user?.role !== 'Admin') {
    return (
      <div className="space-y-4 h-full flex flex-col p-4 md:p-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-72" />
          </div>
        </div>
        <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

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
        data={usersData || []}
        isLoading={isDataLoading}
        toolbarProps={{
          filterColumnId: "name",
          addHref: "/users/new",
          addLabel: "Tambah Pengguna",
          showExport: false,
        }}
      />
    </div>
  );
}
