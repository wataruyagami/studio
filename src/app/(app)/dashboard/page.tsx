'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Landmark, GanttChartSquare, FolderGit2, CheckCircle, List, FileText } from "lucide-react";
import { MapComponent } from "@/components/map";
import { useCollection, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { SectorObject, CriminalCase } from "@/lib/types";
import { useMemo } from "react";
import { useFirebase } from "@/firebase/provider";

export default function DashboardPage() {
  const { firestore } = useFirebase();

  const miningQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'minings');
  }, [firestore]);

  const plantationQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'plantations');
  }, [firestore]);

  const criminalCasesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'criminal_cases');
  }, [firestore]);

  const { data: minings, isLoading: isLoadingMinings } = useCollection<SectorObject>(miningQuery);
  const { data: plantations, isLoading: isLoadingPlantations } = useCollection<SectorObject>(plantationQuery);
  const { data: criminalCases, isLoading: isLoadingCases } = useCollection<CriminalCase>(criminalCasesQuery);
  
  const stats = useMemo(() => {
    const totalMinings = minings?.length ?? 0;
    const totalPlantations = plantations?.length ?? 0;
    
    const cases = criminalCases || [];
    
    const processedCases = cases.filter(
      c => !['P21', 'Henti Lidik', 'Henti Sidik'].includes(c.status_perkara)
    ).length ?? 0;
    
    const completedCases = cases.filter(c => c.status_perkara === 'P21').length ?? 0;

    return { totalMinings, totalPlantations, processedCases, completedCases };
  }, [minings, plantations, criminalCases]);

  const isLoading = isLoadingMinings || isLoadingPlantations || isLoadingCases;

  return (
    <div className="flex flex-col h-full space-y-4 p-4 md:p-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 flex-[1]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Jumlah Objek Tambang
            </CardTitle>
            <Landmark className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? '...' : stats.totalMinings}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Jumlah Objek Perkebunan
            </CardTitle>
            <GanttChartSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? '...' : stats.totalPlantations}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Jumlah Perkara Proses
            </CardTitle>
            <FolderGit2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? '...' : stats.processedCases}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Jumlah Perkara Selesai
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? '...' : stats.completedCases}</div>
          </CardContent>
        </Card>
      </div>
      <div className="grid lg:grid-cols-4 gap-4 flex-[5]">
        <Card className="lg:col-span-1 flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <List className="h-4 w-4" />
              Daftar Objek
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 text-sm text-muted-foreground">
            <p>Daftar data objek akan ditampilkan di sini. Pengguna dapat memilih item untuk melihat detailnya.</p>
          </CardContent>
        </Card>
        <div className="lg:col-span-2">
            <MapComponent />
        </div>
        <Card className="lg:col-span-1 flex flex-col">
            <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Detail Objek
                </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 text-sm text-muted-foreground">
                <p>Pilih salah satu item dari daftar di sebelah kiri untuk melihat detail lengkapnya di sini.</p>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
