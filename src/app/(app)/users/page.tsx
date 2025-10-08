
'use client';

import React from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { columns as createColumns } from '@/components/users/columns';
import type { User } from '@/lib/types';
import { useUser } from '@/hooks/use-user';
import { Skeleton } from '@/components/ui/skeleton';
import { useCollection, useMemoFirebase, useFirebase } from '@/firebase';
import { collection, deleteDoc, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function UsersPage() {
  const { user: currentUser, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();

  const [userToDelete, setUserToDelete] = React.useState<User | null>(null);

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  const { data: users, isLoading: isUsersLoading } = useCollection<User>(usersQuery);

  const handleDeleteRequest = (user: User) => {
    setUserToDelete(user);
  };

  const handleDeleteUser = async () => {
    if (!userToDelete || !firestore) return;

    try {
      await deleteDoc(doc(firestore, 'users', userToDelete.uid));
      toast({
        title: 'Pengguna Dihapus',
        description: `Pengguna "${userToDelete.name}" telah berhasil dihapus.`,
      });
    } catch (error) {
      console.error("Error deleting user: ", error);
      toast({
        variant: 'destructive',
        title: 'Gagal Menghapus',
        description: 'Terjadi kesalahan saat menghapus pengguna.',
      });
    } finally {
      setUserToDelete(null);
    }
  };

  const columns = React.useMemo(() => createColumns({ onDelete: handleDeleteRequest }), [handleDeleteRequest]);

  const isLoading = isUserLoading || isUsersLoading;

  if (isUserLoading) {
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

  if (currentUser?.role !== 'Admin') {
    return (
        <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">Akses ditolak. Hanya Admin yang dapat mengakses halaman ini.</p>
        </div>
    )
  }

  return (
    <>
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
          columns={columns}
          data={users || []}
          isLoading={isLoading}
          toolbarProps={{
            filterColumnId: "name",
            addHref: "/users/new",
            addLabel: "Tambah Pengguna",
            showExport: false,
          }}
        />
      </div>

      <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Anda yakin ingin menghapus pengguna ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Ini akan menghapus data pengguna secara permanen dari database.
              <br/><br/>
              <strong>Nama:</strong> {userToDelete?.name}
              <br/>
              <strong>Email:</strong> {userToDelete?.email}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive hover:bg-destructive/90">
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
