'use client';

import React, { useEffect, useState } from 'react';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { useFirebase } from '@/firebase';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Edit, Trash2, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function UsersPage() {
  const { user: currentUser, isUserLoading: isAuthLoading } = useUser();
  const router = useRouter();
  const { firestore } = useFirebase();
  const { toast } = useToast();

  const [usersData, setUsersData] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUsers = async () => {
    if (!firestore) return;
    setIsLoading(true);
    try {
      const usersCollection = collection(firestore, 'users');
      const querySnapshot = await getDocs(usersCollection);
      const usersList = querySnapshot.docs.map(doc => ({ ...doc.data(), uid: doc.id } as User));
      setUsersData(usersList);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast({
        variant: 'destructive',
        title: 'Gagal Memuat Data',
        description: 'Tidak dapat mengambil data pengguna dari database.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthLoading) {
      if (currentUser?.role !== 'Admin') {
        router.replace('/dashboard');
      } else {
        fetchUsers();
      }
    }
  }, [currentUser, isAuthLoading, router]);

  const handleDelete = async (userToDelete: User) => {
    if (!firestore) return;
    if (currentUser?.uid === userToDelete.uid) {
      toast({
        variant: 'destructive',
        title: 'Aksi Dilarang',
        description: 'Anda tidak dapat menghapus akun Anda sendiri.',
      });
      return;
    }
    if (confirm(`Apakah Anda yakin ingin menghapus pengguna ${userToDelete.name}?`)) {
      try {
        await deleteDoc(doc(firestore, 'users', userToDelete.uid));
        toast({
          title: 'Pengguna Dihapus',
          description: `Data untuk ${userToDelete.name} telah berhasil dihapus.`,
        });
        fetchUsers(); // Refresh data after deletion
      } catch (error) {
        console.error("Error deleting user:", error);
        toast({
          variant: 'destructive',
          title: 'Gagal Menghapus',
          description: 'Terjadi kesalahan saat menghapus data pengguna.',
        });
      }
    }
  };

  if (isAuthLoading || currentUser?.role !== 'Admin') {
    return (
      <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-1/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <div className="flex-1">
          <Skeleton className="h-full w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight font-headline">
          Manajemen Pengguna
        </h2>
        <p className="text-muted-foreground">
          Kelola semua akun pengguna yang terdaftar di dalam sistem.
        </p>
      </div>
      <div className="flex justify-between items-center">
        <div />
        <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchUsers} disabled={isLoading}>
                <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
            </Button>
            <Button size="sm" onClick={() => router.push('/users/new')}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Tambah Pengguna
            </Button>
        </div>
      </div>
      <div className="flex-1 h-full overflow-hidden rounded-md border">
        <div className="relative w-full overflow-auto h-full">
            <Table>
            <TableHeader className="sticky top-0 bg-muted">
                <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>NRP</TableHead>
                <TableHead>Pangkat</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={`skeleton-${i}`}>
                    <TableCell colSpan={7}>
                        <Skeleton className="h-8 w-full" />
                    </TableCell>
                    </TableRow>
                ))
                ) : usersData.length > 0 ? (
                usersData.map((user) => (
                    <TableRow key={user.uid}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.nrp}</TableCell>
                    <TableCell>{user.pangkat}</TableCell>
                    <TableCell>{user.unit}</TableCell>
                    <TableCell>
                        <Badge>{user.role}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => router.push(`/users/${user.uid}/edit`)}>
                            <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(user)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                    </TableCell>
                    </TableRow>
                ))
                ) : (
                <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                    Tidak ada data pengguna.
                    </TableCell>
                </TableRow>
                )}
            </TableBody>
            </Table>
        </div>
      </div>
    </div>
  );
}
