'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useFirebase } from '@/firebase';
import { useUser } from '@/hooks/use-user';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldAlert, UserPlus, RefreshCw } from 'lucide-react';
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

export default function UsersPage() {
  const router = useRouter();
  const { firestore } = useFirebase();
  const { user: currentUser, isUserLoading: isAuthLoading } = useUser();

  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    if (!firestore) return;

    setIsLoading(true);
    setError(null);

    try {
      const usersQuery = query(collection(firestore, 'users'), orderBy('name', 'asc'));
      const querySnapshot = await getDocs(usersQuery);
      const usersData = querySnapshot.docs.map(doc => ({
        ...doc.data(),
        uid: doc.id,
      })) as User[];
      setUsers(usersData);
    } catch (err) {
      console.error("Error fetching users:", err);
      setError("Gagal memuat data pengguna. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }, [firestore]);

  useEffect(() => {
    // Hanya fetch data jika user sudah selesai loading dan merupakan admin
    if (!isAuthLoading && currentUser?.role === 'Admin') {
      fetchUsers();
    }
  }, [isAuthLoading, currentUser, fetchUsers]);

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
            <Button variant="outline" onClick={fetchUsers} disabled={isLoading}>
                <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh Data
            </Button>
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
                      <TableCell className="text-right">
                         {/* Placeholder for future actions */}
                        <Button variant="ghost" size="sm" disabled>Edit</Button>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" disabled>Hapus</Button>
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
    </div>
  );
}