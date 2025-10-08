'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/laporan-polisi/columns';
import type { CriminalCase } from '@/lib/types';
import { LaporanPolisiDetail } from '@/components/laporan-polisi/laporan-polisi-detail';
import { BookCopy, CheckCircle, FileStack, FolderOpen } from 'lucide-react';
import { useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/hooks/use-user';
import { UnitSelectionDialog } from '@/components/laporan-polisi/unit-selection-dialog';

export default function LaporanPolisiPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const [isUnitDialogOpen, setIsUnitDialogOpen] = useState(false);

  const criminalCasesQuery = useMemoFirebase(() => {
    if (!firestore) return null;

    const baseQuery = collection(firestore, 'criminal_cases');
    
    // Staf only sees their unit's cases. Others see all.
    if (user?.role === 'Staf' && user.unit) {
      return query(baseQuery, where('unit', '==', user.unit));
    }
    
    return baseQuery;
  }, [firestore, user]);

  const { data, isLoading } = useCollection<CriminalCase>(criminalCasesQuery);
  const [selectedCase, setSelectedCase] = React.useState<CriminalCase | null>(null);

  const handleRowClick = (row: any) => {
    const clickedCase = row.original as CriminalCase;
    if (selectedCase && selectedCase.id === clickedCase.id) {
        setSelectedCase(null); // Deselect if the same row is clicked again
    } else {
        setSelectedCase(clickedCase);
    }
  };

  const stats = React.useMemo(() => {
    const cases = data || [];
    const total = cases.length;
    const lidik = cases.filter(c => c.status_perkara === 'Lidik').length;
    const sidik = cases.filter(c => c.status_perkara === 'Sidik').length;
    const p21 = cases.filter(c => c.status_perkara === 'P21').length;
    return { total, lidik, sidik, p21 };
  }, [data]);

  return (
    <>
      <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Perkara
              </CardTitle>
              <FileStack className="h-4 w-4 text-chart-1" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? '...' : stats.total}</div>
              <p className="text-xs text-muted-foreground">Jumlah semua laporan perkara</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Tahap Penyelidikan (Lidik)
              </CardTitle>
              <FolderOpen className="h-4 w-4 text-chart-2" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? '...' : stats.lidik}</div>
               <p className="text-xs text-muted-foreground">Perkara dalam proses lidik</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Tahap Penyidikan (Sidik)
              </CardTitle>
              <BookCopy className="h-4 w-4 text-chart-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? '...' : stats.sidik}</div>
               <p className="text-xs text-muted-foreground">Perkara dalam proses sidik</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                  Selesai (P21)
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? '...' : stats.p21}</div>
               <p className="text-xs text-muted-foreground">Perkara dinyatakan lengkap</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-10 gap-4 overflow-hidden">
          {/* Kolom Kiri - Tabel */}
          <div className="md:col-span-6 flex flex-col h-full overflow-hidden">
             <DataTable
              columns={columns}
              data={data || []}
              isLoading={isLoading}
              toolbarProps={{
                filterColumnId: "nomor_laporan",
                onAddButtonClick: () => setIsUnitDialogOpen(true),
                addLabel: "Tambah Laporan",
                filterColumns: [
                  { columnId: "status_perkara", title: "Filter by Status" },
                  { columnId: "unit", title: "Filter by Unit" }
                ]
              }}
              onRowClick={handleRowClick}
              selectedRowId={selectedCase?.id}
            />
          </div>

          {/* Kolom Kanan - Detail */}
          <Card className="md:col-span-4 flex flex-col h-full overflow-hidden">
              <ScrollArea className="flex-1">
                  <LaporanPolisiDetail caseData={selectedCase} data={data || []} />
              </ScrollArea>
          </Card>
        </div>
      </div>
      <UnitSelectionDialog open={isUnitDialogOpen} onOpenChange={setIsUnitDialogOpen} />
    </>
  );
}
