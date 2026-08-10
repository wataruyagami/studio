'use client';

import React, { useCallback, useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/laporan-polisi/columns';
import type { CriminalCase } from '@/lib/types';
import { LaporanPolisiDetail } from '@/components/laporan-polisi/laporan-polisi-detail';
import { CaseStatusByUnitChart } from '@/components/laporan-polisi/case-status-by-unit-chart';
import { BookCopy, CheckCircle, FileStack, FolderOpen, AlertTriangle } from 'lucide-react';
import { useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, where, doc, updateDoc, serverTimestamp, FieldValue, deleteField, deleteDoc } from 'firebase/firestore';
import { exportToExcel } from '@/lib/export-utils';
import { generateCriminalCasesPdfReport } from '@/lib/pdf-export-utils';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/hooks/use-user';
import { UnitSelectionDialog } from '@/components/laporan-polisi/unit-selection-dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getNormalizedUserInfo } from '@/lib/role-permissions';

export default function LaporanPolisiPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const [isUnitDialogOpen, setIsUnitDialogOpen] = useState(false);
  
  const criminalCasesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    const { role, unit } = getNormalizedUserInfo(user);
    const isAdminOrPimpinan = role === 'admin' || role === 'pimpinan';

    if (isAdminOrPimpinan) {
      return query(collection(firestore, 'criminal_cases'), orderBy('createdAt', 'desc'));
    } else {
      if (!unit) return null;
      return query(collection(firestore, 'criminal_cases'), where('unit', '==', unit), orderBy('createdAt', 'desc'));
    }
  }, [firestore, user]);

  const { data, isLoading } = useCollection<CriminalCase>(criminalCasesQuery);
  const [selectedCase, setSelectedCase] = React.useState<CriminalCase | null>(null);

  const attentionCases = useMemo(() => {
    if (!data) return new Set<string>();
    const caseIds = data.filter(c => c.attentionGivenAt).map(c => c.id);
    return new Set(caseIds);
  }, [data]);

  const chartRef = React.useRef<HTMLDivElement>(null);

  const handleExport = () => {
    if (!data) return;
    const exportData = data.map(item => ({
        'Nomor Laporan': item.nomor_laporan,
        'Tanggal Laporan': item.tanggal_laporan instanceof Date ? item.tanggal_laporan.toLocaleDateString('id-ID') : 
            ((item.tanggal_laporan as any)?.toDate ? (item.tanggal_laporan as any).toDate().toLocaleDateString('id-ID') : ''),
        'Jenis Laporan': item.jenis_laporan,
        'Unit': item.unit,
        'Pelapor': item.pelapor?.nama || '',
        'Status Pelapor': item.pelapor?.status || '',
        'Terlapor': item.terlapor?.nama || '',
        'Perkara': item.perkara,
        'Pasal': item.pasal || '',
        'Status Perkara': item.status_perkara,
        'Keterangan Penyidik': item.keterangan_penyidik || '',
    }));
    exportToExcel(exportData, 'Data_Perkara');
  };

  const handleExportPdf = async () => {
    if (!data) return;
    toast({
      title: 'Menyiapkan Laporan PDF...',
      description: 'Mohon tunggu, sedang menyusun ikhtisar, grafik, dan tabel detail perkara.',
    });
    try {
      await generateCriminalCasesPdfReport({
        title: 'Laporan Data Perkara / Laporan Polisi',
        subtitle: 'SATRESKRIM POLRES KUTAI KARTANEGARA',
        data,
        chartElement: chartRef.current,
        filename: `Laporan_Data_Perkara_${new Date().toISOString().slice(0, 10)}`,
      });
      toast({
        title: 'Ekspor PDF Berhasil',
        description: 'Laporan PDF data perkara berhasil diunduh.',
      });
    } catch (error) {
      console.error('Error generating criminal cases PDF:', error);
      toast({
        variant: 'destructive',
        title: 'Gagal Ekspor PDF',
        description: 'Terjadi kesalahan saat membuat laporan PDF.',
      });
    }
  };

  const handleRowClick = useCallback((row: any) => {
    const clickedCase = row.original as CriminalCase;
    setSelectedCase(prev => (prev && prev.id === clickedCase.id) ? null : clickedCase);
  }, []);

  const handleUpdateStatus = useCallback(async (caseId: string, newStatus: CriminalCase['status_perkara']) => {
    if (!firestore) return;
    const caseDocRef = doc(firestore, 'criminal_cases', caseId);
    try {
      await updateDoc(caseDocRef, { 
        status_perkara: newStatus,
        statusUpdatedAt: serverTimestamp(),
      });
      toast({
        title: 'Status Diperbarui',
        description: `Status perkara telah diubah menjadi "${newStatus}".`,
      });
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        variant: 'destructive',
        title: 'Gagal Memperbarui',
        description: 'Terjadi kesalahan saat mengubah status perkara.',
      });
    }
  }, [firestore, toast]);

  const handleGiveAttention = useCallback(async (caseId: string, caseNumber: string) => {
    if (!firestore) return;
    const caseDocRef = doc(firestore, 'criminal_cases', caseId);
    const isAdding = !attentionCases.has(caseId);

    try {
        if (isAdding) {
            await updateDoc(caseDocRef, { attentionGivenAt: serverTimestamp() });
            toast({
                variant: 'destructive',
                title: 'Perkara Diberi Atensi',
                description: `Perkara dengan nomor ${caseNumber} telah ditandai.`,
            });
        } else {
            await updateDoc(caseDocRef, { attentionGivenAt: deleteField() });
            toast({
                title: 'Atensi Dihapus',
                description: `Atensi untuk perkara ${caseNumber} telah dicabut.`,
            });
        }
    } catch (error) {
        console.error("Error toggling attention:", error);
        toast({
            variant: 'destructive',
            title: 'Gagal Mengubah Atensi',
            description: 'Terjadi kesalahan saat berkomunikasi dengan server.',
        });
    }
  }, [firestore, toast, attentionCases]);

  const handleDelete = useCallback(async (id: string) => {
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'criminal_cases', id));
      toast({
        title: 'Data Dihapus',
        description: 'Data perkara berhasil dihapus.',
      });
      if (selectedCase?.id === id) setSelectedCase(null);
    } catch (error) {
      console.error("Error deleting document:", error);
      toast({
        variant: 'destructive',
        title: 'Gagal Menghapus',
        description: 'Terjadi kesalahan saat menghapus data.',
      });
    }
  }, [firestore, toast, selectedCase]);


  const stats = React.useMemo(() => {
    const cases = data || [];
    const total = cases.length;
    const lidik = cases.filter(c => c.status_perkara === 'Lidik').length;
    const sidik = cases.filter(c => c.status_perkara === 'Sidik').length;
    const p21 = cases.filter(c => c.status_perkara === 'P21').length;
    const atensi = attentionCases.size;
    return { total, lidik, sidik, p21, atensi };
  }, [data, attentionCases]);
  
  const tableColumns = useMemo(() => columns({ onUpdateStatus: handleUpdateStatus, onGiveAttention: handleGiveAttention, onDelete: handleDelete }), [handleUpdateStatus, handleGiveAttention, handleDelete]);

  return (
    <>
      <div className="min-h-[calc(100vh-4rem)] lg:h-page flex flex-col p-3 sm:p-4 md:p-6 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Total Perkara
              </CardTitle>
              <FileStack className="h-4 w-4 text-chart-1" />
            </CardHeader>
            <CardContent className="p-3 sm:p-4 pt-0">
              <div className="text-xl sm:text-2xl font-bold">{isLoading ? '...' : stats.total}</div>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Semua laporan perkara</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Penyelidikan (Lidik)
              </CardTitle>
              <FolderOpen className="h-4 w-4 text-chart-2" />
            </CardHeader>
            <CardContent className="p-3 sm:p-4 pt-0">
              <div className="text-xl sm:text-2xl font-bold">{isLoading ? '...' : stats.lidik}</div>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Proses lidik</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Penyidikan (Sidik)
              </CardTitle>
              <BookCopy className="h-4 w-4 text-chart-4" />
            </CardHeader>
            <CardContent className="p-3 sm:p-4 pt-0">
              <div className="text-xl sm:text-2xl font-bold">{isLoading ? '...' : stats.sidik}</div>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Proses sidik</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Selesai (P21)
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent className="p-3 sm:p-4 pt-0">
              <div className="text-xl sm:text-2xl font-bold">{isLoading ? '...' : stats.p21}</div>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Dinyatakan lengkap</p>
            </CardContent>
          </Card>
          <Card className={cn("col-span-2 sm:col-span-1", stats.atensi > 0 && "border-destructive")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Perkara Atensi
              </CardTitle>
              <AlertTriangle className={cn("h-4 w-4 text-muted-foreground", stats.atensi > 0 && "text-destructive")} />
            </CardHeader>
            <CardContent className="p-3 sm:p-4 pt-0">
              <div className={cn("text-xl sm:text-2xl font-bold", stats.atensi > 0 && "text-destructive")}>
                {isLoading ? '...' : stats.atensi}
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Butuh perhatian khusus</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-10 gap-4 lg:overflow-hidden">
          {/* Kolom Kiri - Chart & Tabel */}
          <div className="lg:col-span-6 flex flex-col lg:grid lg:grid-rows-4 gap-4 min-h-[400px] lg:h-full lg:overflow-hidden">
             <Card className="lg:row-span-1 p-2 hidden lg:block" ref={chartRef}>
                 <CaseStatusByUnitChart data={data || []} />
             </Card>
             <div className="flex-1 lg:row-span-3 flex flex-col overflow-hidden min-h-[350px]">
               <DataTable
                columns={tableColumns}
                data={data || []}
                isLoading={isLoading}
                toolbarProps={{
                  filterColumnId: "nomor_laporan",
                  filterColumns: [
                    { columnId: "status_perkara", title: "Filter by Status" },
                    { columnId: "unit", title: "Filter by Unit" }
                  ],
                  onAddButtonClick: () => setIsUnitDialogOpen(true),
                  addLabel: "Tambah Perkara"
                }}
                onExport={handleExport}
                onExportPdf={handleExportPdf}
                onRowClick={handleRowClick}
                selectedRowId={selectedCase?.id}
                attentionRowIds={attentionCases}
              />
             </div>
          </div>

          {/* Kolom Kanan - Detail */}
          <Card className="lg:col-span-4 flex flex-col h-auto lg:h-full max-h-[600px] lg:max-h-none overflow-hidden">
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
