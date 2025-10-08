'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/users/columns';
import type { User } from '@/lib/types';
import { useUser } from '@/hooks/use-user';
import { Skeleton } from '@/components/ui/skeleton';
import { useFirebase, useMemoFirebase } from '@/firebase';
import { collection, deleteDoc, doc, getDocs } from 'firebase/firestore';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { FirebaseError } from 'firebase/app';

export default function UsersPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { firestore } = useFirebase();
  const { toast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  useEffect(() => {
    const fetchUsers = async () => {
      if (!usersQuery) return;
      setIsLoading(true);
      try {
        const querySnapshot = await getDocs(usersQuery);
        const usersData = querySnapshot.docs.map(doc => ({
          ...doc.data(),
          uid: doc.id,
        })) as User[];
        setUsers(usersData);
      } catch (error) {
        console.error("Error fetching users:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchUsers();
  }, [usersQuery]);

  useEffect(() => {
    if (!isUserLoading && user?.role !== 'Admin') {
      router.replace('/dashboard');
    }
  }, [user, isUserLoading, router]);

  const handleDelete = (user: User) => {
    setUserToDelete(user);
  };

  const confirmDelete = async () => {
    if (!userToDelete || !firestore) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(firestore, 'users', userToDelete.uid));
      setUsers(prevUsers => prevUsers.filter(u => u.uid !== userToDelete.uid));
      toast({
        title: 'Pengguna Dihapus',
        description: `Pengguna "${userToDelete.name}" telah berhasil dihapus.`,
      });
    } catch (error) {
       let description = "Terjadi kesalahan saat menghapus pengguna.";
        if (error instanceof FirebaseError) {
          description = error.message;
        }
        toast({
          variant: "destructive",
          title: "Gagal Menghapus",
          description: description,
        });
    } finally {
      setIsDeleting(false);
      setUserToDelete(null);
    }
  };

  const tableColumns = columns({ handleDelete });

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
    <>
      <div className="space-y-4 h-full flex flex-col p-4 md:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight font-headline">
              Manajemen Pengguna
            </h2>
            <p className="text-muted-foreground">
              Tambah, edit, atau hapus data pengguna sistem.
            </p>
          </div>
        </div>
        <DataTable
          columns={tableColumns}
          data={users}
          isLoading={isLoading}
          toolbarProps={{
            filterColumnId: 'name',
            addHref: '/users/new',
            addLabel: 'Tambah Pengguna',
            showExport: false,
          }}
        />
      </div>
      <AlertDialog open={!!userToDelete} onOpenChange={() => setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Anda yakin ingin menghapus?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat diurungkan. Ini akan menghapus pengguna
              secara permanen dari database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={isDeleting}>
              {isDeleting ? 'Menghapus...' : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
