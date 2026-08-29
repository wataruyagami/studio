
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useIsMobile } from '@/hooks/use-mobile';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Pickaxe, Trees, Boxes } from 'lucide-react';


export default function StafPage() {
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();
  const isMobile = useIsMobile();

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
             <div className="flex-1 grid grid-cols-1 md:grid-cols-10 gap-4">
                <Skeleton className="col-span-10 md:col-span-7 h-full" />
                <Skeleton className="col-span-10 md:col-span-3 h-full" />
             </div>
        </div>
    )
  }

  const HeaderWithQuickButtons = () => {
    const isTipidter = (user.unit || '').toLowerCase() === 'tipidter';
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-shrink-0">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight font-headline">
            Halo, {user.pangkat ? `${user.pangkat} ` : ''}{user.name}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Anda login sebagai {user.role || 'Staf'} dari Unit {user.unit || '-'}.
          </p>
        </div>

        {isTipidter && (
          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <Button asChild variant="outline" size="sm" className="h-8 text-xs border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 dark:border-amber-800/50 dark:bg-amber-900/10 dark:text-amber-200 dark:hover:bg-amber-900/20">
              <Link href="/pertambangan/new">
                <Pickaxe className="mr-1.5 h-3.5 w-3.5" /> Tambang
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-8 text-xs border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-900/10 dark:text-emerald-200 dark:hover:bg-emerald-900/20">
              <Link href="/perkebunan/new">
                <Trees className="mr-1.5 h-3.5 w-3.5" /> Kebun
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-8 text-xs border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 dark:border-blue-800/50 dark:bg-blue-900/10 dark:text-blue-200 dark:hover:bg-blue-900/20">
              <Link href="/lainnya/new">
                <Boxes className="mr-1.5 h-3.5 w-3.5" /> Lainnya
              </Link>
            </Button>
          </div>
        )}
      </div>
    );
  };

  const FormComponent = () => (
    <div className="flex flex-col overflow-hidden flex-1">
      <LaporanPolisiForm 
        unit={user.unit!} 
        onSubmitSuccess={() => {}} 
      />
    </div>
  );

  const TableComponent = () => (
    <div className="h-full flex flex-col overflow-hidden">
      <Card className="h-full flex flex-col border shadow-sm">
        <CardHeader className="py-2.5 px-4 border-b bg-muted/30 flex-shrink-0">
          <CardTitle className="text-sm font-bold">Laporan Masuk - Unit {user?.unit}</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-hidden p-2">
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
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] lg:h-page p-3 sm:p-4 md:p-6 overflow-hidden">
      {isMobile ? (
        <div className="flex flex-col h-full space-y-3 overflow-hidden">
          <HeaderWithQuickButtons />
          <Tabs defaultValue="form" className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="form">Formulir Laporan</TabsTrigger>
              <TabsTrigger value="table">Laporan Masuk</TabsTrigger>
            </TabsList>
            <TabsContent value="form" className="flex-1 overflow-hidden">
              <FormComponent />
            </TabsContent>
            <TabsContent value="table" className="flex-1 overflow-hidden">
              <TableComponent />
            </TabsContent>
          </Tabs>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-10 gap-4 md:gap-6 h-full overflow-hidden">
          {/* Kolom Kiri (Judul & Quick Buttons Sejajar + Form Laporan) */}
          <div className="col-span-10 md:col-span-7 flex flex-col h-full overflow-hidden space-y-3">
            <HeaderWithQuickButtons />
            <FormComponent />
          </div>

          {/* Kolom Kanan (Laporan Masuk - Sejajar Sisi Atas dengan Judul) */}
          <div className="col-span-10 md:col-span-3 flex flex-col h-full overflow-hidden">
            <TableComponent />
          </div>
        </div>
      )}
    </div>
  );
}
