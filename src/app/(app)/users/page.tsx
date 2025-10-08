
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/users/columns';
import { useUser } from '@/hooks/use-user';
import { Skeleton } from '@/components/ui/skeleton';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection }from 'firebase/firestore';
import type { User } from '@/lib/types';

export default function UsersPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { firestore } = useFirebase();

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  const { data: usersData, isLoading: isUsersLoading } = useCollection<User>(usersQuery);

  useEffect(() => {
    if (!isUserLoading && user?.role !== 'Admin') {
      router.replace('/dashboard');
    }
  }, [user, isUserLoading, router]);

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
        columns={columns}
        data={usersData || []}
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
