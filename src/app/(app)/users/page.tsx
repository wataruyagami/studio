
'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/users/columns';
import { useUser } from '@/hooks/use-user';
import { Skeleton } from '@/components/ui/skeleton';
import { useFirebase } from '@/firebase';
import { collection, deleteDoc, doc, getDocs, QuerySnapshot, DocumentData } from 'firebase/firestore';
import { User } from '@/lib/types';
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
  const router = useRouter();
  const { toast } = useToast();
  
  const [usersData, setUsersData] = useState<User[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  const fetchUsers = useCallback(async () => {
    if (!firestore) return;
    setIsDataLoading(true);
    try {
      const usersCollection = collection(firestore, 'users');
      const querySnapshot: QuerySnapshot<DocumentData> = await getDocs(usersCollection);
      const users = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
      setUsersData(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast({
        variant: 'destructive',
        title: 'Gagal Memuat Data',
        description: 'Terjadi kesalahan saat mengambil data pengguna.',
      });
    } finally {
      setIsDataLoading(false);
    }
  }, [firestore, toast]);

  useEffect(() => {
    if (!isUserLoading && currentUser?.role !== 'Admin') {
      router.replace('/dashboard');
    }
    if (firestore) {
        fetchUsers();
    }
  }, [currentUser, isUserLoading, router, firestore, fetchUsers]);

  const handleDeleteUser = (user: User) => {
    setUserToDelete(user);
  };
  
  const confirmDelete = async () => {
    if (!userToDelete || !firestore) return;
    
    try {
        const userDocRef = doc(firestore, 'users', userToDelete.uid);
        await deleteDoc(userDocRef);
        
        // Remove user from local state to update UI instantly
        setUsersData(prevUsers => prevUsers.filter(u => u.uid !== userToDelete.uid));

        toast({
            title: "Pengguna Dihapus",
            description: `Pengguna ${userToDelete.name} telah berhasil dihapus.`,
        });
    } catch (error) {
        console.error("Error deleting user: ", error);
        toast({
            variant: "destructive",
            title: "Gagal Menghapus",
            description: "Terjadi kesalahan saat menghapus pengguna.",
        });
    } finally {
        setUserToDelete(null);
    }
  };

  const tableColumns = columns({ onDelete: handleDeleteUser });

  if (isUserLoading || currentUser?.role !== 'Admin') {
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
          columns={tableColumns}
          data={usersData}
          isLoading={isDataLoading}
          toolbarProps={{
            filterColumnId: "name",
            addHref: "/users/new",
            addLabel: "Tambah Pengguna",
            showExport: false,
            onRefresh: fetchUsers,
          }}
        />
      </div>

      <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Anda Yakin?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Ini akan menghapus akun pengguna
              <strong> {userToDelete?.name}</strong> secara permanen dari server.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setUserToDelete(null)}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Lanjutkan</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
