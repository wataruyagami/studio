'use client';

import React from 'react';
import { useUser } from '@/hooks/use-user';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable } from '@/components/data-table/data-table';
import { columns as simpleColumns } from '../laporan-polisi/new/simple-columns';
import { useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import type { CriminalCase } from '@/lib/types';
import { useFirebase } from '@/firebase';
import { LaporanPolisiForm } from '@/components/laporan-polisi/laporan-polisi-form';
import { useRouter } from 'next/navigation';

export default function StafPage() {
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();

  const criminalCasesQuery = useMemoFirebase(() => {
      if (!firestore || !user?.unit) return null;
      return query(
          collection(firestore, 'criminal_cases'), 
          where('unit', '==', user.unit),
          orderBy('createdAt', 'desc')
      );
  }, [firestore, user?.unit]);
  
  const { data: casesData, isLoading: isCasesLoading } = useCollection<CriminalCase>(criminalCasesQuery);

  if (isUserLoading || !user) {
    return (
        <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
             <div>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-1/3 mt-2" />
             </div>
             <div className="flex-1 grid grid-cols-10 gap-4">
                <Skeleton className="col-span-7 h-full" />
                <Skeleton className="col-span-3 h-full" />
             </div>
        </div>
    )
  }

  return (
    <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight font-headline">
          Halo, {user.pangkat} {user.name}
        </h2>
        <p className="text-muted-foreground">
          Anda login sebagai staf dari Unit {user.unit}. Silakan isi formulir untuk membuat laporan perkara baru.
        </p>
      </div>

      <div className="grid grid-cols-10 gap-6 flex-1 overflow-hidden">
        <div className="col-span-7 flex flex-col overflow-hidden h-full">
            <LaporanPolisiForm 
                unit={user.unit} 
                onSubmitSuccess={() => {
                    // Refresh data can happen here if needed
                }} 
            />
        </div>
        <div className="col-span-3">
          <Card className="h-full">
            <CardHeader>
                <CardTitle className="text-base">Laporan Masuk - Unit {user?.unit}</CardTitle>
            </CardHeader>
            <CardContent>
                <DataTable
                    columns={simpleColumns}
                    data={casesData || []}
                    isLoading={isCasesLoading}
                    toolbarProps={{ filterColumnId: 'nomor_laporan' }}
                    showPagination={false}
                />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
