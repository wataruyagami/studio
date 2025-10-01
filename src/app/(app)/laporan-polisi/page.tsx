
'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/laporan-polisi/columns';
import { criminalCases } from '@/lib/data';
import type { CriminalCase } from '@/lib/types';
import { LaporanPolisiDetail } from '@/components/laporan-polisi/laporan-polisi-detail';

export default function LaporanPolisiPage() {
  const data = criminalCases;
  const [selectedCase, setSelectedCase] = React.useState<CriminalCase | null>(null);

  const handleRowClick = (row: any) => {
    const clickedCase = row.original as CriminalCase;
    if (selectedCase && selectedCase.id === clickedCase.id) {
        setSelectedCase(null); // Deselect if the same row is clicked again
    } else {
        setSelectedCase(clickedCase);
    }
  };


  return (
    <div className="h-page flex flex-col p-4 md:p-6">
       <div className="flex items-center justify-between mb-4">
        <div>
            <h2 className="text-2xl font-bold tracking-tight font-headline">Data Perkara</h2>
            <p className="text-muted-foreground">
            Kelola semua laporan polisi terkait pertambangan dan perkebunan.
            </p>
        </div>
      </div>
      <div className="flex-1 grid grid-cols-1 md:grid-cols-10 gap-4 overflow-hidden">
        {/* Kolom Kiri - Tabel */}
        <div className="md:col-span-6 flex flex-col h-full overflow-hidden">
           <DataTable
            columns={columns}
            data={data}
            toolbarProps={{
              filterColumnId: "caseNumber",
              addHref: "/laporan-polisi/new",
              addLabel: "Tambah Laporan",
            }}
            onRowClick={handleRowClick}
            selectedRowId={selectedCase?.id}
          />
        </div>

        {/* Kolom Kanan - Detail */}
        <Card className="md:col-span-4 flex flex-col h-full overflow-hidden">
            <ScrollArea className="flex-1">
                <LaporanPolisiDetail caseData={selectedCase} data={data} />
            </ScrollArea>
        </Card>
      </div>
    </div>
  );
}
