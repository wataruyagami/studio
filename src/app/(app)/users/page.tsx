'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useFirebase, useMemoFirebase } from '@/firebase';
import { useUser } from '@/hooks/use-user';
import { collection, getDocs, query, orderBy, deleteDoc, doc, FirestoreError } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldAlert, UserPlus, Edit, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
} from '@/components/ui/alert-dialog';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function UsersPage() {
  const router = useRouter();
  const { firestore } = useFirebase();
  const { user: currentUser, isUserLoading: isAuthLoading } = useUser();
  const { toast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'), orderBy('name', 'asc'));
  }, [firestore]);


  const fetchUsers = useCallback(async () => {
    if (!usersQuery) return;

    setIsLoading(true);
    setError(null);
    
    getDocs(usersQuery)
      .then(querySnapshot => {
        const usersData = querySnapshot.docs.map(doc => ({
          ...doc.data(),
          uid: doc.id,
        })) as User[];
        setUsers(usersData);
      })
      .catch(err => {
        if (err instanceof FirestoreError && err.code === 'permission-denied') {
          const contextualError = new FirestorePermissionError({
            path: 'users',
            operation: 'list',
          });
          errorEmitter.emit('permission-error', contextualError);
          // We let the listener throw the error, but also set a local message
          setError("Anda tidak memiliki izin untuk melihat daftar pengguna.");
        } else {
          console.error("Error fetching users:", err);
          setError("Gagal memuat data pengguna. Silakan coba lagi.");
        }
      })
      .finally(() => {
        setIsLoading(false);
      });

  }, [usersQuery]);


  useEffect(() => {
    if (!isAuthLoading && currentUser?.role === 'Admin') {
      fetchUsers();
    }
  }, [isAuthLoading, currentUser, fetchUsers]);

  const handleDelete = async () => {
    if (!userToDelete || !firestore) return;

    const userDocRef = doc(firestore, 'users', userToDelete.uid);
    try {
      await deleteDoc(userDocRef);
      toast({
        title: 'Pengguna Dihapus',
        description: `Pengguna ${userToDelete.name} telah berhasil dihapus.`,
      });
      setUsers(prevUsers => prevUsers.filter(u => u.uid !== userToDelete.uid));
    } catch (err) {
      console.error("Error deleting user:", err);
      // NOTE: Deleting the Firestore doc doesn't delete the Firebase Auth user.
      // A more robust solution would use a Firebase Function to handle this.
      toast({
        variant: 'destructive',
        title: 'Gagal Menghapus',
        description: 'Terjadi kesalahan saat menghapus data pengguna dari database.',
      });
    } finally {
      setUserToDelete(null);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (currentUser?.role !== 'Admin') {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-4">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h2 className="text-2xl font-bold">Akses Ditolak</h2>
        <p className="text-muted-foreground">
          Anda tidak memiliki izin untuk mengakses halaman ini.
        </p>
      </div>
    );
  }

  return (
    <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">
            Manajemen Pengguna
          </h2>
          <p className="text-muted-foreground">
            Kelola semua akun pengguna yang terdaftar di aplikasi.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => router.push('/users/new')}>
            <UserPlus className="mr-2 h-4 w-4" />
            Tambah Pengguna
          </Button>
        </div>
      </div>

      <Card className="flex-1">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>NRP</TableHead>
                  <TableHead>Pangkat</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                    </TableCell>
                  </TableRow>
                ) : error ? (
                   <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-destructive">
                      {error}
                    </TableCell>
                  </TableRow>
                ) : users.length > 0 ? (
                  users.map((user) => (
                    <TableRow key={user.uid}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.nrp}</TableCell>
                      <TableCell>{user.pangkat}</TableCell>
                      <TableCell>{user.unit}</TableCell>
                      <TableCell><Badge>{user.role}</Badge></TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="ghost" size="sm" onClick={() => router.push(`/users/${user.uid}/edit`)}>
                          <Edit className="h-4 w-4 mr-2" /> Edit
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setUserToDelete(user)}>
                          <Trash2 className="h-4 w-4 mr-2" /> Hapus
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      Tidak ada data pengguna.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Anda yakin?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus data pengguna <span className="font-bold">{userToDelete?.name}</span> dari database. Akun login pengguna tidak akan terhapus. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Ya, Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
