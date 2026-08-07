
'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Landmark, GanttChartSquare, FolderGit2, CheckCircle, List, FileText, ShieldHalf, AlertTriangle, Flame } from "lucide-react";
import { MapComponent } from "@/components/map";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, limit, getCountFromServer, where } from "firebase/firestore";
import type { SectorObject, CriminalCase } from "@/lib/types";
import { useMemo, useEffect, useState, useCallback } from "react";
import { useFirebase } from "@/firebase/provider";
import { useUser } from "@/hooks/use-user";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';
import { cn } from "@/lib/utils";
import { ObjectDetail } from "@/components/pertambangan/object-detail";
import { ObjectDetailPerkebunan } from "@/components/perkebunan/object-detail-perkebunan";
import { ObjectDetailLainnya } from "@/components/lainnya/object-detail-lainnya";
import { LaporanPolisiDetail } from "@/components/laporan-polisi/laporan-polisi-detail";
import { Badge } from "@/components/ui/badge";
import { ObjectPieChart } from "@/components/dashboard/object-pie-chart";
import { CaseStatusPieChart } from "@/components/dashboard/case-status-pie-chart";


import { cachedFetch } from '@/lib/data-cache';
import { useCookieState } from '@/lib/cookie-utils';

function AdminDashboard() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [hotspotTimeRange, setHotspotTimeRange] = useCookieState<number>('app_hotspot_time_range', 24);
  const [rawHotspotArea, setHotspotArea] = useCookieState<string>('app_hotspot_area', 'kukar');
  const hotspotArea = useMemo(() => (rawHotspotArea === 'kaltim' ? 'kaltim' : 'kukar'), [rawHotspotArea]);
  const [showKml, setShowKml] = useCookieState<boolean>('app_show_kml', true);
  const [showWms, setShowWms] = useCookieState<boolean>('app_show_wms', true);
  const [showWfs, setShowWfs] = useCookieState<boolean>('app_show_wfs', true);

  const wmsLayers = useMemo(() => {
    if (hotspotTimeRange === 12 || hotspotTimeRange === 24) return 'fires_viirs_24,fires_modis_24';
    if (hotspotTimeRange === 48) return 'fires_viirs_48,fires_modis_48';
    return 'fires_viirs_7,fires_modis_7';
  }, [hotspotTimeRange]);


  const NASA_KMZ_URLS = useMemo(() => [
    "https://firebasestorage.googleapis.com/v0/b/studio-7050084680-2c4aa.firebasestorage.app/o/data%20hotspot%20(07082026_054908).kmz?alt=media"
  ], []);

  const [serverStats, setServerStats] = useState({
    totalMinings: 0,
    totalPlantations: 0,
    totalOthers: 0,
  });

  const canAccessMasterData = useMemo(() => {
    return user?.role === 'Admin' || user?.role === 'Pimpinan' || 
           (user?.role === 'Kanit' && user?.unit === 'Tipidter');
  }, [user]);

  const isKanitNonTipidter = useMemo(() => {
    return user?.role === 'Kanit' && user?.unit !== 'Tipidter';
  }, [user]);

  useEffect(() => {
    async function fetchStats() {
      if (!firestore || !canAccessMasterData) return;
      try {
        const [miningsSnap, plantationsSnap, othersSnap] = await Promise.all([
          getCountFromServer(collection(firestore, 'minings')),
          getCountFromServer(collection(firestore, 'plantations')),
          getCountFromServer(collection(firestore, 'others'))
        ]);
        setServerStats({
          totalMinings: miningsSnap.data().count,
          totalPlantations: plantationsSnap.data().count,
          totalOthers: othersSnap.data().count,
        });
      } catch (error) {
        console.error("Failed to fetch server stats:", error);
      }
    }
    fetchStats();
  }, [firestore, canAccessMasterData]);

  const miningQuery = useMemoFirebase(() => {
    if (!firestore || !canAccessMasterData) return null;
    return query(collection(firestore, 'minings'), orderBy('createdAt', 'desc'), limit(100));
  }, [firestore, canAccessMasterData]);

  const plantationQuery = useMemoFirebase(() => {
    if (!firestore || !canAccessMasterData) return null;
    return query(collection(firestore, 'plantations'), orderBy('createdAt', 'desc'), limit(100));
  }, [firestore, canAccessMasterData]);

  const lainnyaQuery = useMemoFirebase(() => {
    if (!firestore || !canAccessMasterData) return null;
    return query(collection(firestore, 'others'), orderBy('createdAt', 'desc'), limit(100));
  }, [firestore, canAccessMasterData]);

  const criminalCasesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'criminal_cases'), orderBy('createdAt', 'desc'), limit(100));
  }, [firestore]);

  const [hotspots, setHotspots] = useState<any[]>([]);
  const [isLoadingHotspots, setIsLoadingHotspots] = useState(true);

  // Fetch hotspots directly from NRT API and auto-refresh every 60 minutes
  useEffect(() => {
    let isMounted = true;
    async function fetchLiveHotspots() {
      setIsLoadingHotspots(true);
      try {
        // Fetch hotspots using SWR + ETag cachedFetch (3 mins TTL)
        const data = await cachedFetch(`/api/hotspots?days=2&area=${encodeURIComponent(hotspotArea)}`, {}, 3 * 60 * 1000);
        if (isMounted && data && Array.isArray(data.hotspots)) {
          setHotspots(data.hotspots);
        }
      } catch (err) {
        console.error("Failed to fetch live hotspots:", err);
      } finally {
        if (isMounted) {
          setIsLoadingHotspots(false);
        }
      }
    }

    fetchLiveHotspots();

    // Auto-refresh hotspot data every 60 minutes
    const intervalId = setInterval(fetchLiveHotspots, 60 * 60 * 1000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [hotspotArea]);
 // Run once on mount. A refresh button could re-trigger this.
  
  // Filter hotspots based on the selected time range
  const filteredHotspotsByTime = useMemo(() => {
    if (hotspotTimeRange === 0) return hotspots; // All time (well, max 2 days for API)
    const timeAgo = new Date(Date.now() - hotspotTimeRange * 60 * 60 * 1000);
    return hotspots.filter(h => new Date(h.createdAt) >= timeAgo);
  }, [hotspots, hotspotTimeRange]);

  const { data: minings, isLoading: isLoadingMinings } = useCollection<SectorObject>(miningQuery);
  const { data: plantations, isLoading: isLoadingPlantations } = useCollection<SectorObject>(plantationQuery);
  const { data: others, isLoading: isLoadingOthers } = useCollection<SectorObject>(lainnyaQuery);
  const { data: criminalCases, isLoading: isLoadingCases } = useCollection<CriminalCase>(criminalCasesQuery);
  
  const stats = useMemo(() => {
    const totalMinings = serverStats.totalMinings || (minings?.length ?? 0);
    const totalPlantations = serverStats.totalPlantations || (plantations?.length ?? 0);
    const totalOthers = serverStats.totalOthers || (others?.length ?? 0);
    
    const cases = criminalCases || [];
    
    const processedCases = cases.filter(
      c => !['P21', 'Henti Lidik', 'Henti Sidik'].includes(c.status_perkara || '')
    ).length;
    
    const completedCases = cases.filter(c => c.status_perkara === 'P21').length;
    const attentionCases = cases.filter(c => !!c.attentionGivenAt).length;
    const stoppedCases = cases.filter(c => c.status_perkara === 'Henti Lidik' || c.status_perkara === 'Henti Sidik').length;

    const unitCounts: Record<string, number> = {};
    cases.forEach(c => {
       if (c.unit) {
           unitCounts[c.unit] = (unitCounts[c.unit] || 0) + 1;
       }
    });
    let topUnit = "-";
    let maxCount = 0;
    for (const [unit, count] of Object.entries(unitCounts)) {
        if (count > maxCount) {
            maxCount = count;
            topUnit = unit;
        }
    }

    return { totalMinings, totalPlantations, totalOthers, processedCases, completedCases, attentionCases, stoppedCases, topUnit, topUnitCount: maxCount, totalCases: cases.length };
  }, [minings, plantations, others, criminalCases, serverStats]);

  const combinedData = useMemo(() => {
    const miningData = (minings || []).map(item => ({ ...item, itemType: 'Pertambangan' }));
    const plantationData = (plantations || []).map(item => ({ ...item, itemType: 'Perkebunan' }));
    const lainnyaData = (others || []).map(item => ({ ...item, itemType: 'Lainnya' }));
    const caseData = (criminalCases || []).map(item => ({ ...item, itemType: 'Perkara', name: item.nomor_laporan }));
    return [...miningData, ...plantationData, ...lainnyaData, ...caseData];
  }, [minings, plantations, others, criminalCases]);

  const mapMarkers = useMemo(() => {
    const filteredHotspots = filteredHotspotsByTime || [];

    return (minings || [])
      .concat(plantations || [])
      .concat(others || [])
      .concat(filteredHotspots)
      .map(d => ({
        lat: d.latitude,
        lng: d.longitude,
        id: d.id,
        name: d.name,
        subType: d.subType || ((d as any).confidence ? `Confidence: ${(d as any).confidence}` : ""),
        location: d.location,
        desa: (d as any).desa,
        kecamatan: (d as any).kecamatan,
        kabupaten: (d as any).kabupaten || "Kutai Kartanegara",
        provinsi: (d as any).provinsi || "Kalimantan Timur",
        brightness: (d as any).brightness,
        confidence: (d as any).confidence,
        acq_date: (d as any).acq_date,
        acq_time: (d as any).acq_time,
        satellite: (d as any).satellite,
        instrument: (d as any).instrument,
        frp: (d as any).frp,
        daynight: (d as any).daynight,
        hasKmz: (d as any).hasKmz,
        hasSatellite: (d as any).hasSatellite,
      }));
  }, [minings, plantations, others, filteredHotspotsByTime]);

  
  const recentActivityData = useMemo(() => {
    return combinedData
        .map(item => ({
            id: item.id,
            name: item.name,
            itemType: item.itemType,
            location: (item as any).location,
            date: item.createdAt,
            status_perkara: (item as CriminalCase).status_perkara,
        }))
        .sort((a, b) => {
            const timeA = typeof a.date?.toDate === 'function' ? a.date.toDate().getTime() : (a.date ? new Date((a.date as any).seconds ? (a.date as any).seconds * 1000 : a.date as any).getTime() : 0);
            const timeB = typeof b.date?.toDate === 'function' ? b.date.toDate().getTime() : (b.date ? new Date((b.date as any).seconds ? (b.date as any).seconds * 1000 : b.date as any).getTime() : 0);
            return timeB - timeA;
        })
        .slice(0, 20); 
  }, [combinedData]);

  const [mobileTab, setMobileTab] = useCookieState<'map' | 'activity' | 'detail'>('app_dashboard_mobile_tab', 'map');

  const isLoadingMasterData = isLoadingMinings || isLoadingPlantations || isLoadingOthers || isLoadingCases;
  const isLoading = isLoadingMasterData;

  const handleItemClick = useCallback((itemId: string | null) => {
    if (!itemId) {
      setSelectedItem(null);
      return;
    }
    const item = combinedData.find(d => d.id === itemId);
    if (item) {
      setSelectedItem((prev: any) => prev?.id === itemId ? null : item);
      setMobileTab('detail');
    }
  }, [combinedData]);

  useEffect(() => {
    if (selectedItem) {
        const itemExists = combinedData.some(item => item.id === selectedItem.id);
        if (!itemExists) {
            setSelectedItem(null);
        }
    }
  }, [selectedItem, combinedData]);
  
  const renderDetailView = () => {
    if (!selectedItem) {
      return (
        <div className="flex flex-col h-full p-4 space-y-4">
            {canAccessMasterData && (
              <Card className="flex-1 bg-muted/30 hidden md:flex flex-col">
                  <CardHeader>
                    <CardTitle className="text-base">Perbandingan Objek</CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 -mt-4">
                      <ObjectPieChart 
                        miningCount={stats.totalMinings} 
                        plantationCount={stats.totalPlantations} 
                        lainnyaCount={stats.totalOthers}
                      />
                  </CardContent>
              </Card>
            )}
            <Card className="flex-1 bg-muted/30 hidden md:flex flex-col">
                <CardHeader>
                  <CardTitle className="text-base">Perbandingan Status Perkara</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 -mt-4">
                    <CaseStatusPieChart
                      processedCount={stats.processedCases}
                      completedCount={stats.completedCases}
                    />
                </CardContent>
            </Card>
            <div className="md:hidden flex flex-col items-center justify-center p-6 text-center text-muted-foreground space-y-2">
              <List className="h-8 w-8 opacity-50" />
              <p className="text-sm font-medium">Pilih salah satu objek atau aktivitas untuk melihat detail informasi.</p>
            </div>
        </div>
      );
    }

    switch (selectedItem.itemType) {
      case 'Pertambangan':
        return <ObjectDetail object={selectedItem} data={minings || []} hoveredObject={null} />;
      case 'Perkebunan':
        return <ObjectDetailPerkebunan object={selectedItem} data={plantations || []} hoveredObject={null} />;
      case 'Lainnya':
        return <ObjectDetailLainnya object={selectedItem} data={others || []} hoveredObject={null} />;
      case 'Perkara':
        return <LaporanPolisiDetail caseData={selectedItem} data={criminalCases || []} />;
      default:
        return null;
    }
  };

  const StatusBadge = ({ status }: { status: CriminalCase['status_perkara'] }) => {
    const variant: 'default' | 'secondary' | 'destructive' | 'outline' =
      status === 'P21'
        ? 'default'
        : ['Lidik', 'Sidik'].includes(status)
        ? 'outline'
        : ['Henti Lidik', 'Henti Sidik'].includes(status)
        ? 'destructive'
        : 'secondary';
    
    const statusColor = status === 'P21' ? 'bg-green-500 hover:bg-green-600' :
                        status === 'Sidik' ? 'border-amber-500 text-amber-500' :
                        '';
  
    return <Badge variant={variant} className={cn("whitespace-nowrap text-xs", statusColor)}>{status}</Badge>;
  };

  const MapControls = () => (
    <div className="absolute top-2 right-14 z-10 flex flex-wrap justify-end gap-2 pointer-events-auto">
      <div className="bg-background/65 backdrop-blur-md hover:bg-background/85 transition-all duration-300 rounded-md shadow-md border border-border/50 px-2 flex items-center gap-2 h-9">
        <Label htmlFor="wfs-toggle" className="text-[11px] cursor-pointer text-muted-foreground font-semibold uppercase tracking-wider">FIRMS WFS</Label>
        <Switch checked={showWfs} onCheckedChange={setShowWfs} id="wfs-toggle" className="scale-75 data-[state=checked]:bg-blue-500" />
      </div>
      <div className="bg-background/65 backdrop-blur-md hover:bg-background/85 transition-all duration-300 rounded-md shadow-md border border-border/50 px-2 flex items-center gap-2 h-9">
        <Label htmlFor="wms-toggle" className="text-[11px] cursor-pointer text-muted-foreground font-semibold uppercase tracking-wider">Citra WMS</Label>
        <Switch checked={showWms} onCheckedChange={setShowWms} id="wms-toggle" className="scale-75 data-[state=checked]:bg-yellow-500" />
      </div>
      <div className="bg-background/65 backdrop-blur-md hover:bg-background/85 transition-all duration-300 rounded-md shadow-md border border-border/50 px-2 flex items-center gap-2 h-9">
        <Label htmlFor="kmz-toggle" className="text-[11px] cursor-pointer text-muted-foreground font-semibold uppercase tracking-wider">Data KMZ</Label>
        <Switch checked={showKml} onCheckedChange={setShowKml} id="kmz-toggle" className="scale-75 data-[state=checked]:bg-orange-500" />
      </div>
      <div className="bg-background/65 backdrop-blur-md hover:bg-background/85 transition-all duration-300 rounded-md shadow-md border border-border/50">
        <Select value={hotspotArea} onValueChange={(v) => setHotspotArea(v)}>
          <SelectTrigger className="w-[130px] h-9 text-xs bg-transparent border-0">
            <SelectValue placeholder="Cakupan Wilayah" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="kukar">Kutai Kartanegara</SelectItem>
            <SelectItem value="kaltim">Kaltim (Provinsi)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="bg-background/65 backdrop-blur-md hover:bg-background/85 transition-all duration-300 rounded-md shadow-md border border-border/50">
        <Select value={hotspotTimeRange.toString()} onValueChange={(v) => setHotspotTimeRange(Number(v))}>
          <SelectTrigger className="w-[140px] h-9 text-xs bg-transparent border-0">
            <SelectValue placeholder="Waktu Hotspot" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="12">12 Jam Terakhir</SelectItem>
            <SelectItem value="24">24 Jam Terakhir</SelectItem>
            <SelectItem value="48">48 Jam Terakhir</SelectItem>
            <SelectItem value="0">Semua Waktu</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );


  return (
    <div className="min-h-[calc(100vh-7.5rem)] lg:h-page lg:max-h-[calc(100vh-7.5rem)] flex flex-col space-y-3 p-3 sm:p-4 overflow-hidden pb-4 mb-2">
      {/* Translucent Muted Yellow Highlight Container with Crisp White Outline */}
      <div className="bg-amber-500/10 dark:bg-amber-500/15 backdrop-blur-md border border-white/50 p-2.5 sm:p-3 rounded-xl shadow-md ring-1 ring-white/30 flex-shrink-0 relative">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3 md:gap-4">
        {canAccessMasterData && (
          <>
            <Card className="bg-amber-50/50 dark:bg-amber-900/10 border-white/60 dark:border-white/30 p-2.5 sm:p-3 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2 overflow-hidden">
                <Landmark className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-amber-900 dark:text-amber-200 truncate">
                  Objek Tambang
                </span>
              </div>
              <span className="text-base sm:text-lg font-bold text-amber-950 dark:text-amber-100 ml-2 flex-shrink-0">
                {isLoading ? '...' : stats.totalMinings}
              </span>
            </Card>
            <Card className="bg-emerald-50/50 dark:bg-emerald-900/10 border-white/60 dark:border-white/30 p-2.5 sm:p-3 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2 overflow-hidden">
                <GanttChartSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200 truncate">
                  Objek Perkebunan
                </span>
              </div>
              <span className="text-base sm:text-lg font-bold text-emerald-950 dark:text-emerald-100 ml-2 flex-shrink-0">
                {isLoading ? '...' : stats.totalPlantations}
              </span>
            </Card>
            <Card className="bg-blue-50/50 dark:bg-blue-900/10 border-white/60 dark:border-white/30 p-2.5 sm:p-3 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2 overflow-hidden">
                <FolderGit2 className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-blue-900 dark:text-blue-200 truncate">
                  Objek Lainnya
                </span>
              </div>
              <span className="text-base sm:text-lg font-bold text-blue-950 dark:text-blue-100 ml-2 flex-shrink-0">
                {isLoading ? '...' : stats.totalOthers}
              </span>
            </Card>
          </>
        )}
        {isKanitNonTipidter && (
          <>
            <Card className="bg-slate-50/50 dark:bg-slate-900/10 border-white/60 dark:border-white/30 p-2.5 sm:p-3 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2 overflow-hidden">
                <List className="h-4 w-4 text-slate-600 dark:text-slate-400 flex-shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-200 truncate">
                  Jumlah Laporan
                </span>
              </div>
              <span className="text-base sm:text-lg font-bold text-slate-950 dark:text-slate-100 ml-2 flex-shrink-0">
                {isLoading ? '...' : stats.totalCases}
              </span>
            </Card>
            <Card className="bg-red-50/50 dark:bg-red-900/10 border-white/60 dark:border-white/30 p-2.5 sm:p-3 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2 overflow-hidden">
                <ShieldHalf className="h-4 w-4 text-red-600 dark:text-red-400 flex-shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-red-900 dark:text-red-200 truncate">
                  Perkara Dihentikan
                </span>
              </div>
              <span className="text-base sm:text-lg font-bold text-red-950 dark:text-red-100 ml-2 flex-shrink-0">
                {isLoading ? '...' : stats.stoppedCases}
              </span>
            </Card>
            <Card className="bg-indigo-50/50 dark:bg-indigo-900/10 border-white/60 dark:border-white/30 p-2.5 sm:p-3 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2 overflow-hidden">
                <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-indigo-900 dark:text-indigo-200 truncate">
                  Unit Terbanyak
                </span>
              </div>
              <span className="text-xs sm:text-sm font-bold text-indigo-950 dark:text-indigo-100 ml-2 truncate" title={stats.topUnit}>
                {isLoading ? '...' : (stats.topUnit !== '-' ? `${stats.topUnit} (${stats.topUnitCount})` : '-')}
              </span>
            </Card>
          </>
        )}
        <Card className={cn("bg-purple-50/50 dark:bg-purple-900/10 border-white/60 dark:border-white/30 p-2.5 sm:p-3 flex items-center justify-between shadow-sm", (!canAccessMasterData && !isKanitNonTipidter) && "lg:col-start-1")}>
          <div className="flex items-center gap-2 overflow-hidden">
            <ShieldHalf className="h-4 w-4 text-purple-600 dark:text-purple-400 flex-shrink-0" />
            <span className="text-xs sm:text-sm font-medium text-purple-900 dark:text-purple-200 truncate">
              Perkara Proses
            </span>
          </div>
          <span className="text-base sm:text-lg font-bold text-purple-950 dark:text-purple-100 ml-2 flex-shrink-0">
            {isLoading ? '...' : stats.processedCases}
          </span>
        </Card>
        <Card className="bg-teal-50/50 dark:bg-teal-900/10 border-white/60 dark:border-white/30 p-2.5 sm:p-3 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2 overflow-hidden">
            <CheckCircle className="h-4 w-4 text-teal-600 dark:text-teal-400 flex-shrink-0" />
            <span className="text-xs sm:text-sm font-medium text-teal-900 dark:text-teal-200 truncate">
              Perkara Selesai
            </span>
          </div>
          <span className="text-base sm:text-lg font-bold text-teal-950 dark:text-teal-100 ml-2 flex-shrink-0">
            {isLoading ? '...' : stats.completedCases}
          </span>
        </Card>
        <Card className={cn("bg-rose-50/50 dark:bg-rose-900/10 border-white/60 dark:border-white/30 p-2.5 sm:p-3 flex items-center justify-between shadow-sm", stats.attentionCases > 0 && "border-rose-500 bg-rose-100 dark:bg-rose-900/30")}>
          <div className="flex items-center gap-2 overflow-hidden">
            <AlertTriangle className={cn("h-4 w-4 text-rose-600 dark:text-rose-400 flex-shrink-0", stats.attentionCases > 0 && "text-rose-600 dark:text-rose-500 animate-pulse")} />
            <span className="text-xs sm:text-sm font-medium text-rose-900 dark:text-rose-200 truncate">
              Perkara Atensi
            </span>
          </div>
          <span className={cn("text-base sm:text-lg font-bold text-rose-950 dark:text-rose-100 ml-2 flex-shrink-0", stats.attentionCases > 0 && "text-rose-600 dark:text-rose-400")}>
            {isLoading ? '...' : stats.attentionCases}
          </span>
        </Card>
        </div>
      </div>

      {/* Real Ruler-Shaped Horizontal Divider Line (Pembatas Nyata Berbentuk Penggaris Putih) */}
      <div className="relative my-0.5 flex items-center justify-center flex-shrink-0 select-none" aria-hidden="true">
        <div className="w-full h-2.5 rounded bg-white/10 border-t border-b border-white/60 relative overflow-hidden flex items-end justify-between px-1 shadow-sm">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.75)_0_1.5px,transparent_1.5px_12px)] opacity-90" />
          <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,1)_0_2px,transparent_2px_48px)] h-1.5" />
        </div>
      </div>

      {/* Mobile Tab Navigator (Hidden on Desktop) */}
      <div className="flex lg:hidden rounded-lg bg-muted/60 p-1 gap-1 flex-shrink-0">
        <button
          onClick={() => setMobileTab('map')}
          className={cn(
            "flex-1 text-xs font-semibold py-2 rounded-md transition-all flex items-center justify-center gap-1.5",
            mobileTab === 'map' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          )}
        >
          <Landmark className="h-3.5 w-3.5" />
          Peta Digital
        </button>
        <button
          onClick={() => setMobileTab('activity')}
          className={cn(
            "flex-1 text-xs font-semibold py-2 rounded-md transition-all flex items-center justify-center gap-1.5",
            mobileTab === 'activity' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          )}
        >
          <List className="h-3.5 w-3.5" />
          Aktivitas
        </button>
        <button
          onClick={() => setMobileTab('detail')}
          className={cn(
            "flex-1 text-xs font-semibold py-2 rounded-md transition-all flex items-center justify-center gap-1.5 relative",
            mobileTab === 'detail' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          )}
        >
          <FileText className="h-3.5 w-3.5" />
          Detail
          {selectedItem && (
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse ml-0.5" />
          )}
        </button>
      </div>

      {/* Desktop Grid Layout (Hidden on Mobile) */}
      <div className="hidden lg:grid lg:grid-cols-4 gap-4 flex-1 min-h-0 overflow-hidden lg:max-h-[calc(100vh-13rem)]">
        <Card className="lg:col-span-1 flex flex-col overflow-hidden h-full max-h-[calc(100vh-13rem)]">
          <CardHeader className="pb-2 flex-shrink-0">
            <CardTitle className="text-base flex items-center gap-2">
              <List className="h-4 w-4" />
              Aktivitas Terbaru
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 min-h-0 overflow-hidden">
             <ScrollArea className="h-full">
                {isLoadingMasterData ? (
                    <div className="p-4 space-y-4">
                        {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                    </div>
                ) : (
                    <div className="space-y-1 p-2">
                        {recentActivityData.map(item => {
                            const Icon = item.itemType === 'Pertambangan' ? Landmark : item.itemType === 'Perkebunan' ? GanttChartSquare : item.itemType === 'Lainnya' ? FolderGit2 : item.itemType === 'Hotspot NASA' ? Flame : ShieldHalf;
                            const date = item.date ? (typeof (item.date as any).toDate === 'function' ? (item.date as any).toDate() : new Date((item.date as any).seconds ? (item.date as any).seconds * 1000 : item.date as any)) : undefined;
                            const isSelected = selectedItem?.id === item.id;
                            return (
                                <div 
                                    key={item.id} 
                                    tabIndex={0}
                                    role="button"
                                    className={cn("flex items-center p-2 rounded-md hover:bg-muted/50 focus-visible:bg-accent focus-visible:text-accent-foreground cursor-pointer transition-colors", isSelected && "bg-accent text-accent-foreground")}
                                    onClick={() => handleItemClick(item.id)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            handleItemClick(item.id);
                                        }
                                    }}
                                >
                                    <Icon className="h-5 w-5 mr-3 flex-shrink-0" />
                                    <div className="flex-1 overflow-hidden">
                                        <p className="text-sm font-medium truncate">{item.name}</p>
                                        <p className={cn("text-xs", isSelected ? "text-accent-foreground/80" : "text-muted-foreground")}>
                                            {item.itemType} &middot; {date ? formatDistanceToNow(date, { addSuffix: true, locale: id }) : 'Baru saja'}
                                        </p>
                                        {item.location && (
                                            <p className={cn("text-[11px] truncate mt-0.5", isSelected ? "text-accent-foreground/70" : "text-muted-foreground/70")}>
                                                {item.location}
                                            </p>
                                        )}
                                    </div>
                                    {item.itemType === 'Perkara' && (
                                        <div className="ml-2">
                                            <StatusBadge status={item.status_perkara} />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </ScrollArea>
          </CardContent>
        </Card>
        <div className="lg:col-span-2 relative h-full min-h-[380px] max-h-[calc(100vh-13rem)] rounded-lg overflow-hidden border">
            <MapControls />
            <MapComponent 
              markers={mapMarkers}
              selectedMarkerId={selectedItem?.id}
              onMarkerClick={handleItemClick}
              kmlUrls={showKml ? NASA_KMZ_URLS : undefined}
              showKml={showKml}
              showWms={showWms}
              showWfs={showWfs}
              showRealtime={true}
              wmsLayers={wmsLayers}
              center={selectedItem?.latitude && selectedItem?.longitude ? { lat: selectedItem.latitude, lng: selectedItem.longitude } : undefined}
              zoom={selectedItem ? 14 : undefined}
            />
        </div>
        <Card className="lg:col-span-1 flex flex-col overflow-hidden h-full max-h-[calc(100vh-13rem)]">
          <ScrollArea className="h-full w-full">
            {renderDetailView()}
          </ScrollArea>
        </Card>
      </div>

      {/* Mobile Active Tab View (Hidden on Desktop) */}
      <div className="lg:hidden flex-1 flex flex-col min-h-[50vh] overflow-hidden">
        {mobileTab === 'map' && (
          <div className="h-[55vh] rounded-lg overflow-hidden border relative">
            <MapControls />
            <MapComponent 
              markers={mapMarkers}
              selectedMarkerId={selectedItem?.id}
              onMarkerClick={handleItemClick}
              kmlUrls={showKml ? NASA_KMZ_URLS : undefined}
              showKml={showKml}
              showWms={showWms}
              showWfs={showWfs}
              showRealtime={true}
              wmsLayers={wmsLayers}
              center={selectedItem?.latitude && selectedItem?.longitude ? { lat: selectedItem.latitude, lng: selectedItem.longitude } : undefined}
              zoom={selectedItem ? 14 : undefined}
            />
          </div>
        )}


        {mobileTab === 'activity' && (
          <Card className="flex-1 flex flex-col overflow-hidden h-[55vh]">
            <CardHeader className="pb-2 p-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <List className="h-4 w-4" />
                Aktivitas Terbaru
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-hidden">
               <ScrollArea className="h-full">
                  {isLoadingMasterData ? (
                      <div className="p-3 space-y-3">
                          {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
                      </div>
                  ) : (
                      <div className="space-y-1 p-2">
                          {recentActivityData.map(item => {
                              const Icon = item.itemType === 'Pertambangan' ? Landmark : item.itemType === 'Perkebunan' ? GanttChartSquare : item.itemType === 'Lainnya' ? FolderGit2 : item.itemType === 'Hotspot NASA' ? Flame : ShieldHalf;
                              const date = item.date ? (typeof (item.date as any).toDate === 'function' ? (item.date as any).toDate() : new Date((item.date as any).seconds ? (item.date as any).seconds * 1000 : item.date as any)) : undefined;
                              const isSelected = selectedItem?.id === item.id;
                              return (
                                  <div 
                                      key={item.id} 
                                      className={cn("flex items-center p-2 rounded-md hover:bg-muted/50 cursor-pointer", isSelected && "bg-accent text-accent-foreground")}
                                      onClick={() => handleItemClick(item.id)}
                                  >
                                      <Icon className="h-4 w-4 mr-2.5 flex-shrink-0" />
                                      <div className="flex-1 overflow-hidden">
                                          <p className="text-xs font-medium truncate">{item.name}</p>
                                          <p className={cn("text-[10px]", isSelected ? "text-accent-foreground/80" : "text-muted-foreground")}>
                                              {item.itemType} &middot; {date ? formatDistanceToNow(date, { addSuffix: true, locale: id }) : 'Baru saja'}
                                          </p>
                                          {item.location && (
                                              <p className={cn("text-[9px] truncate mt-0.5", isSelected ? "text-accent-foreground/70" : "text-muted-foreground/70")}>
                                                  {item.location}
                                              </p>
                                          )}
                                      </div>
                                      {item.itemType === 'Perkara' && (
                                          <div className="ml-2">
                                              <StatusBadge status={item.status_perkara} />
                                          </div>
                                      )}
                                  </div>
                              );
                          })}
                      </div>
                  )}
              </ScrollArea>
            </CardContent>
          </Card>
        )}
        {mobileTab === 'detail' && (
          <Card className="flex-1 flex flex-col overflow-hidden h-[55vh]">
            <ScrollArea className="h-full w-full">
              {renderDetailView()}
            </ScrollArea>
          </Card>
        )}
      </div>
    </div>
  );
}

function LapanganDashboard() {
  const { user } = useUser();

  return (
    <div className="flex flex-col items-center justify-center h-full p-4 md:p-6 bg-background">
      <div className="text-center mb-8 md:mb-12">
        <h1 className="text-2xl md:text-3xl font-bold font-headline tracking-tight">
          Selamat Datang, {user?.name}
        </h1>
        <p className="text-muted-foreground mt-2 max-w-md mx-auto">
          Pilih sektor untuk memulai pendataan di lapangan.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 w-full max-w-lg md:max-w-4xl">
        <Link href="/pertambangan/new">
          <Card className="hover:bg-muted/50 hover:border-accent transition-all duration-300 transform hover:-translate-y-1 cursor-pointer">
            <CardContent className="flex flex-col items-center justify-center p-6 md:p-10 aspect-square">
              <Landmark className="w-16 h-16 md:w-20 md:h-20 mb-4 text-accent" />
              <h2 className="text-lg md:text-xl font-semibold text-center">Input Data Pertambangan</h2>
              <p className="text-sm text-muted-foreground text-center mt-1">
                Tambah data objek baru di sektor pertambangan.
              </p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/perkebunan/new">
          <Card className="hover:bg-muted/50 hover:border-accent transition-all duration-300 transform hover:-translate-y-1 cursor-pointer">
            <CardContent className="flex flex-col items-center justify-center p-6 md:p-10 aspect-square">
              <GanttChartSquare className="w-16 h-16 md:w-20 md:h-20 mb-4 text-accent" />
              <h2 className="text-lg md:text-xl font-semibold text-center">Input Data Perkebunan</h2>
              <p className="text-sm text-muted-foreground text-center mt-1">
                Tambah data objek baru di sektor perkebunan.
              </p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/lainnya/new">
          <Card className="hover:bg-muted/50 hover:border-accent transition-all duration-300 transform hover:-translate-y-1 cursor-pointer">
            <CardContent className="flex flex-col items-center justify-center p-6 md:p-10 aspect-square">
              <FolderGit2 className="w-16 h-16 md:w-20 md:h-20 mb-4 text-accent" />
              <h2 className="text-lg md:text-xl font-semibold text-center">Input Data Lainnya</h2>
              <p className="text-sm text-muted-foreground text-center mt-1">
                Tambah data objek baru di sektor lainnya.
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

    if (isUserLoading) {
      return (
        <div className="space-y-4 p-6">
          <div className="grid gap-4 grid-cols-2 md:grid-cols-5">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-[60vh]" />
        </div>
      );
    }
  
    // The redirect for 'Staf' is handled in the main layout.
    // This check prevents rendering AdminDashboard while the redirect is in flight.
    if (user?.role === 'Staf') {
      return null;
    }
    
    if (user?.role === 'Lapangan') {
      return <LapanganDashboard />;
    }
  
    // Admin and other roles will see the AdminDashboard.
    return <AdminDashboard />;
  }
    

    

    
