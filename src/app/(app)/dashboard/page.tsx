
'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Landmark, GanttChartSquare, FolderGit2, CheckCircle, List, FileText, ShieldHalf, AlertTriangle, Flame, Trees, ShieldCheck, RefreshCw, Loader2, Maximize2, Minimize2 } from "lucide-react";
import { MapComponent } from "@/components/map";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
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
import { HotspotKukarWidget } from "@/components/dashboard/hotspot-kukar-widget";


import { cachedFetch } from '@/lib/data-cache';
import { useCookieState } from '@/lib/cookie-utils';
import { cleanupOldHotspotsDirectly, autoCleanHotspotsBeyond48Hours, purgeOutOfRegionHotspots } from '@/lib/firestore-hotspot-cleaner';

function AdminDashboard() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [hotspotTimeRange, setHotspotTimeRange] = useCookieState<number>('app_hotspot_time_range', 24);
  const [rawHotspotArea, setHotspotArea] = useCookieState<string>('app_hotspot_area', 'kukar');
  const hotspotArea = useMemo(() => (rawHotspotArea === 'kaltim' ? 'kaltim' : 'kukar'), [rawHotspotArea]);
  const [showProtectedArea, setShowProtectedArea] = useCookieState<boolean>('app_show_protected_area', true);
  const [showGoogleWildfires, setShowGoogleWildfires] = useCookieState<boolean>('app_show_google_wildfires', true);
  const [activeConfidenceFilter, setActiveConfidenceFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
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

  const { toast } = useToast();
  const [hotspots, setHotspots] = useState<any[]>([]);
  const [isLoadingHotspots, setIsLoadingHotspots] = useState(true);
  const [isSyncingHotspots, setIsSyncingHotspots] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  // Fetch hotspots directly from API and auto-refresh every 60 minutes
  const fetchLiveHotspots = useCallback(async (force = false) => {
    if (force) setIsSyncingHotspots(true);
    else setIsLoadingHotspots(true);

    try {
      const url = force
        ? `/api/hotspots?force=true&area=${encodeURIComponent(hotspotArea)}`
        : `/api/hotspots?days=2&area=${encodeURIComponent(hotspotArea)}`;

      const res = await fetch(url, { method: force ? 'POST' : 'GET', cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.hotspots)) {
          setHotspots(data.hotspots);
          if (data.lastSync) setLastSyncTime(data.lastSync);
          if (force) {
            toast({
              title: 'Sinkronisasi Satelit Selesai',
              description: `Berhasil memproses ${data.count || data.hotspots.length} titik panas tervalidasi. (${data.deletedCount || 0} data lama dibersihkan)`,
            });
          }
        }
      }
    } catch (err: any) {
      console.error("Failed to fetch/sync live hotspots:", err);
      if (force) {
        toast({
          variant: 'destructive',
          title: 'Gagal Sinkronisasi Satelit',
          description: err.message || 'Terjadi kesalahan saat memproses data NASA FIRMS.',
        });
      }
    } finally {
      setIsLoadingHotspots(false);
      setIsSyncingHotspots(false);
    }
  }, [hotspotArea, toast]);

  useEffect(() => {
    fetchLiveHotspots(false);
    // Auto-refresh hotspot data every 60 minutes
    const intervalId = setInterval(() => fetchLiveHotspots(false), 60 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, [fetchLiveHotspots]);

  // Auto-clean Firestore database: Purge documents older than 2x24 hours (48h) & before 27 Aug 2026
  useEffect(() => {
    if (!firestore) return;

    const runAutoClean = async () => {
      try {
        // 1. Purge legacy data before 27 Aug 2026
        await cleanupOldHotspotsDirectly(firestore, '2026-08-27');
        // 2. Purge out-of-region hotspots (outside Kutai Kartanegara & surrounding Kaltim)
        const purgeRegionRes = await purgeOutOfRegionHotspots(firestore);
        if (purgeRegionRes.deletedCount > 0) {
          console.log(`[Geographic Purge] Menghapus ${purgeRegionRes.deletedCount} titik api luar wilayah dari Firestore.`);
        }
        // 3. Auto-clean rolling 2x24 hours (48 hours)
        const autoCleanRes = await autoCleanHotspotsBeyond48Hours(firestore, 48);
        if (autoCleanRes.deletedCount > 0) {
          console.log(`[Auto-Clean 2x24h] Menghapus ${autoCleanRes.deletedCount} dokumen kadaluarsa (> 48 jam) dari Firestore.`);
          toast({
            title: 'Auto-Cleaning Database 2x24 Jam',
            description: `${autoCleanRes.deletedCount} data hotspot yang telah melewati 2x24 jam telah dibersihkan otomatis dari database.`,
          });
        }
      } catch (err) {
        console.warn('[Database Auto-Clean] Warning:', err);
      }
    };

    runAutoClean();
    // Run auto-clean periodically every 30 minutes
    const cleanInterval = setInterval(runAutoClean, 30 * 60 * 1000);
    return () => clearInterval(cleanInterval);
  }, [firestore, toast]);
  
  // Filter hotspots based on the selected time range, minimum date (>= 27 August 2026), and geographic region (Kukar & sekitarnya)
  const filteredHotspotsByTime = useMemo(() => {
    if (!hotspots || hotspots.length === 0) return [];

    // Filter strictly to exclude any historical data before 27 August 2026 and outside target region
    const minCutoffMs = new Date('2026-08-27T00:00:00.000Z').getTime();
    const validDateHotspots = hotspots.filter(h => {
      // Exclude hotspots from other provinces
      const prov = (h.provinsi || '').toLowerCase();
      if (prov && prov !== '-' && !prov.includes('kalimantan timur') && !prov.includes('kaltim')) {
        return false;
      }

      // Coordinate bounds for Kutai Kartanegara & immediate Kaltim border vicinity
      const lat = h.latitude ?? (h as any).centroid?.latitude;
      const lng = h.longitude ?? (h as any).centroid?.longitude;
      if (lat != null && lng != null) {
        if (lat < -1.40 || lat > 1.25 || lng < 115.30 || lng > 117.85) {
          return false;
        }
      }

      if (h.acq_date) {
        const d = new Date(`${h.acq_date}T00:00:00.000Z`).getTime();
        if (!isNaN(d) && d < minCutoffMs) return false;
      }
      if (h.createdAt) {
        const d = new Date(h.createdAt).getTime();
        if (!isNaN(d) && d < minCutoffMs) return false;
      }
      return true;
    });

    if (!hotspotTimeRange || hotspotTimeRange === 0) return validDateHotspots;
    
    // Parse timestamps for all hotspots
    const hotspotsWithTime = validDateHotspots.map(h => {
      let timeMs: number | null = null;
      if (h.createdAt) {
        const t = new Date(h.createdAt).getTime();
        if (!isNaN(t)) timeMs = t;
      }
      if (!timeMs && h.acq_date) {
        const paddedTime = String(h.acq_time || '0000').padStart(4, '0');
        const timeStr = `${paddedTime.slice(0, 2)}:${paddedTime.slice(2, 4)}:00Z`;
        const t = new Date(`${h.acq_date}T${timeStr}`).getTime();
        if (!isNaN(t)) timeMs = t;
      }
      return { ...h, timeMs };
    });

    const validTimes = hotspotsWithTime.map(h => h.timeMs).filter((t): t is number => t !== null);
    const now = Date.now();
    const reasonableValidTimes = validTimes.filter(t => t <= now + 12 * 60 * 60 * 1000); // Allow max 12 hours into the future (due to timezone offsets/bad data)
    const maxTime = reasonableValidTimes.length > 0 ? Math.max(...reasonableValidTimes) : now;
    const cutoffTime = maxTime - hotspotTimeRange * 60 * 60 * 1000;

    return hotspotsWithTime
      .filter(h => h.timeMs ? h.timeMs >= cutoffTime : true)
      .map(({ timeMs, ...h }) => h);
  }, [hotspots, hotspotTimeRange]);

  const kukarHotspotStats = useMemo(() => {
    const kukarHotspots = (filteredHotspotsByTime || []).filter(h => {
      const lat = h.latitude ?? (h as any).centroid?.latitude;
      const lng = h.longitude ?? (h as any).centroid?.longitude;
      const isCoordinateInKukar = lat != null && lng != null && lat >= -1.25 && lat <= 1.05 && lng >= 115.50 && lng <= 117.70;
      const isCoordinateInVicinity = lat != null && lng != null && lat >= -1.40 && lat <= 1.25 && lng >= 115.30 && lng <= 117.85;

      const kab = (h.kabupaten || '').toLowerCase();
      const prov = (h.provinsi || '').toLowerCase();
      const isOtherProvince = prov && prov !== '-' && !prov.includes('kalimantan timur') && !prov.includes('kaltim');

      return (
        !isOtherProvince &&
        (kab.includes('kutai kartanegara') ||
          kab.includes('kukar') ||
          isCoordinateInKukar ||
          (isCoordinateInVicinity && !kab.includes('luar')))
      );
    });

    let high = 0, medium = 0, low = 0;
    kukarHotspots.forEach(h => {
      const score = h.system_confidence_score || h.confidenceScore || 0;
      if (score >= 90) high++;
      else if (score >= 50) medium++;
      else low++;
    });

    return { highCount: high, mediumCount: medium, lowCount: low };
  }, [filteredHotspotsByTime]);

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
    const filteredHotspots = filteredHotspotsByTime || [];

    return (minings || [])
      .concat(plantations || [])
      .concat(others || [])
      .concat(filteredHotspots)
      .map(d => ({
        lat: d.latitude ?? null,
        lng: d.longitude ?? null,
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
        isHotspot: (d as any).isHotspot ?? ((d as any).category === 'Hotspot' || (d as any).isWfs || Boolean((d as any).confidence)),
        isWfs: (d as any).isWfs ?? false,
        system_confidence_score: (d as any).system_confidence_score,
        detected_by_satellites: (d as any).detected_by_satellites,
        validation_status: (d as any).validation_status,
        first_detected: (d as any).first_detected,
        last_detected: (d as any).last_detected,
      }));
  }, [minings, plantations, others, filteredHotspotsByTime]);

  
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
            date: item.itemType === 'Hotspot NASA' ? (item as any).date : (item.createdAt || (item as any).date),
            status_perkara: (item as CriminalCase).status_perkara,
            score: (item as any).system_confidence_score,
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
                      <ObjectBarChart 
                        miningCount={stats.totalMinings} 
                        plantationCount={stats.totalPlantations} 
                        lainnyaCount={stats.totalOthers}
                      />
                  </CardContent>
              </Card>
            )}
            <Card className="flex-1 bg-muted/30 hidden md:flex flex-col">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Hotspot Kutai Kartanegara</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 -mt-4 pb-2">
                    <HotspotKukarWidget
                      highCount={kukarHotspotStats.highCount}
                      mediumCount={kukarHotspotStats.mediumCount}
                      lowCount={kukarHotspotStats.lowCount}
                      activeFilter={activeConfidenceFilter}
                      onFilterChange={setActiveConfidenceFilter}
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
      case 'Hotspot NASA':
        return (
          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-rose-100 dark:bg-rose-900/30 rounded-xl text-rose-600 dark:text-rose-400">
                <Flame className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-foreground">{selectedItem.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">{selectedItem.location}</p>
              </div>
            </div>
            
            <div className="bg-muted/50 rounded-xl p-4 border space-y-3 mt-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-medium text-muted-foreground mb-1">Confidence Score</div>
                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                    {selectedItem.system_confidence_score} 
                    <Badge variant="outline" className={cn(
                      "text-[10px] ml-1",
                      (selectedItem.system_confidence_score >= 90 || selectedItem.confidence === 'High') ? "border-rose-500 text-rose-600 bg-rose-50 dark:bg-rose-950/30" : 
                      (selectedItem.system_confidence_score >= 50 || selectedItem.confidence === 'Medium') ? "border-amber-500 text-amber-600 bg-amber-50 dark:bg-amber-950/30" : 
                      "border-yellow-500 text-yellow-600 bg-yellow-50 dark:bg-yellow-950/30"
                    )}>
                      {selectedItem.confidence || (selectedItem.system_confidence_score >= 90 ? 'High' : selectedItem.system_confidence_score >= 50 ? 'Medium' : 'Low')}
                    </Badge>
                  </div>
                </div>
                <div>
                  <div className="font-medium text-muted-foreground mb-1">Total FRP</div>
                  <div className="font-semibold text-foreground">{selectedItem.total_frp || selectedItem.frp || '-'} MW</div>
                </div>
              </div>
              <div className="pt-2 mt-2 border-t border-border/50">
                <div className="font-medium text-muted-foreground mb-1 text-xs">Informasi Tambahan</div>
                <p className="text-xs text-muted-foreground italic">
                  Klik titik ini pada Peta Digital untuk melihat informasi lebih detail, termasuk alamat administratif, instrumen satelit, serta rentang waktu deteksi.
                </p>
              </div>
            </div>
          </div>
        );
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
      {/* Tombol Fullscreen Maps */}
      <div className="bg-background/65 backdrop-blur-md hover:bg-background/85 transition-all duration-300 rounded-md shadow-md border border-border/50 flex items-center h-9">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsMapFullscreen(!isMapFullscreen)}
          className="h-9 px-2.5 text-xs gap-1.5 hover:text-primary font-medium"
          title={isMapFullscreen ? "Keluar Fullscreen (Esc)" : "Fullscreen Peta"}
        >
          {isMapFullscreen ? (
            <>
              <Minimize2 className="w-3.5 h-3.5 text-rose-500" />
              <span className="hidden xs:inline">Keluar</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5 text-primary" />
              <span className="hidden xs:inline">Fullscreen</span>
            </>
          )}
        </Button>
      </div>
      {/* Tombol Sinkronisasi Satelit Manual & Pembersihan Database */}
      <div className="bg-background/65 backdrop-blur-md hover:bg-background/85 transition-all duration-300 rounded-md shadow-md border border-border/50 flex items-center h-9">
        <Button
          variant="ghost"
          size="sm"
          disabled={isSyncingHotspots}
          onClick={() => {
            fetchLiveHotspots(true);
            if (firestore) {
              cleanupOldHotspotsDirectly(firestore, '2026-08-27').catch(() => {});
            }
          }}
          className="h-9 px-2.5 text-xs gap-1.5 hover:text-amber-500 font-medium"
          title={
            lastSyncTime
              ? `Terakhir disinkronkan: ${formatDistanceToNow(new Date(lastSyncTime), { addSuffix: true, locale: id })}`
              : "Sinkronkan data satelit NASA FIRMS dan bersihkan data lama di database Firestore"
          }
        >
          <RefreshCw className={cn("w-3.5 h-3.5 text-amber-500", isSyncingHotspots && "animate-spin")} />
          <span className="hidden xs:inline">{isSyncingHotspots ? "Menyinkronkan..." : "Sync Satelit"}</span>
          {lastSyncTime && !isSyncingHotspots && (
            <span className="hidden lg:inline text-[10px] text-muted-foreground ml-1">
              ({formatDistanceToNow(new Date(lastSyncTime), { addSuffix: true, locale: id })})
            </span>
          )}
        </Button>
      </div>
      <div className="bg-background/65 backdrop-blur-md hover:bg-background/85 transition-all duration-300 rounded-md shadow-md border border-border/50 px-2 flex items-center gap-2 h-9">
        <Label htmlFor="protected-area-toggle" className="text-[11px] cursor-pointer text-muted-foreground font-semibold uppercase tracking-wider flex items-center gap-1">
          <Trees className="w-3.5 h-3.5 text-emerald-500" /> Kawasan Lindung
        </Label>
        <Switch checked={showProtectedArea} onCheckedChange={setShowProtectedArea} id="protected-area-toggle" className="scale-75 data-[state=checked]:bg-emerald-600" />
      </div>
      <div className="bg-background/65 backdrop-blur-md hover:bg-background/85 transition-all duration-300 rounded-md shadow-md border border-border/50 px-2 flex items-center gap-2 h-9">
        <Label htmlFor="google-wildfires-toggle" className="text-[11px] cursor-pointer text-muted-foreground font-semibold uppercase tracking-wider flex items-center gap-1">
          <Flame className="w-3.5 h-3.5 text-orange-500" /> Google Wildfires
        </Label>
        <Switch checked={showGoogleWildfires} onCheckedChange={setShowGoogleWildfires} id="google-wildfires-toggle" className="scale-75 data-[state=checked]:bg-orange-600" />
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
      <div className="bg-background/65 backdrop-blur-md hover:bg-background/85 transition-all duration-300 rounded-md shadow-md border border-border/50">
        <Select value={activeConfidenceFilter} onValueChange={(v: any) => setActiveConfidenceFilter(v)}>
          <SelectTrigger className="w-[140px] h-9 text-xs bg-transparent border-0">
            <SelectValue placeholder="Confidence Hotspot" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Confidence</SelectItem>
            <SelectItem value="high">High Confidence</SelectItem>
            <SelectItem value="medium">Medium Confidence</SelectItem>
            <SelectItem value="low">Low Confidence</SelectItem>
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
            <MapControls />
            <MapComponent 
              markers={mapMarkers}
              selectedMarkerId={selectedItem?.id}
              onMarkerClick={handleItemClick}
              showProtectedArea={showProtectedArea}
              showGoogleWildfires={showGoogleWildfires}
              showRealtime={true}
              center={selectedItem?.latitude && selectedItem?.longitude ? { lat: selectedItem.latitude, lng: selectedItem.longitude } : undefined}
              zoom={selectedItem ? 14 : undefined}
              activeConfidenceFilter={activeConfidenceFilter}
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
            <MapControls />
            <MapComponent 
              markers={mapMarkers}
              selectedMarkerId={selectedItem?.id}
              onMarkerClick={handleItemClick}
              showProtectedArea={showProtectedArea}
              showGoogleWildfires={showGoogleWildfires}
              showRealtime={true}
              center={selectedItem?.latitude && selectedItem?.longitude ? { lat: selectedItem.latitude, lng: selectedItem.longitude } : undefined}
              zoom={selectedItem ? 14 : undefined}
              activeConfidenceFilter={activeConfidenceFilter}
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
  
    // Only 'Admin' and 'Pimpinan' are allowed on the dashboard.
    // All other roles are redirected to '/staf' by the layout effect.
    const normalizedRole = (user?.role || '').trim().toLowerCase();
    if (normalizedRole !== 'admin' && normalizedRole !== 'pimpinan') {
      return null;
    }
  
    return <AdminDashboard />;
  }
    

    

    
