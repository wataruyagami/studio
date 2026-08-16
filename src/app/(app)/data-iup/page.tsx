'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FileSpreadsheet, PanelRight, Search, RotateCcw, Filter } from 'lucide-react';
import { DataTable } from '@/components/data-table/data-table';
import { columns, DataIUPItem } from '@/components/data-iup/columns';
import { IUPDetailAndRadarPanel } from '@/components/data-iup/iup-detail-and-radar-panel';
import { MapComponent } from '@/components/map';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';
import type { SectorObject } from '@/lib/types';

const KUTAI_KARTANEGARA_CENTER = { lat: -0.444, lng: 116.992 };
const DEFAULT_WIUP_URL =
  'https://firebasestorage.googleapis.com/v0/b/studio-7050084680-2c4aa.firebasestorage.app/o/WIUP_Indonesia.geojson?alt=media';

export default function DataIUPPage() {
  const { firestore, firebaseApp } = useFirebase();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | undefined>(undefined);
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);
  const [geoJsonData, setGeoJsonData] = useState<DataIUPItem[]>([]);
  const [isLoadingGeoJson, setIsLoadingGeoJson] = useState(true);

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

  // Fetch and extract features from WIUP_Indonesia.geojson for the table with SessionStorage & Cookie caching
  useEffect(() => {
    let isMounted = true;

    // Check sessionStorage cache first for instant zero-latency loading
    try {
      const cachedData = sessionStorage.getItem('WIUP_TABLE_CACHE_V1');
      if (cachedData) {
        const parsed = JSON.parse(cachedData);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setGeoJsonData(parsed);
          setIsLoadingGeoJson(false);
        }
      }
    } catch (e) {
      console.warn('Could not read WIUP_TABLE_CACHE_V1 from sessionStorage:', e);
    }

    async function fetchGeoJsonData() {
      try {
        let res = await fetch('/api/wiup', {
          headers: {
            'Cache-Control': 'max-age=86400',
          },
        });
        if (!res.ok) {
          let downloadUrl = DEFAULT_WIUP_URL;
          if (firebaseApp) {
            try {
              const storage = getStorage(firebaseApp);
              const storageRef = ref(storage, 'WIUP_Indonesia.geojson');
              downloadUrl = await getDownloadURL(storageRef);
            } catch (storageErr) {
              console.warn('Fallback to default HTTP URL for GeoJSON table data:', storageErr);
            }
          }
          res = await fetch(downloadUrl);
        }
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const geojson = await res.json();

        if (!isMounted) return;

        const TARGET_PROVINCES = [
          'KALIMANTAN TIMUR',
          'KALIMANTAN SELATAN',
          'KALIMANTAN TENGAH',
          'KALTIM',
          'KALSEL',
          'KALTENG',
        ];

        const rawFeatures = geojson?.features || [];
        const features = rawFeatures.filter((f: any) => {
          const p = f.properties || {};
          const prov = String(p.nama_prov || p.provinsi || p.PROVINSI || p.PROV || '').toUpperCase().trim();
          if (!prov || prov === '-') return true;
          return TARGET_PROVINCES.some((t) => prov.includes(t) || t.includes(prov));
        });

        const formatDate = (dateStr: any) => {
          if (!dateStr || dateStr === '-') return '-';
          const s = String(dateStr).trim();
          return s.split(' ')[0].replace(/\//g, '-');
        };

        const computeFeatureCenter = (f: any): string => {
          const p = f.properties || {};
          if (p.koordinat || p.KOORDINAT) return String(p.koordinat || p.KOORDINAT);
          let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
          function processCoords(coords: any) {
            if (!coords || !Array.isArray(coords)) return;
            if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
              if (coords[0] < minLng) minLng = coords[0];
              if (coords[0] > maxLng) maxLng = coords[0];
              if (coords[1] < minLat) minLat = coords[1];
              if (coords[1] > maxLat) maxLat = coords[1];
            } else {
              for (const item of coords) processCoords(item);
            }
          }
          if (f.geometry?.coordinates) processCoords(f.geometry.coordinates);
          if (minLng !== Infinity && minLat !== Infinity) {
            const centerLat = ((minLat + maxLat) / 2).toFixed(5);
            const centerLng = ((minLng + maxLng) / 2).toFixed(5);
            return `${centerLat}, ${centerLng}`;
          }
          return '-';
        };

        // Single-pass batch processing in memory (zero DOM reflow overhead)
        const extractedItems: DataIUPItem[] = features.map((f: any, idx: number) => {
          const p = f.properties || {};
          return {
            id: String(f.id || p.objectid || p.OBJECTID || p.id || idx + 1),
            pejabat: p.pejabat || p.PEJABAT || p.PEMBERI_IZIN || '-',
            provinsi: p.nama_prov || p.provinsi || p.PROVINSI || p.PROV || '-',
            kabupaten: p.nama_kab || p.kabupaten || p.KABUPATEN || p.KAB || '-',
            jenis_izin: p.jenis_izin || p.JENIS_IZIN || p.IZIN || '-',
            badan_usaha: p.badan_usah || p.badan_usaha || p.BADAN_USAHA || p.NAMA_PERUSAHAAN || '-',
            nama_usaha: p.nama_usaha || p.NAMA_USAHA || p.PERUSAHAAN || '-',
            sk_iup: p.sk_iup || p.SK_IUP || p.NO_SK || p.NOMOR_SK || '-',
            tanggal_berlaku: formatDate(p.tgl_berlak || p.tanggal_b || p.tanggal_berlaku || p.TANGGAL_BERLAKU),
            tanggal_berakhir: formatDate(p.tgl_akhir || p.tanggal_e || p.tanggal_berakhir || p.TANGGAL_BERAKHIR),
            kegiatan: p.kegiatan || p.KEGIATAN || '-',
            luas: p.luas_sk != null ? String(p.luas_sk) : p.luas || p.LUAS || '-',
            komoditas: p.komoditas || p.KOMODITAS || '-',
            lokasi: p.lokasi || p.LOKASI || p.LOKASI_IZIN || '-',
            alamat: p.alamat || p.ALAMAT || p.alamat_p || p.ALAMAT_PERUSAHAAN || p.lokasi || p.LOKASI || '-',
            koordinat: computeFeatureCenter(f),
          };
        });

        setGeoJsonData(extractedItems);

        // Store in sessionStorage and set cookie metadata for instant subsequent renders
        try {
          sessionStorage.setItem('WIUP_TABLE_CACHE_V1', JSON.stringify(extractedItems));
          document.cookie = 'wiup_frontend_cached=1; path=/; max-age=86400; SameSite=Lax';
        } catch (storageErr) {
          console.warn('Could not write WIUP_TABLE_CACHE_V1 to sessionStorage:', storageErr);
        }
      } catch (err) {
        console.error('Error fetching GeoJSON table data:', err);
      } finally {
        if (isMounted) setIsLoadingGeoJson(false);
      }
    }

    fetchGeoJsonData();

    return () => {
      isMounted = false;
    };
  }, [firebaseApp]);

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

  const selectedItem = useMemo(() => {
    if (!selectedFeatureId) return null;
    return geoJsonData.find((d) => d.id === selectedFeatureId) || null;
  }, [geoJsonData, selectedFeatureId]);

  return (
    <div className="h-full flex flex-col gap-3 p-3 sm:p-4 overflow-hidden">
      {/* Header Baris Tunggal (Judul, Pencarian & Filter Kategori) */}
      <div className="flex flex-row items-center justify-between gap-3 flex-shrink-0 overflow-x-auto py-0.5 w-full">
        <div className="flex items-center gap-3 flex-shrink-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap">
            Direktori Data Izin Usaha Pertambangan
          </h1>

          {/* Global Search Bar (Disebelah Judul & Lebih Lebar) */}
          <div className="relative w-56 sm:w-72 flex-shrink-0">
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
          {/* Label + Filter Provinsi */}
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-xs font-medium text-muted-foreground">Provinsi:</span>
            <Select
              value={filterProvinsi}
              onValueChange={(val) => {
                setFilterProvinsi(val);
                setFilterKabupaten('ALL'); // Reset kabupaten when provinsi changes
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

          {/* Label + Filter Kabupaten */}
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

          {/* Label + Filter Jenis Izin */}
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

          {/* Label + Filter Komoditas */}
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

          {/* Reset Filters */}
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
              showProtectedArea={false}
              hideLegend={true}
              showWiup={true}
              selectedFeatureId={selectedFeatureId}
              onFeatureSelect={(id) => setSelectedFeatureId((prev) => (prev === id ? null : id))}
              filterProvinsi={filterProvinsi}
              filterKabupaten={filterKabupaten}
              filterJenisIzin={filterJenisIzin}
              filterKomoditas={filterKomoditas}
              center={KUTAI_KARTANEGARA_CENTER}
              zoom={8}
            />
          </div>

          {/* Kolom Kanan (Rasio 1) - Chart Radar / Detail Perusahaan Terpilih */}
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
