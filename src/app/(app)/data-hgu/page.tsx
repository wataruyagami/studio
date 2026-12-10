'use client';

import React, { useState, useMemo, useEffect, useDeferredValue } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, RotateCcw, Layers } from 'lucide-react';
import { DataTable } from '@/components/data-table/data-table';
import { columns, DataHGUItem } from '@/components/data-hgu/columns';
import { HGUDetailAndChartPanel } from '@/components/data-hgu/hgu-detail-and-chart-panel';
import { MapComponent } from '@/components/map';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, limit } from 'firebase/firestore';
import type { SectorObject } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

const KUTAI_KARTANEGARA_CENTER = { lat: -0.444, lng: 116.992 };

const HGU_LEGEND_ITEMS = [
  { label: 'HGU Kelapa Sawit', color: '#10b981' },
  { label: 'HGU Non-Sawit', color: '#0ea5e9' },
  { label: 'Sawit Non-HGU', color: '#f59e0b' },
  { label: 'Lainnya', color: '#8b5cf6' },
];

export default function DataHGUPage() {
  const { firestore } = useFirebase();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | undefined>(undefined);
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);
  const [initialForestOverlay, setInitialForestOverlay] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const focusId = params.get('focusId');
    const forestOverlay = params.get('forestOverlay');
    if (focusId) setSelectedFeatureId(focusId);
    if (forestOverlay === '1') setInitialForestOverlay(true);
  }, []);
  const [hguItems, setHguItems] = useState<DataHGUItem[]>([]);
  const [isLoadingHgu, setIsLoadingHgu] = useState(true);

  const [filterProvinsi, setFilterProvinsi] = useState('ALL');
  const [filterKabupaten, setFilterKabupaten] = useState('ALL');
  const [filterSkema, setFilterSkema] = useState('ALL');
  const [filterKategori, setFilterKategori] = useState('ALL');

  const miningsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'minings'), limit(100));
  }, [firestore]);

  const plantationsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'plantations'), limit(100));
  }, [firestore]);

  const othersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'others'), limit(100));
  }, [firestore]);

  const { data: minings } = useCollection<SectorObject>(miningsQuery);
  const { data: plantations } = useCollection<SectorObject>(plantationsQuery);
  const { data: others } = useCollection<SectorObject>(othersQuery);

  useEffect(() => {
    let isMounted = true;

    async function fetchHguIndex() {
      const memCached = (globalThis as any).__HGU_INDEX_CACHE__ as DataHGUItem[] | undefined;
      if (memCached?.length) {
        setHguItems(memCached);
        setIsLoadingHgu(false);
        return;
      }

      setIsLoadingHgu(true);
      try {
        const res = await fetch('/api/hgu?mode=index');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!isMounted) return;
        const items = Array.isArray(data?.items) ? data.items : [];
        (globalThis as any).__HGU_INDEX_CACHE__ = items;
        setHguItems(items);
      } catch (err: any) {
        console.error('Error loading HGU index:', err);
        if (isMounted) {
          toast({
            variant: 'destructive',
            title: 'Gagal Memuat Data HGU',
            description: err?.message || 'Terjadi kesalahan saat memuat dataset HGU Kalimantan.',
          });
        }
      } finally {
        if (isMounted) setIsLoadingHgu(false);
      }
    }

    fetchHguIndex();
    return () => {
      isMounted = false;
    };
  }, [toast]);

  const provinsiOptions = useMemo(() => {
    const set = new Set<string>();
    hguItems.forEach((item) => {
      if (item.provinsi && item.provinsi !== '-') set.add(item.provinsi);
    });
    return Array.from(set).sort();
  }, [hguItems]);

  const kabupatenOptions = useMemo(() => {
    const set = new Set<string>();
    hguItems.forEach((item) => {
      if (filterProvinsi !== 'ALL') {
        if (item.provinsi === filterProvinsi && item.kabupaten && item.kabupaten !== '-') {
          set.add(item.kabupaten);
        }
      } else if (item.kabupaten && item.kabupaten !== '-') {
        set.add(item.kabupaten);
      }
    });
    return Array.from(set).sort();
  }, [hguItems, filterProvinsi]);

  const skemaOptions = useMemo(() => {
    const set = new Set<string>();
    hguItems.forEach((item) => {
      if (item.skema && item.skema !== '-') set.add(item.skema);
    });
    return Array.from(set).sort();
  }, [hguItems]);

  const kategoriOptions = useMemo(() => {
    const set = new Set<string>();
    hguItems.forEach((item) => {
      if (item.kategori && item.kategori !== '-') set.add(item.kategori);
    });
    return Array.from(set).sort();
  }, [hguItems]);

  const hasActiveFilters =
    filterProvinsi !== 'ALL' ||
    filterKabupaten !== 'ALL' ||
    filterSkema !== 'ALL' ||
    filterKategori !== 'ALL' ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setFilterProvinsi('ALL');
    setFilterKabupaten('ALL');
    setFilterSkema('ALL');
    setFilterKategori('ALL');
    setSearchQuery('');
  };

  const mapMarkers = useMemo(() => {
    return (minings || [])
      .concat(plantations || [])
      .concat(others || [])
      .map((d) => ({
        lat: d.latitude ?? null,
        lng: d.longitude ?? null,
        id: d.id,
        name: d.name,
        subType: d.subType,
        location: d.location,
      }));
  }, [minings, plantations, others]);

  const filteredData = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    return hguItems.filter((item) => {
      if (filterProvinsi !== 'ALL' && item.provinsi !== filterProvinsi) return false;
      if (filterKabupaten !== 'ALL' && item.kabupaten !== filterKabupaten) return false;
      if (filterSkema !== 'ALL' && item.skema !== filterSkema) return false;
      if (filterKategori !== 'ALL' && item.kategori !== filterKategori) return false;

      if (q) {
        const hit =
          (item.provinsi || '').toLowerCase().includes(q) ||
          (item.kabupaten || '').toLowerCase().includes(q) ||
          (item.skema || '').toLowerCase().includes(q) ||
          (item.kategori || '').toLowerCase().includes(q) ||
          (item.tipologi || '').toLowerCase().includes(q) ||
          (item.keterangan || '').toLowerCase().includes(q) ||
          (item.dasar_hukum || '').toLowerCase().includes(q) ||
          String(item.objectid || '').toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });
  }, [hguItems, filterProvinsi, filterKabupaten, filterSkema, filterKategori, deferredSearchQuery]);

  const hguFilters = useMemo(
    () => ({
      provinsi: filterProvinsi,
      kabupaten: filterKabupaten,
      skema: filterSkema,
      kategori: filterKategori,
      search: deferredSearchQuery,
    }),
    [filterProvinsi, filterKabupaten, filterSkema, filterKategori, deferredSearchQuery]
  );

  const selectedItem = useMemo(() => {
    if (!selectedFeatureId) return null;
    return hguItems.find((d) => String(d.id) === String(selectedFeatureId)) || null;
  }, [hguItems, selectedFeatureId]);

  return (
    <div className="h-full flex flex-col gap-3 p-3 sm:p-4 overflow-hidden">
      {/* Header Baris Tunggal */}
      <div className="flex flex-row items-center justify-between gap-3 flex-shrink-0 overflow-x-auto py-0.5 w-full">
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap">
            Direktori Data Hak Guna Usaha
          </h1>

          <Badge variant="secondary" className="text-[11px] font-semibold whitespace-nowrap">
            {filteredData.length.toLocaleString('id-ID')} / {hguItems.length.toLocaleString('id-ID')} HGU
          </Badge>

          <div className="relative w-48 sm:w-64 flex-shrink-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Cari data HGU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 bg-card text-xs"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-nowrap flex-shrink-0">
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-xs font-medium text-muted-foreground">Provinsi:</span>
            <Select
              value={filterProvinsi}
              onValueChange={(val) => {
                setFilterProvinsi(val);
                setFilterKabupaten('ALL');
              }}
            >
              <SelectTrigger className="h-8 w-32 text-xs bg-card">
                <SelectValue placeholder="Semua Provinsi" />
              </SelectTrigger>
              <SelectContent side="bottom" className="max-h-60">
                <SelectItem value="ALL">Semua Provinsi</SelectItem>
                {provinsiOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-xs font-medium text-muted-foreground">Kabupaten:</span>
            <Select value={filterKabupaten} onValueChange={setFilterKabupaten}>
              <SelectTrigger className="h-8 w-32 text-xs bg-card">
                <SelectValue placeholder="Semua Kabupaten" />
              </SelectTrigger>
              <SelectContent side="bottom" className="max-h-60">
                <SelectItem value="ALL">Semua Kabupaten</SelectItem>
                {kabupatenOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-xs font-medium text-muted-foreground">Skema:</span>
            <Select value={filterSkema} onValueChange={setFilterSkema}>
              <SelectTrigger className="h-8 w-32 text-xs bg-card">
                <SelectValue placeholder="Semua Skema" />
              </SelectTrigger>
              <SelectContent side="bottom" className="max-h-60">
                <SelectItem value="ALL">Semua Skema</SelectItem>
                {skemaOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-xs font-medium text-muted-foreground">Kategori:</span>
            <Select value={filterKategori} onValueChange={setFilterKategori}>
              <SelectTrigger className="h-8 w-36 text-xs bg-card">
                <SelectValue placeholder="Semua Kategori" />
              </SelectTrigger>
              <SelectContent side="bottom" className="max-h-60">
                <SelectItem value="ALL">Semua Kategori</SelectItem>
                {kategoriOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="h-8 px-2 text-xs gap-1 border-dashed flex-shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Container 2 Baris (Rasio 3 : 2) */}
      <div className="flex-1 grid grid-cols-1 grid-rows-5 gap-3 overflow-hidden min-h-0">
        {/* Baris Atas - Rasio 3 (Dibagi 2 Kolom Rasio 2 : 1) */}
        <div className="row-span-3 grid grid-cols-1 lg:grid-cols-3 gap-3 min-h-0">
          {/* Kolom Kiri (Rasio 2) - Peta GIS Terintegrasi */}
          <div className="lg:col-span-2 rounded-lg border overflow-hidden relative h-full min-h-[250px]">
            <MapComponent
              markers={mapMarkers}
              selectedMarkerId={selectedMarkerId}
              onMarkerClick={(id) => setSelectedMarkerId((prev) => (prev === id ? undefined : id))}
              showProtectedArea={false}
              hideLegend={true}
              showWiup={false}
              showHgu={true}
              hguFilters={hguFilters}
              selectedHguId={selectedFeatureId}
              onHguSelect={(id) => setSelectedFeatureId((prev) => (prev === id ? null : id))}
              initialForestHatch={initialForestOverlay}
              center={selectedFeatureId ? undefined : KUTAI_KARTANEGARA_CENTER}
              zoom={selectedFeatureId ? undefined : 8}
            />

            {/* Compact HGU Polygon Color Legend */}
            <div className="absolute bottom-3 left-3 z-[400] bg-background/85 backdrop-blur-md rounded-lg border border-border/60 shadow-md px-2.5 py-2 max-w-[240px] pointer-events-auto">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                <Layers className="h-3 w-3 text-emerald-500" />
                <span>Legenda Poligon HGU</span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                {HGU_LEGEND_ITEMS.map((item) => (
                  <div key={item.label} className="flex items-center gap-1.5 text-[10px] text-foreground">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-sm border border-white/60 flex-shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Kolom Kanan (Rasio 1) - Chart / Detail HGU Terpilih */}
          <div className="lg:col-span-1 h-full min-h-0 overflow-hidden">
            <HGUDetailAndChartPanel
              selectedItem={selectedItem}
              allItems={hguItems}
              onCloseDetail={() => setSelectedFeatureId(null)}
            />
          </div>
        </div>

        {/* Baris Bawah - Rasio 2 (Tabel Data HGU) */}
        <Card className="row-span-2 flex flex-col overflow-hidden">
          <CardContent className="p-1 sm:p-1.5 h-full flex flex-col overflow-hidden">
            <DataTable
              columns={columns}
              data={filteredData}
              isLoading={isLoadingHgu}
              pageSize={5}
              showRowsPerPage={false}
              selectedRowId={selectedFeatureId || undefined}
              onRowClick={(row) =>
                setSelectedFeatureId((prev) => (prev === row.original.id ? null : row.original.id))
              }
              toolbarProps={{
                showExport: false,
              }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
