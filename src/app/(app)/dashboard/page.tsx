
'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Landmark, GanttChartSquare, FolderGit2, CheckCircle, List, FileText, ShieldHalf } from "lucide-react";
import { MapComponent } from "@/components/map";
import { useCollection, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { SectorObject, CriminalCase } from "@/lib/types";
import { useMemo, useEffect } from "react";
import { useFirebase } from "@/firebase/provider";
import { useUser } from "@/hooks/use-user";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';

function AdminDashboard() {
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

  const combinedRecentData = useMemo(() => {
    const miningData = (minings || []).map(item => ({
      id: item.id,
      name: item.name,
      type: 'Pertambangan',
      date: item.createdAt,
    }));
    const plantationData = (plantations || []).map(item => ({
      id: item.id,
      name: item.name,
      type: 'Perkebunan',
      date: item.createdAt,
    }));
    const caseData = (criminalCases || []).map(item => ({
      id: item.id,
      name: item.nomor_laporan,
      type: 'Perkara',
      date: item.createdAt,
    }));

    return [...miningData, ...plantationData, ...caseData]
        .sort((a, b) => (b.date?.toDate()?.getTime() || 0) - (a.date?.toDate()?.getTime() || 0))
        .slice(0, 20); // show latest 20 items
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
        <Card className="lg:col-span-1 flex flex-col overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <List className="h-4 w-4" />
              Aktivitas Terbaru
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1">
             <ScrollArea className="h-full">
                {isLoading ? (
                    <div className="p-4 space-y-4">
                        {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                    </div>
                ) : (
                    <div className="space-y-1 p-2">
                        {combinedRecentData.map(item => {
                            const Icon = item.type === 'Pertambangan' ? Landmark : item.type === 'Perkebunan' ? GanttChartSquare : ShieldHalf;
                            const date = item.date?.toDate();
                            return (
                                <div key={item.id} className="flex items-center p-2 rounded-md hover:bg-muted/50">
                                    <Icon className="h-5 w-5 mr-3 flex-shrink-0 text-accent" />
                                    <div className="flex-1 overflow-hidden">
                                        <p className="text-sm font-medium truncate">{item.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {item.type} &middot; {date ? formatDistanceToNow(date, { addSuffix: true, locale: id }) : 'Baru saja'}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </ScrollArea>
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

function LapanganDashboard() {
  const { user } = useUser();

  return (
    <div className="flex flex-col items-center justify-center h-full p-4 md:p-6 bg-background">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold font-headline tracking-tight">
          Selamat Datang, {user?.name}
        </h1>
        <p className="text-muted-foreground mt-2">
          Pilih sektor untuk memulai pendataan di lapangan.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
        <Link href="/pertambangan/new">
          <Card className="hover:bg-muted/50 hover:border-accent transition-all duration-300 transform hover:-translate-y-1 cursor-pointer">
            <CardContent className="flex flex-col items-center justify-center p-10 aspect-square">
              <Landmark className="w-20 h-20 mb-4 text-accent" />
              <h2 className="text-xl font-semibold text-center">Input Data Pertambangan</h2>
              <p className="text-sm text-muted-foreground text-center mt-1">
                Tambah data objek baru di sektor pertambangan.
              </p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/perkebunan/new">
          <Card className="hover:bg-muted/50 hover:border-accent transition-all duration-300 transform hover:-translate-y-1 cursor-pointer">
            <CardContent className="flex flex-col items-center justify-center p-10 aspect-square">
              <GanttChartSquare className="w-20 h-20 mb-4 text-accent" />
              <h2 className="text-xl font-semibold text-center">Input Data Perkebunan</h2>
              <p className="text-sm text-muted-foreground text-center mt-1">
                Tambah data objek baru di sektor perkebunan.
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user?.role === 'Staf') {
      router.replace('/staf');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading) {
    return (
      <div className="space-y-4 p-6">
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-[60vh]" />
      </div>
    );
  }

  if (user?.role === 'Lapangan') {
    return <LapanganDashboard />;
  }

  if (user?.role === 'Staf') {
    return null; // or a loading spinner, as redirect is in progress
  }

  return <AdminDashboard />;
}
