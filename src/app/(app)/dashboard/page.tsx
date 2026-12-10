
'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Landmark, GanttChartSquare, FolderGit2, CheckCircle, List, FileText, ShieldHalf, AlertTriangle, Trees, ShieldCheck, Maximize2, Minimize2, Layers, X, ExternalLink, MapPin, Building2, Scale } from "lucide-react";
import { MapComponent } from "@/components/map";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
import { ObjectBarChart } from "@/components/dashboard/object-bar-chart";
import { CaseStatusLineChart } from "@/components/dashboard/case-status-line-chart";
import { ForestOverlapRollingWidget, type ForestOverlapItem } from "@/components/dashboard/forest-overlap-rolling-widget";
import { ForestOverlapAiBox } from "@/components/shared/forest-overlap-ai-box";


import { useCookieState } from '@/lib/cookie-utils';

interface SelectedSpatialOverlay {
  type: 'IUP' | 'HGU';
  id: string;
  name: string;
  badanUsaha?: string;
  alamat?: string;
  izin?: string;
  komoditas?: string;
  kabupaten?: string;
  provinsi?: string;
  luas?: string;
  koordinat?: string;
  forestSkema?: string;
}

function StatusBadge({ status }: { status: CriminalCase['status_perkara'] }) {
  const variant: 'default' | 'secondary' | 'destructive' | 'outline' =
    status === 'P21'
      ? 'default'
      : ['Lidik', 'Sidik'].includes(status)
      ? 'outline'
      : ['Henti Lidik', 'Henti Sidik'].includes(status)
      ? 'destructive'
      : 'secondary';

  const statusColor =
    status === 'P21'
      ? 'bg-green-500 hover:bg-green-600'
      : status === 'Sidik'
      ? 'border-amber-500 text-amber-500'
      : '';

  return (
    <Badge variant={variant} className={cn('whitespace-nowrap text-xs', statusColor)}>
      {status}
    </Badge>
  );
}

function AdminDashboard() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [selectedSpatial, setSelectedSpatial] = useState<SelectedSpatialOverlay | null>(null);
  const [focusCoord, setFocusCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [showProtectedArea, setShowProtectedArea] = useCookieState<boolean>('app_show_protected_area', true);
  const [showIupOverlay, setShowIupOverlay] = useCookieState<boolean>('app_dashboard_show_iup', false);
  const [showHguOverlay, setShowHguOverlay] = useCookieState<boolean>('app_dashboard_show_hgu', false);
  const [showForestHatch, setShowForestHatch] = useCookieState<boolean>('app_dashboard_show_forest_hatch', false);
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  
  const [listTypeFilter, setListTypeFilter] = useCookieState<string>('app_dashboard_list_filter', 'all');
  const [listSortOrder, setListSortOrder] = useCookieState<string>('app_dashboard_list_sort', 'newest');

  // Listen to Escape key to exit fullscreen map
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMapFullscreen) {
        setIsMapFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMapFullscreen]);

  const [serverStats, setServerStats] = useState({
    totalMinings: 0,
    totalPlantations: 0,
    totalOthers: 0,
  });

  const canAccessMasterData = useMemo(() => {
    const role = (user?.role || '').trim().toLowerCase();
    return role === 'admin' || role === 'pimpinan';
  }, [user]);

  const isKanitNonTipidter = false;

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
    const miningData = (minings || []).map(m => ({ ...m, itemType: 'Pertambangan' }));
    const plantationData = (plantations || []).map(p => ({ ...p, itemType: 'Perkebunan' }));
    const lainnyaData = (others || []).map(l => ({ ...l, itemType: 'Lainnya' }));
    const caseData = (criminalCases || []).map(c => ({ ...c, itemType: 'Perkara' }));
    return [...miningData, ...plantationData, ...lainnyaData, ...caseData];
  }, [minings, plantations, others, criminalCases]);

  const mapMarkers = useMemo(() => {
    return (minings || [])
      .concat(plantations || [])
      .concat(others || [])
      .map(d => ({
        lat: d.latitude ?? null,
        lng: d.longitude ?? null,
        id: d.id,
        name: d.name,
        subType: d.subType || "",
        location: d.location,
        desa: (d as any).desa,
        kecamatan: (d as any).kecamatan,
        kabupaten: (d as any).kabupaten || "Kutai Kartanegara",
        provinsi: (d as any).provinsi || "Kalimantan Timur",
        hasKmz: (d as any).hasKmz,
        hasSatellite: (d as any).hasSatellite,
      }));
  }, [minings, plantations, others]);

  
  const recentActivityData = useMemo(() => {
    let filtered = combinedData;
    if (listTypeFilter !== 'all') {
      filtered = filtered.filter(item => item.itemType === listTypeFilter);
    }

    return filtered
        .map(item => ({
            id: item.id,
            name: (item as any).name,
            itemType: item.itemType,
            location: (item as any).location,
            date: item.createdAt || (item as any).date,
            status_perkara: (item as CriminalCase).status_perkara,
        }))
        .sort((a, b) => {
            const timeA = typeof a.date?.toDate === 'function' ? a.date.toDate().getTime() : (a.date ? new Date((a.date as any).seconds ? (a.date as any).seconds * 1000 : a.date as any).getTime() : 0);
            const timeB = typeof b.date?.toDate === 'function' ? b.date.toDate().getTime() : (b.date ? new Date((b.date as any).seconds ? (b.date as any).seconds * 1000 : b.date as any).getTime() : 0);
            return listSortOrder === 'oldest' ? timeA - timeB : timeB - timeA;
        })
        .slice(0, 20); 
  }, [combinedData, listTypeFilter, listSortOrder]);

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
      setSelectedSpatial(null);
      setSelectedItem((prev: any) => prev?.id === itemId ? null : item);
      setMobileTab('detail');
    }
  }, [combinedData, setMobileTab]);

  const handleSelectOverlap = useCallback((item: ForestOverlapItem) => {
    setSelectedItem(null);
    setSelectedSpatial({
      type: item.type,
      id: item.id,
      name: item.name,
      badanUsaha: item.badanUsaha,
      alamat: item.alamat,
      izin: item.izin,
      komoditas: item.komoditas,
      kabupaten: item.kabupaten,
      provinsi: item.provinsi,
      luas: item.luasTotalHa != null ? String(item.luasTotalHa) : undefined,
      koordinat: item.center?.length === 2 ? `${item.center[0].toFixed(5)}, ${item.center[1].toFixed(5)}` : undefined,
      forestSkema: item.forestSkema,
    });
    if (item.type === 'IUP') {
      setShowIupOverlay(true);
    } else {
      setShowHguOverlay(true);
    }
    setShowForestHatch(true);
    if (item.center?.length === 2) {
      setFocusCoord({ lat: item.center[0], lng: item.center[1] });
    }
  }, [setShowIupOverlay, setShowHguOverlay, setShowForestHatch]);

  const handleDashboardIupSelect = useCallback((id: string | null, feature?: any) => {
    if (!id) {
      setSelectedSpatial((prev) => (prev?.type === 'IUP' ? null : prev));
      return;
    }
    const p = feature?.properties || {};
    setSelectedItem(null);
    setSelectedSpatial({
      type: 'IUP',
      id: String(id),
      name: String(p.nama_usaha || p.NAMA_USAHA || p.nama_perusahaan || `IUP #${id}`),
      badanUsaha: p.badan_usah || p.badan_usaha || undefined,
      alamat: p.alamat || p.lokasi || undefined,
      izin: p.jenis_izin || p.JENIS_IZIN || undefined,
      komoditas: p.komoditas || p.KOMODITAS || undefined,
      kabupaten: p.nama_kab || p.kabupaten || undefined,
      provinsi: p.nama_prov || p.provinsi || undefined,
      luas: p.luas_sk != null ? String(p.luas_sk) : p.luas != null ? String(p.luas) : undefined,
      koordinat: p.koordinat || undefined,
    });
  }, []);

  const handleDashboardHguSelect = useCallback((id: string | null, feature?: any) => {
    if (!id) {
      setSelectedSpatial((prev) => (prev?.type === 'HGU' ? null : prev));
      return;
    }
    const p = feature?.properties || {};
    setSelectedItem(null);
    setSelectedSpatial({
      type: 'HGU',
      id: String(id),
      name: String(p.keterangan || p.ktgr_ktdsn || p.skema || `HGU #${id}`),
      badanUsaha: 'Konsesi HGU / Perkebunan',
      alamat: [p.kab_kota || p.kabupaten, p.provinsi].filter(Boolean).join(', ') || undefined,
      izin: p.ktgr_ktdsn || p.kategori || undefined,
      komoditas: p.skema || undefined,
      kabupaten: p.kab_kota || p.kabupaten || undefined,
      provinsi: p.provinsi || undefined,
      luas: p.luas != null ? String(p.luas) : undefined,
      koordinat: p.koordinat || undefined,
      forestSkema: p.skema || undefined,
    });
  }, []);

  const handleToggleIupOverlay = useCallback((checked: boolean) => {
    setShowIupOverlay(checked);
    if (!checked) {
      setSelectedSpatial((prev) => (prev?.type === 'IUP' ? null : prev));
    }
  }, [setShowIupOverlay]);

  const handleToggleHguOverlay = useCallback((checked: boolean) => {
    setShowHguOverlay(checked);
    if (!checked) {
      setSelectedSpatial((prev) => (prev?.type === 'HGU' ? null : prev));
    }
  }, [setShowHguOverlay]);

  useEffect(() => {
    if (selectedItem) {
        const itemExists = combinedData.some(item => item.id === selectedItem.id);
        if (!itemExists) {
            setSelectedItem(null);
        }
    }
  }, [selectedItem, combinedData]);
  
  const renderDetailView = () => {
    if (selectedSpatial) {
      const targetUrl =
        selectedSpatial.type === 'IUP'
          ? `/data-iup?focusId=${encodeURIComponent(selectedSpatial.id)}&forestOverlay=1`
          : `/data-hgu?focusId=${encodeURIComponent(selectedSpatial.id)}&forestOverlay=1`;

      return (
        <div className="p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-border/60">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Badge
                  variant="outline"
                  className={cn(
                    'text-[10px] font-bold uppercase tracking-wider px-1.5 py-0',
                    selectedSpatial.type === 'IUP'
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                      : 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  )}
                >
                  Overlay {selectedSpatial.type}
                </Badge>
                {selectedSpatial.izin && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 truncate max-w-[160px]">
                    {selectedSpatial.izin}
                  </Badge>
                )}
              </div>
              <h3 className="text-sm font-bold leading-snug text-foreground break-words flex items-start gap-1.5">
                <Building2 className="h-4 w-4 text-amber-400 mt-0.5 flex-shrink-0" />
                <span>
                  {selectedSpatial.badanUsaha && !selectedSpatial.name.startsWith(selectedSpatial.badanUsaha)
                    ? `${selectedSpatial.badanUsaha} ${selectedSpatial.name}`
                    : selectedSpatial.name}
                </span>
              </h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 flex-shrink-0"
              onClick={() => setSelectedSpatial(null)}
              title="Tutup detail & kembali ke ringkasan"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md bg-muted/40 border border-border/50 p-2">
              <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3 text-sky-400" /> Kab / Kota
              </div>
              <div className="font-semibold truncate" title={selectedSpatial.kabupaten || '-'}>
                {selectedSpatial.kabupaten || '-'}
              </div>
            </div>
            <div className="rounded-md bg-muted/40 border border-border/50 p-2">
              <div className="text-[10px] text-muted-foreground">Provinsi</div>
              <div className="font-semibold truncate" title={selectedSpatial.provinsi || '-'}>
                {selectedSpatial.provinsi || '-'}
              </div>
            </div>
            <div className="rounded-md bg-muted/40 border border-border/50 p-2">
              <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Layers className="h-3 w-3 text-amber-400" /> {selectedSpatial.type === 'IUP' ? 'Komoditas' : 'Skema'}
              </div>
              <div className="font-semibold truncate" title={selectedSpatial.komoditas || selectedSpatial.forestSkema || '-'}>
                {selectedSpatial.komoditas || selectedSpatial.forestSkema || '-'}
              </div>
            </div>
            <div className="rounded-md bg-muted/40 border border-border/50 p-2">
              <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Scale className="h-3 w-3 text-emerald-400" /> Luas Area
              </div>
              <div className="font-semibold truncate">
                {selectedSpatial.luas ? `${Number(selectedSpatial.luas).toLocaleString('id-ID')} Ha` : '-'}
              </div>
            </div>
          </div>

          <ForestOverlapAiBox
            type={selectedSpatial.type}
            id={selectedSpatial.id}
            name={selectedSpatial.name}
            alamat={selectedSpatial.alamat}
            koordinat={selectedSpatial.koordinat}
            kabupaten={selectedSpatial.kabupaten}
            provinsi={selectedSpatial.provinsi}
            komoditas={selectedSpatial.komoditas}
          />

          <div className="flex items-center gap-2 pt-2 border-t border-border/60">
            <Button asChild size="sm" variant="default" className="flex-1 h-8 text-xs gap-1.5">
              <Link href={targetUrl}>
                <ExternalLink className="h-3.5 w-3.5" />
                Buka Laman Data {selectedSpatial.type}
              </Link>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={() => setSelectedSpatial(null)}
            >
              Ringkasan
            </Button>
          </div>
        </div>
      );
    }

    if (!selectedItem) {
      return (
        <div className="flex flex-col h-full p-4 space-y-4">
            {canAccessMasterData && (
              <Card className="flex-1 bg-muted/30 hidden md:flex flex-col">
                  <CardHeader>
                    <CardTitle className="text-base">Perbandingan Objek</CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 -mt-4">
                      <ObjectBarChart 
                        miningCount={stats.totalMinings} 
                        plantationCount={stats.totalPlantations} 
                        lainnyaCount={stats.totalOthers}
                      />
                  </CardContent>
              </Card>
            )}
            <Card className="flex-1 bg-muted/30 flex flex-col">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                    <Trees className="h-4 w-4 text-emerald-500" />
                    Irisan IUP &amp; HGU — Kawasan Hutan
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 -mt-3 pb-3">
                    <ForestOverlapRollingWidget
                      onSelectOverlap={handleSelectOverlap}
                    />
                </CardContent>
            </Card>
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

  const mapControlsElement = (
    <div className="absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-1.5 max-w-[calc(100%-14rem)] pointer-events-auto">
      {/* Tombol Fullscreen Maps */}
      <div className="bg-background/85 backdrop-blur-md hover:bg-background transition-all duration-200 rounded-md shadow-md border border-border/60 flex items-center h-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsMapFullscreen(!isMapFullscreen)}
          className="h-8 px-2 text-[11px] gap-1 hover:text-primary font-medium"
          title={isMapFullscreen ? "Keluar Fullscreen (Esc)" : "Fullscreen Peta"}
        >
          {isMapFullscreen ? (
            <>
              <Minimize2 className="w-3.5 h-3.5 text-rose-500" />
              <span className="hidden sm:inline">Keluar</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5 text-primary" />
              <span className="hidden sm:inline">Fullscreen</span>
            </>
          )}
        </Button>
      </div>

      {/* Toggle Overlay IUP */}
      <div className={cn(
        "bg-background/85 backdrop-blur-md hover:bg-background transition-all duration-200 rounded-md shadow-md border px-2 flex items-center gap-1.5 h-8",
        showIupOverlay ? "border-amber-500/70 bg-amber-500/15" : "border-border/60"
      )}>
        <Label htmlFor="dashboard-iup-toggle" className="text-[10px] cursor-pointer text-foreground font-semibold uppercase tracking-wider flex items-center gap-1 whitespace-nowrap">
          <Landmark className="w-3 h-3 text-amber-400" /> IUP
        </Label>
        <Switch checked={showIupOverlay} onCheckedChange={handleToggleIupOverlay} id="dashboard-iup-toggle" className="scale-75 data-[state=checked]:bg-amber-500" />
      </div>

      {/* Toggle Overlay HGU */}
      <div className={cn(
        "bg-background/85 backdrop-blur-md hover:bg-background transition-all duration-200 rounded-md shadow-md border px-2 flex items-center gap-1.5 h-8",
        showHguOverlay ? "border-emerald-500/70 bg-emerald-500/15" : "border-border/60"
      )}>
        <Label htmlFor="dashboard-hgu-toggle" className="text-[10px] cursor-pointer text-foreground font-semibold uppercase tracking-wider flex items-center gap-1 whitespace-nowrap">
          <GanttChartSquare className="w-3 h-3 text-emerald-400" /> HGU
        </Label>
        <Switch checked={showHguOverlay} onCheckedChange={handleToggleHguOverlay} id="dashboard-hgu-toggle" className="scale-75 data-[state=checked]:bg-emerald-500" />
      </div>

      {/* Toggle Arsir Kawasan Hutan */}
      <div className={cn(
        "bg-background/85 backdrop-blur-md hover:bg-background transition-all duration-200 rounded-md shadow-md border px-2 flex items-center gap-1.5 h-8",
        showForestHatch ? "border-green-500/70 bg-green-500/15" : "border-border/60"
      )}>
        <Label htmlFor="dashboard-forest-hatch-toggle" className="text-[10px] cursor-pointer text-foreground font-semibold uppercase tracking-wider flex items-center gap-1 whitespace-nowrap">
          <Trees className="w-3 h-3 text-green-400" /> Arsir Hutan
        </Label>
        <Switch checked={showForestHatch} onCheckedChange={setShowForestHatch} id="dashboard-forest-hatch-toggle" className="scale-75 data-[state=checked]:bg-green-600" />
      </div>

      {/* Toggle Kawasan Lindung (WDPA) */}
      <div className={cn(
        "bg-background/85 backdrop-blur-md hover:bg-background transition-all duration-200 rounded-md shadow-md border px-2 flex items-center gap-1.5 h-8",
        showProtectedArea ? "border-teal-500/60 bg-teal-500/10" : "border-border/60"
      )}>
        <Label htmlFor="protected-area-toggle" className="text-[10px] cursor-pointer text-foreground font-semibold uppercase tracking-wider flex items-center gap-1 whitespace-nowrap">
          <ShieldCheck className="w-3 h-3 text-teal-400" /> Lindung
        </Label>
        <Switch checked={showProtectedArea} onCheckedChange={setShowProtectedArea} id="protected-area-toggle" className="scale-75 data-[state=checked]:bg-teal-600" />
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
          {(selectedItem || selectedSpatial) && (
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse ml-0.5" />
          )}
        </button>
      </div>

      {/* Desktop Grid Layout (Hidden on Mobile) */}
      <div className="hidden lg:grid lg:grid-cols-4 gap-4 flex-1 min-h-0 overflow-hidden lg:max-h-[calc(100vh-13rem)]">
        <Card className="lg:col-span-1 flex flex-col overflow-hidden h-full max-h-[calc(100vh-13rem)]">
          <CardHeader className="pb-2 flex-shrink-0">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <List className="h-4 w-4" />
                Daftar Objek
              </CardTitle>
              <div className="flex items-center gap-1">
                <Select value={listTypeFilter} onValueChange={setListTypeFilter}>
                  <SelectTrigger className="w-[110px] h-7 text-[10px] bg-background">
                    <SelectValue placeholder="Semua Objek" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">Semua Objek</SelectItem>
                    <SelectItem value="Pertambangan" className="text-xs">Pertambangan</SelectItem>
                    <SelectItem value="Perkebunan" className="text-xs">Perkebunan</SelectItem>
                    <SelectItem value="Perkara" className="text-xs">Perkara</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={listSortOrder} onValueChange={setListSortOrder}>
                  <SelectTrigger className="w-[100px] h-7 text-[10px] bg-background">
                    <SelectValue placeholder="Terbaru" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest" className="text-xs">Terbaru</SelectItem>
                    <SelectItem value="oldest" className="text-xs">Terlama</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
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
                            const Icon = item.itemType === 'Pertambangan' ? Landmark : item.itemType === 'Perkebunan' ? GanttChartSquare : item.itemType === 'Lainnya' ? FolderGit2 : ShieldHalf;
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
                                    <Icon className={cn("h-5 w-5 mr-3 flex-shrink-0")} />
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
        <div className={cn(
          "relative overflow-hidden transition-all duration-300",
          isMapFullscreen
            ? "fixed inset-0 z-[100] w-screen h-screen bg-background rounded-none border-0 m-0 p-0"
            : "lg:col-span-2 h-full min-h-[380px] max-h-[calc(100vh-13rem)] rounded-lg border"
        )}>
            {mapControlsElement}
            <MapComponent 
              markers={mapMarkers}
              selectedMarkerId={selectedItem?.id}
              onMarkerClick={handleItemClick}
              showProtectedArea={showProtectedArea}
              showWiup={showIupOverlay}
              selectedFeatureId={selectedSpatial?.type === 'IUP' ? selectedSpatial.id : null}
              onFeatureSelect={handleDashboardIupSelect}
              showHgu={showHguOverlay}
              selectedHguId={selectedSpatial?.type === 'HGU' ? selectedSpatial.id : null}
              onHguSelect={handleDashboardHguSelect}
              showForestHatch={showForestHatch}
              onForestHatchChange={setShowForestHatch}
              center={
                selectedItem?.latitude && selectedItem?.longitude
                  ? { lat: selectedItem.latitude, lng: selectedItem.longitude }
                  : focusCoord || undefined
              }
              zoom={selectedItem ? 14 : focusCoord ? 12 : undefined}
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
          <div className={cn(
            "relative overflow-hidden transition-all duration-300",
            isMapFullscreen
              ? "fixed inset-0 z-[100] w-screen h-screen bg-background rounded-none border-0 m-0 p-0"
              : "h-[55vh] rounded-lg border"
          )}>
            {mapControlsElement}
            <MapComponent 
              markers={mapMarkers}
              selectedMarkerId={selectedItem?.id}
              onMarkerClick={handleItemClick}
              showProtectedArea={showProtectedArea}
              showWiup={showIupOverlay}
              selectedFeatureId={selectedSpatial?.type === 'IUP' ? selectedSpatial.id : null}
              onFeatureSelect={handleDashboardIupSelect}
              showHgu={showHguOverlay}
              selectedHguId={selectedSpatial?.type === 'HGU' ? selectedSpatial.id : null}
              onHguSelect={handleDashboardHguSelect}
              showForestHatch={showForestHatch}
              onForestHatchChange={setShowForestHatch}
              center={
                selectedItem?.latitude && selectedItem?.longitude
                  ? { lat: selectedItem.latitude, lng: selectedItem.longitude }
                  : focusCoord || undefined
              }
              zoom={selectedItem ? 14 : focusCoord ? 12 : undefined}
            />
          </div>
        )}


        {mobileTab === 'activity' && (
          <Card className="flex-1 flex flex-col overflow-hidden h-[55vh]">
            <CardHeader className="pb-2 p-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <List className="h-4 w-4" />
                  Daftar Objek
                </CardTitle>
                <div className="flex items-center gap-1">
                  <Select value={listTypeFilter} onValueChange={setListTypeFilter}>
                    <SelectTrigger className="w-[100px] h-7 text-[10px] bg-background">
                      <SelectValue placeholder="Semua" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">Semua</SelectItem>
                      <SelectItem value="Pertambangan" className="text-xs">Tambang</SelectItem>
                      <SelectItem value="Perkebunan" className="text-xs">Kebun</SelectItem>
                      <SelectItem value="Perkara" className="text-xs">Perkara</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={listSortOrder} onValueChange={setListSortOrder}>
                    <SelectTrigger className="w-[85px] h-7 text-[10px] bg-background">
                      <SelectValue placeholder="Terbaru" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest" className="text-xs">Terbaru</SelectItem>
                      <SelectItem value="oldest" className="text-xs">Terlama</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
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
                              const Icon = item.itemType === 'Pertambangan' ? Landmark : item.itemType === 'Perkebunan' ? GanttChartSquare : item.itemType === 'Lainnya' ? FolderGit2 : ShieldHalf;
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
  
    // Only 'Admin' and 'Pimpinan' are allowed on the dashboard.
    // All other roles are redirected to '/staf' by the layout effect.
    const normalizedRole = (user?.role || '').trim().toLowerCase();
    if (normalizedRole !== 'admin' && normalizedRole !== 'pimpinan') {
      return null;
    }
  
    return <AdminDashboard />;
  }
    

    

    
