'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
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
import { Search, RotateCcw, Upload, Trash2, Loader2, Layers } from 'lucide-react';
import { DataTable } from '@/components/data-table/data-table';
import { columns, DataIUPItem } from '@/components/data-iup/columns';
import { IUPDetailAndRadarPanel } from '@/components/data-iup/iup-detail-and-radar-panel';
import { MapComponent } from '@/components/map';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import type { SectorObject } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import {
  extractDataIupItems,
  normalizeGeoJsonFeatureCollection,
  type NormalizedFeatureCollection,
} from '@/lib/iup-geojson';
import {
  clearCustomIupGeoJson,
  loadCustomIupGeoJson,
  saveCustomIupGeoJson,
} from '@/lib/iup-idb';

const KUTAI_KARTANEGARA_CENTER = { lat: -0.444, lng: 116.992 };

const IUP_LEGEND_ITEMS = [
  { label: 'OP Batubara', color: '#1e293b' },
  { label: 'OP Mineral / Umum', color: '#2563eb' },
  { label: 'Eksplorasi', color: '#ef4444' },
  { label: 'PKP2B', color: '#7c3aed' },
  { label: 'IUPK', color: '#059669' },
  { label: 'SIPB / Batuan', color: '#06b6d4' },
  { label: 'IPR', color: '#f59e0b' },
];

export default function DataIUPPage() {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | undefined>(undefined);
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);
  const [wiupGeoJson, setWiupGeoJson] = useState<NormalizedFeatureCollection | null>(null);
  const [geoJsonData, setGeoJsonData] = useState<DataIUPItem[]>([]);
  const [isLoadingGeoJson, setIsLoadingGeoJson] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [customFileName, setCustomFileName] = useState<string | null>(null);
  const [wiupFitBoundsKey, setWiupFitBoundsKey] = useState(0);

  // Category Filter States
  const [filterProvinsi, setFilterProvinsi] = useState('ALL');
  const [filterKabupaten, setFilterKabupaten] = useState('ALL');
  const [filterJenisIzin, setFilterJenisIzin] = useState('ALL');
  const [filterKomoditas, setFilterKomoditas] = useState('ALL');

  // Queries for Pertambangan, Perkebunan, and Lainnya data
  const miningsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'minings'));
  }, [firestore]);

  const plantationsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'plantations'));
  }, [firestore]);

  const othersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'others'));
  }, [firestore]);

  const { data: minings } = useCollection<SectorObject>(miningsQuery);
  const { data: plantations } = useCollection<SectorObject>(plantationsQuery);
  const { data: others } = useCollection<SectorObject>(othersQuery);

  const applyGeoJsonCollection = (
    collectionData: NormalizedFeatureCollection,
    options?: { customName?: string | null; fitBounds?: boolean }
  ) => {
    const extractedItems = extractDataIupItems(collectionData);
    setWiupGeoJson(collectionData);
    setGeoJsonData(extractedItems);
    setCustomFileName(options?.customName ?? null);
    if (options?.fitBounds) {
      setWiupFitBoundsKey((prev) => prev + 1);
    }
  };

  // Load initial GeoJSON (from IndexedDB custom import if present, otherwise /api/wiup or local bundled file)
  useEffect(() => {
    let isMounted = true;

    async function fetchInitialGeoJson() {
      setIsLoadingGeoJson(true);
      try {
        // Clear legacy v1 session cache if present
        try {
          sessionStorage.removeItem('WIUP_TABLE_CACHE_V1');
        } catch {
          // Ignore storage error
        }

        // 1. Check browser IndexedDB for user-imported GeoJSON first
        const savedCustom = await loadCustomIupGeoJson();
        if (savedCustom && savedCustom.geojson?.features?.length > 0) {
          if (!isMounted) return;
          applyGeoJsonCollection(savedCustom.geojson, {
            customName: savedCustom.fileName,
          });
          setIsLoadingGeoJson(false);
          return;
        }

        // 2. Fetch from /api/wiup (which serves custom disk or bundled local Kalimantan GeoJSON)
        let rawGeoJson: any = null;
        for (const url of ['/api/wiup?refresh=1', '/data/WIUP_Indonesia.geojson']) {
          try {
            const res = await fetch(url, { cache: 'no-store' });
            if (res.ok) {
              rawGeoJson = await res.json();
              break;
            }
          } catch (err) {
            console.warn(`Gagal mengambil GeoJSON dari ${url}:`, err);
          }
        }

        if (!rawGeoJson) {
          throw new Error('Sumber data GeoJSON IUP tidak ditemukan.');
        }

        if (!isMounted) return;
        const normalized = normalizeGeoJsonFeatureCollection(rawGeoJson);
        applyGeoJsonCollection(normalized, {
          customName: rawGeoJson?.source === 'custom' ? 'Data IUP Kustom' : null,
        });
      } catch (err: any) {
        console.error('Error loading IUP GeoJSON data:', err);
        if (isMounted) {
          toast({
            variant: 'destructive',
            title: 'Gagal Memuat Data GeoJSON IUP',
            description: err?.message || 'Silakan unggah file .geojson secara manual melalui tombol Import GeoJSON.',
          });
        }
      } finally {
        if (isMounted) setIsLoadingGeoJson(false);
      }
    }

    fetchInitialGeoJson();

    return () => {
      isMounted = false;
    };
  }, [toast]);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input so re-selecting the same file works
    e.target.value = '';
    if (!file) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const normalized = normalizeGeoJsonFeatureCollection(parsed);

      // Persist in browser IndexedDB (supports large GeoJSON files >5MB)
      await saveCustomIupGeoJson({
        geojson: normalized,
        fileName: file.name,
        importedAt: new Date().toISOString(),
        featureCount: normalized.features.length,
      });

      // Best-effort sync to server API route (works in local/writable server)
      if (text.length <= 25 * 1024 * 1024) {
        fetch('/api/wiup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ geojson: normalized, fileName: file.name }),
        }).catch((err) => {
          console.warn('Server persistence skipped:', err);
        });
      }

      setFilterProvinsi('ALL');
      setFilterKabupaten('ALL');
      setFilterJenisIzin('ALL');
      setFilterKomoditas('ALL');
      setSearchQuery('');
      setSelectedFeatureId(null);

      applyGeoJsonCollection(normalized, {
        customName: file.name,
        fitBounds: true,
      });

      toast({
        title: 'GeoJSON IUP Berhasil Dimuat',
        description: `${normalized.features.length.toLocaleString('id-ID')} poligon IUP dari "${file.name}" kini tampil pada peta dan tabel.`,
      });
    } catch (err: any) {
      console.error('Error importing GeoJSON file:', err);
      toast({
        variant: 'destructive',
        title: 'Format GeoJSON Tidak Valid',
        description: err?.message || 'Pastikan file berformat .geojson / .json dengan FeatureCollection yang valid.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleResetDefaultGeoJson = async () => {
    setIsImporting(true);
    try {
      await clearCustomIupGeoJson();
      await fetch('/api/wiup', { method: 'DELETE' }).catch(() => null);

      let rawGeoJson: any = null;
      for (const url of ['/api/wiup?refresh=1', '/data/WIUP_Indonesia.geojson']) {
        try {
          const res = await fetch(url, { cache: 'no-store' });
          if (res.ok) {
            rawGeoJson = await res.json();
            break;
          }
        } catch {
          // Try next fallback
        }
      }

      if (rawGeoJson) {
        const normalized = normalizeGeoJsonFeatureCollection(rawGeoJson);
        setFilterProvinsi('ALL');
        setFilterKabupaten('ALL');
        setFilterJenisIzin('ALL');
        setFilterKomoditas('ALL');
        setSearchQuery('');
        setSelectedFeatureId(null);
        applyGeoJsonCollection(normalized, { customName: null, fitBounds: true });
        toast({
          title: 'Data IUP Dikembalikan ke Default',
          description: `Memuat ${normalized.features.length.toLocaleString('id-ID')} data IUP WIUP Indonesia.`,
        });
      }
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Gagal Mereset Data IUP',
        description: err?.message || 'Terjadi kesalahan saat memuat ulang data default.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  // Unique options for filters
  const provinsiOptions = useMemo(() => {
    const set = new Set<string>();
    geoJsonData.forEach((item) => {
      if (item.provinsi && item.provinsi !== '-') set.add(item.provinsi);
    });
    return Array.from(set).sort();
  }, [geoJsonData]);

  const kabupatenOptions = useMemo(() => {
    const set = new Set<string>();
    geoJsonData.forEach((item) => {
      if (filterProvinsi !== 'ALL') {
        if (item.provinsi === filterProvinsi && item.kabupaten && item.kabupaten !== '-') {
          set.add(item.kabupaten);
        }
      } else {
        if (item.kabupaten && item.kabupaten !== '-') set.add(item.kabupaten);
      }
    });
    return Array.from(set).sort();
  }, [geoJsonData, filterProvinsi]);

  const jenisIzinOptions = useMemo(() => {
    const set = new Set<string>();
    geoJsonData.forEach((item) => {
      if (item.jenis_izin && item.jenis_izin !== '-') set.add(item.jenis_izin);
    });
    return Array.from(set).sort();
  }, [geoJsonData]);

  const komoditasOptions = useMemo(() => {
    const set = new Set<string>();
    geoJsonData.forEach((item) => {
      if (item.komoditas && item.komoditas !== '-') set.add(item.komoditas);
    });
    return Array.from(set).sort();
  }, [geoJsonData]);

  const hasActiveFilters =
    filterProvinsi !== 'ALL' ||
    filterKabupaten !== 'ALL' ||
    filterJenisIzin !== 'ALL' ||
    filterKomoditas !== 'ALL' ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setFilterProvinsi('ALL');
    setFilterKabupaten('ALL');
    setFilterJenisIzin('ALL');
    setFilterKomoditas('ALL');
    setSearchQuery('');
  };

  // Combine markers from Pertambangan, Perkebunan, and Lainnya for GIS Map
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

  // Dynamic connected filtering for both Table and Map
  const filteredData = useMemo(() => {
    return geoJsonData.filter((item) => {
      if (filterProvinsi !== 'ALL' && item.provinsi !== filterProvinsi) return false;
      if (filterKabupaten !== 'ALL' && item.kabupaten !== filterKabupaten) return false;
      if (filterJenisIzin !== 'ALL' && item.jenis_izin !== filterJenisIzin) return false;
      if (filterKomoditas !== 'ALL' && item.komoditas !== filterKomoditas) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesSearch = Object.values(item).some((val) =>
          String(val).toLowerCase().includes(q)
        );
        if (!matchesSearch) return false;
      }

      return true;
    });
  }, [geoJsonData, filterProvinsi, filterKabupaten, filterJenisIzin, filterKomoditas, searchQuery]);

  // Pass filtered IDs to map only when search query is active so map polygons sync with search
  const filteredWiupIds = useMemo(() => {
    if (!searchQuery.trim()) return null;
    return new Set(filteredData.map((d) => d.id));
  }, [filteredData, searchQuery]);

  const selectedItem = useMemo(() => {
    if (!selectedFeatureId) return null;
    return geoJsonData.find((d) => d.id === selectedFeatureId) || null;
  }, [geoJsonData, selectedFeatureId]);

  return (
    <div className="h-full flex flex-col gap-3 p-3 sm:p-4 overflow-hidden">
      {/* Hidden GeoJSON File Picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".geojson,.json,application/geo+json,application/json"
        className="hidden"
        onChange={handleImportFile}
      />

      {/* Header Baris Tunggal (Judul, Import GeoJSON, Pencarian & Filter Kategori) */}
      <div className="flex flex-row items-center justify-between gap-3 flex-shrink-0 overflow-x-auto py-0.5 w-full">
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap">
            Direktori Data Izin Usaha Pertambangan
          </h1>

          <Badge variant="secondary" className="text-[11px] font-semibold whitespace-nowrap">
            {filteredData.length.toLocaleString('id-ID')} / {geoJsonData.length.toLocaleString('id-ID')} IUP
          </Badge>

          {/* Import GeoJSON Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
            className="h-8 px-2.5 text-xs gap-1.5 border-primary/40 bg-primary/10 hover:bg-primary/20 text-foreground flex-shrink-0"
            title="Unggah file .geojson untuk ditampilkan di peta dan tabel"
          >
            {isImporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5 text-primary" />
            )}
            <span>Import GeoJSON</span>
          </Button>

          {customFileName && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isImporting}
              onClick={handleResetDefaultGeoJson}
              className="h-8 px-2 text-xs gap-1 text-amber-500 hover:text-amber-400 hover:bg-amber-500/10 flex-shrink-0"
              title={`Aktif: ${customFileName}. Klik untuk kembali ke data default`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="max-w-[120px] truncate">{customFileName}</span>
            </Button>
          )}

          {/* Global Search Bar */}
          <div className="relative w-48 sm:w-64 flex-shrink-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Cari data IUP..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 bg-card text-xs"
            />
          </div>
        </div>

        {/* Global Controls: Category Dropdown Filters */}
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
            <span className="text-xs font-medium text-muted-foreground">Jenis Izin:</span>
            <Select value={filterJenisIzin} onValueChange={setFilterJenisIzin}>
              <SelectTrigger className="h-8 w-28 text-xs bg-card">
                <SelectValue placeholder="Semua Izin" />
              </SelectTrigger>
              <SelectContent side="bottom" className="max-h-60">
                <SelectItem value="ALL">Semua Izin</SelectItem>
                {jenisIzinOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-xs font-medium text-muted-foreground">Komoditas:</span>
            <Select value={filterKomoditas} onValueChange={setFilterKomoditas}>
              <SelectTrigger className="h-8 w-32 text-xs bg-card">
                <SelectValue placeholder="Semua Komoditas" />
              </SelectTrigger>
              <SelectContent side="bottom" className="max-h-60">
                <SelectItem value="ALL">Semua Komoditas</SelectItem>
                {komoditasOptions.map((opt) => (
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
              showRealtime={false}
              showGoogleWildfires={false}
              showProtectedArea={false}
              hideLegend={true}
              showWiup={true}
              wiupGeoJson={wiupGeoJson}
              wiupFitBoundsKey={wiupFitBoundsKey}
              filteredWiupIds={filteredWiupIds}
              selectedFeatureId={selectedFeatureId}
              onFeatureSelect={(id) => setSelectedFeatureId((prev) => (prev === id ? null : id))}
              filterProvinsi={filterProvinsi}
              filterKabupaten={filterKabupaten}
              filterJenisIzin={filterJenisIzin}
              filterKomoditas={filterKomoditas}
              center={KUTAI_KARTANEGARA_CENTER}
              zoom={8}
            />

            {/* Compact IUP Polygon Color Legend */}
            <div className="absolute bottom-3 left-3 z-10 bg-background/85 backdrop-blur-md rounded-lg border border-border/60 shadow-md px-2.5 py-2 max-w-[230px] pointer-events-auto">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                <Layers className="h-3 w-3 text-primary" />
                <span>Legenda Poligon IUP</span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                {IUP_LEGEND_ITEMS.map((item) => (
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

          {/* Kolom Kanan (Rasio 1) - Chart / Detail Perusahaan Terpilih */}
          <div className="lg:col-span-1 h-full min-h-0 overflow-hidden">
            <IUPDetailAndRadarPanel
              selectedItem={selectedItem}
              allItems={geoJsonData}
              onCloseDetail={() => setSelectedFeatureId(null)}
            />
          </div>
        </div>

        {/* Baris Bawah - Rasio 2 (Tabel 13 Kolom Ekstraksi GeoJSON) */}
        <Card className="row-span-2 flex flex-col overflow-hidden">
          <CardContent className="p-1 sm:p-1.5 h-full flex flex-col overflow-hidden">
            <DataTable
              columns={columns}
              data={filteredData}
              isLoading={isLoadingGeoJson}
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
