
'use client';

import React, { useEffect } from 'react';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/users/columns';
import { Skeleton } from '@/components/ui/skeleton';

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
    // Wait until user loading is finished
    if (!isUserLoading) {
      // If user is not an admin, redirect them
      if (user?.role !== 'Admin') {
        router.replace('/dashboard');
      }
    }
  }, [user, isUserLoading, router]);

  // Show a loading state until the user's role is confirmed
  if (isUserLoading || user?.role !== 'Admin') {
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
      <div className="flex-1 h-full overflow-hidden">
        <DataTable
            columns={columns}
            data={usersData || []}
            isLoading={isUsersLoading}
            toolbarProps={{
                filterColumnId: "name",
                addHref: "/users/new",
                addLabel: "Tambah Pengguna",
                filterColumns: [
                    { columnId: "role", title: "Filter by Role" },
                    { columnId: "unit", title: "Filter by Unit" }
                ],
                showExport: false,
            }}
        />
      </div>
    </div>
  );
}
