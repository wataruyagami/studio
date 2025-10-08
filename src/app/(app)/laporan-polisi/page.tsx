
'use client';

import React, { useCallback, useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DataTable } from '@/components/data-table/data-table';
import { columns } from '@/components/laporan-polisi/columns';
import type { CriminalCase } from '@/lib/types';
import { LaporanPolisiDetail } from '@/components/laporan-polisi/laporan-polisi-detail';
import { BookCopy, CheckCircle, FileStack, FolderOpen, AlertTriangle } from 'lucide-react';
import { useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/hooks/use-user';
import { UnitSelectionDialog } from '@/components/laporan-polisi/unit-selection-dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function LaporanPolisiPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const [isUnitDialogOpen, setIsUnitDialogOpen] = useState(false);
  const [attentionCases, setAttentionCases] = useState<Set<string>>(new Set());

  const criminalCasesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'criminal_cases');
  }, [firestore]);

  const { data, isLoading } = useCollection<CriminalCase>(criminalCasesQuery);
  const [selectedCase, setSelectedCase] = React.useState<CriminalCase | null>(null);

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
    const isAdding = !attentionCases.has(caseId);
    
    // Update local state first for immediate UI feedback
    setAttentionCases(prev => {
        const newSet = new Set(prev);
        if (isAdding) {
            newSet.add(caseId);
        } else {
            newSet.delete(caseId);
        }
        return newSet;
    });

    try {
        const caseDocRef = doc(firestore, 'criminal_cases', caseId);
        if (isAdding) {
            // Add a timestamp to trigger notification listeners
            await updateDoc(caseDocRef, { attentionGivenAt: serverTimestamp() });
            toast({
                variant: 'destructive',
                title: 'Perkara Diberi Atensi',
                description: `Perkara dengan nomor ${caseNumber} telah ditandai.`,
            });
        } else {
            // Optionally, you can remove the field, but it's often better to just ignore it in queries.
            // For now, we just remove the local highlight.
            toast({ title: 'Atensi Dihapus', description: `Atensi untuk perkara ${caseNumber} telah dihapus.` });
        }
    } catch (error) {
        console.error("Error giving attention:", error);
        toast({
            variant: 'destructive',
            title: 'Gagal Memberi Atensi',
            description: 'Terjadi kesalahan saat berkomunikasi dengan server.',
        });
        // Revert local state on error
        setAttentionCases(prev => {
            const newSet = new Set(prev);
            if (isAdding) newSet.delete(caseId);
            else newSet.add(caseId);
            return newSet;
        });
    }
  }, [firestore, toast, attentionCases]);


  const stats = React.useMemo(() => {
    const cases = data || [];
    const total = cases.length;
    const lidik = cases.filter(c => c.status_perkara === 'Lidik').length;
    const sidik = cases.filter(c => c.status_perkara === 'Sidik').length;
    const p21 = cases.filter(c => c.status_perkara === 'P21').length;
    const atensi = attentionCases.size;
    return { total, lidik, sidik, p21, atensi };
  }, [data, attentionCases]);
  
  const tableColumns = useMemo(() => columns({ onUpdateStatus: handleUpdateStatus, onGiveAttention: handleGiveAttention }), [handleUpdateStatus, handleGiveAttention]);

  return (
    <>
      <div className="h-page flex flex-col p-4 md:p-6 space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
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
          <Card className={cn(stats.atensi > 0 && "border-destructive")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Perkara Atensi
              </CardTitle>
              <AlertTriangle className={cn("h-4 w-4 text-muted-foreground", stats.atensi > 0 && "text-destructive")} />
            </CardHeader>
            <CardContent>
              <div className={cn("text-2xl font-bold", stats.atensi > 0 && "text-destructive")}>
                {isLoading ? '...' : stats.atensi}
              </div>
              <p className="text-xs text-muted-foreground">Perkara butuh perhatian khusus</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-10 gap-4 overflow-hidden">
          {/* Kolom Kiri - Tabel */}
          <div className="md:col-span-6 flex flex-col h-full overflow-hidden">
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
                addLabel: "Tambah Laporan",
              }}
              onRowClick={handleRowClick}
              selectedRowId={selectedCase?.id}
              attentionRowIds={attentionCases}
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
