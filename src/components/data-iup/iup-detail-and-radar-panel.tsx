'use client';

import React, { useMemo } from 'react';
import { ResponsiveContainer, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Line } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Building2, X, MapPin, Calendar, Scale, Layers, Award, FileText, Compass, TrendingUp, Navigation, Home } from 'lucide-react';
import type { DataIUPItem } from './columns';
import { ForestOverlapAiBox } from '@/components/shared/forest-overlap-ai-box';

interface IUPDetailAndRadarPanelProps {
  selectedItem?: DataIUPItem | null;
  allItems: DataIUPItem[];
  onCloseDetail?: () => void;
}

export function IUPDetailAndRadarPanel({
  selectedItem,
  allItems,
  onCloseDetail,
}: IUPDetailAndRadarPanelProps) {
  // Compute Line Chart data comparing Kutai Kartanegara vs Wilayah Bersinggungan
  const lineChartData = useMemo(() => {
    const categories = [
      { key: 'BATUBARA', label: 'Batubara' },
      { key: 'PASIR', label: 'Pasir' },
      { key: 'NIKEL', label: 'Nikel' },
      { key: 'ANDESIT', label: 'Andesit' },
      { key: 'GAMPING', label: 'Gamping' },
      { key: 'TANAH', label: 'Tanah' },
      { key: 'EMAS', label: 'Emas/Besi' },
      { key: 'LAINNYA', label: 'Lainnya' },
    ];

    const counts: Record<string, { kukar: number; bersinggungan: number }> = {};
    categories.forEach((cat) => {
      counts[cat.key] = { kukar: 0, bersinggungan: 0 };
    });

    allItems.forEach((item) => {
      const komUpper = (item.komoditas || '').toUpperCase();
      const kabUpper = (item.kabupaten || '').toUpperCase();
      const isKukar = kabUpper.includes('KUTAI KARTANEGARA') || kabUpper.includes('KUKAR');

      let catKey = 'LAINNYA';
      if (komUpper.includes('BATUBARA')) catKey = 'BATUBARA';
      else if (komUpper.includes('PASIR') || komUpper.includes('SIRTU')) catKey = 'PASIR';
      else if (komUpper.includes('NIKEL')) catKey = 'NIKEL';
      else if (komUpper.includes('ANDESIT') || komUpper.includes('GRANIT') || komUpper.includes('DIORIT')) catKey = 'ANDESIT';
      else if (komUpper.includes('GAMPING') || komUpper.includes('KAPUR')) catKey = 'GAMPING';
      else if (komUpper.includes('TANAH URUG')) catKey = 'TANAH';
      else if (komUpper.includes('EMAS') || komUpper.includes('BESI')) catKey = 'EMAS';

      if (isKukar) {
        counts[catKey].kukar += 1;
      } else {
        counts[catKey].bersinggungan += 1;
      }
    });

    return categories.map((cat) => ({
      subject: cat.label,
      'Kutai Kartanegara': counts[cat.key].kukar,
      'Wilayah Bersinggungan': counts[cat.key].bersinggungan,
    }));
  }, [allItems]);

  // Calculate top Jenis Izin and top Komoditas in Kutai Kartanegara
  const kukarStats = useMemo(() => {
    const kukarItems = allItems.filter((item) => {
      const kab = (item.kabupaten || '').toUpperCase();
      return kab.includes('KUTAI KARTANEGARA') || kab.includes('KUKAR');
    });

    const izinCounts: Record<string, number> = {};
    const komoditasCounts: Record<string, number> = {};

    kukarItems.forEach((item) => {
      const izin = (item.jenis_izin && item.jenis_izin !== '-' ? item.jenis_izin : 'Lainnya').trim();
      const kom = (item.komoditas && item.komoditas !== '-' ? item.komoditas : 'Lainnya').trim();

      izinCounts[izin] = (izinCounts[izin] || 0) + 1;
      komoditasCounts[kom] = (komoditasCounts[kom] || 0) + 1;
    });

    let topIzin = { name: '-', count: 0 };
    Object.entries(izinCounts).forEach(([name, count]) => {
      if (count > topIzin.count) {
        topIzin = { name, count };
      }
    });

    let topKomoditas = { name: '-', count: 0 };
    Object.entries(komoditasCounts).forEach(([name, count]) => {
      if (count > topKomoditas.count) {
        topKomoditas = { name, count };
      }
    });

    return {
      totalKukar: kukarItems.length,
      topIzin,
      topKomoditas,
    };
  }, [allItems]);

  // Mode 1: Detail Perusahaan saat ada item yang diklik
  if (selectedItem) {
    const fullTitle = `${selectedItem.badan_usaha && selectedItem.badan_usaha !== '-' ? selectedItem.badan_usaha : ''} ${
      selectedItem.nama_usaha && selectedItem.nama_usaha !== '-' ? selectedItem.nama_usaha : 'Izin Usaha Pertambangan'
    }`.trim();

    return (
      <Card className="h-full flex flex-col overflow-hidden border shadow-sm bg-card">
        {/* Header Panel Detail */}
        <CardHeader className="p-3 pb-2 border-b bg-muted/30 flex flex-row items-start justify-between gap-2 flex-shrink-0">
          <div>
            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
              <Badge variant="default" className="text-[10px] uppercase font-bold bg-blue-600 hover:bg-blue-700">
                {selectedItem.jenis_izin || 'IUP'}
              </Badge>
              <Badge variant="outline" className="text-[10px] uppercase font-bold border-amber-500 text-amber-600 dark:text-amber-400">
                {selectedItem.komoditas || 'Komoditas'}
              </Badge>
              {selectedItem.kegiatan && selectedItem.kegiatan !== '-' && (
                <Badge variant="secondary" className="text-[10px] uppercase font-bold bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                  {selectedItem.kegiatan}
                </Badge>
              )}
            </div>
            <CardTitle className="text-sm font-bold leading-snug line-clamp-2 text-foreground">
              {fullTitle}
            </CardTitle>
          </div>
          {onCloseDetail && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onCloseDetail}
              className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground flex-shrink-0"
              title="Tutup Detail"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </CardHeader>

        {/* Content Body Scrollable Detail */}
        <CardContent className="p-3 flex-1 overflow-y-auto space-y-2.5 text-xs">
          {/* Grid Informasi Detail */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded-lg bg-muted/40 border space-y-0.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
                <FileText className="h-3 w-3 text-blue-500" /> No. SK IUP
              </span>
              <p className="font-medium text-foreground break-all text-[11px]">{selectedItem.sk_iup || '-'}</p>
            </div>

            <div className="p-2 rounded-lg bg-muted/40 border space-y-0.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
                <Award className="h-3 w-3 text-amber-500" /> Pejabat / Pemberi Izin
              </span>
              <p className="font-medium text-foreground text-[11px] truncate">{selectedItem.pejabat || '-'}</p>
            </div>

            <div className="p-2 rounded-lg bg-muted/40 border space-y-0.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
                <MapPin className="h-3 w-3 text-emerald-500" /> Provinsi
              </span>
              <p className="font-medium text-foreground text-[11px] truncate">{selectedItem.provinsi || '-'}</p>
            </div>

            <div className="p-2 rounded-lg bg-muted/40 border space-y-0.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
                <Compass className="h-3 w-3 text-purple-500" /> Kabupaten
              </span>
              <p className="font-medium text-foreground text-[11px] truncate">{selectedItem.kabupaten || '-'}</p>
            </div>

            <div className="p-2 rounded-lg bg-muted/40 border space-y-0.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
                <Calendar className="h-3 w-3 text-sky-500" /> Masa Berlaku
              </span>
              <p className="font-medium text-foreground text-[11px]">
                {selectedItem.tanggal_berlaku || '-'} s/d {selectedItem.tanggal_berakhir || '-'}
              </p>
            </div>

            <div className="p-2 rounded-lg bg-muted/40 border space-y-0.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
                <Scale className="h-3 w-3 text-orange-500" /> Luas Area
              </span>
              <p className="font-medium text-foreground text-[11px]">
                {selectedItem.luas && selectedItem.luas !== '-' ? `${selectedItem.luas} Ha` : '-'}
              </p>
            </div>
          </div>

          {/* Ruang Koordinat Spasial */}
          <div className="p-2 rounded-lg bg-muted/40 border space-y-0.5">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
              <Navigation className="h-3 w-3 text-cyan-500" /> Ruang Koordinat (Lat, Lng)
            </span>
            <p className="font-mono font-medium text-foreground text-[11px]">{selectedItem.koordinat || '-'}</p>
          </div>

          {/* Alamat Lengkap & Lokasi */}
          <div className="p-2.5 rounded-lg bg-muted/40 border space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
              <Home className="h-3 w-3 text-red-500" /> Alamat Lengkap / Lokasi
            </span>
            <p className="font-medium text-foreground text-[11px] leading-relaxed break-words">
              {selectedItem.alamat || selectedItem.lokasi || '-'}
            </p>
          </div>

          <ForestOverlapAiBox
            type="IUP"
            id={selectedItem.id}
            name={selectedItem.nama_usaha || 'IUP Pertambangan'}
            alamat={selectedItem.alamat || selectedItem.lokasi}
            koordinat={selectedItem.koordinat}
            kabupaten={selectedItem.kabupaten}
            provinsi={selectedItem.provinsi}
            komoditas={selectedItem.komoditas}
          />
        </CardContent>
      </Card>
    );
  }

  // Mode 2: Line Chart Perbandingan Komoditas saat TIDAK ada data yang diklik
  return (
    <Card className="h-full flex flex-col overflow-hidden border shadow-sm bg-card">
      <CardHeader className="p-3 pb-1 border-b bg-muted/30 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-amber-500/10 text-amber-500">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-xs sm:text-sm font-bold">
              Perbandingan Komoditas Pertambangan
            </CardTitle>
            <CardDescription className="text-[10px] line-clamp-1">
              Kutai Kartanegara vs Wilayah Bersinggungan
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      {/* Top Izin & Top Komoditas Stat Cards for Kutai Kartanegara */}
      <div className="p-2 border-b bg-muted/20 grid grid-cols-2 gap-2 flex-shrink-0">
        <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 flex flex-col justify-between">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <Award className="h-3 w-3" /> Jenis Izin Terbanyak
          </div>
          <div className="mt-1">
            <p className="text-xs font-bold text-foreground truncate" title={kukarStats.topIzin.name}>
              {kukarStats.topIzin.name}
            </p>
            <p className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400">
              {kukarStats.topIzin.count} <span className="text-[10px] font-normal text-muted-foreground">Izin</span>
            </p>
          </div>
        </div>

        <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex flex-col justify-between">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            <Layers className="h-3 w-3" /> Komoditas Terbanyak
          </div>
          <div className="mt-1">
            <p className="text-xs font-bold text-foreground truncate" title={kukarStats.topKomoditas.name}>
              {kukarStats.topKomoditas.name}
            </p>
            <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
              {kukarStats.topKomoditas.count} <span className="text-[10px] font-normal text-muted-foreground">Izin</span>
            </p>
          </div>
        </div>
      </div>

      <CardContent className="p-2 flex-1 flex flex-col justify-center items-center overflow-hidden min-h-0">
        <div className="w-full h-full min-h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineChartData} margin={{ top: 15, right: 20, bottom: 5, left: -15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.15} />
              <XAxis
                dataKey="subject"
                tick={{ fontSize: 9, fill: 'currentColor', fillOpacity: 0.8 }}
                interval={0}
              />
              <YAxis tick={{ fontSize: 9, fill: 'currentColor', fillOpacity: 0.8 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(15, 23, 42, 0.95)',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: '#ffffff',
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }}
                iconType="circle"
              />
              <Line
                type="monotone"
                name="Kutai Kartanegara"
                dataKey="Kutai Kartanegara"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#f59e0b' }}
                activeDot={{ r: 5.5 }}
              />
              <Line
                type="monotone"
                name="Wilayah Bersinggungan"
                dataKey="Wilayah Bersinggungan"
                stroke="#3b82f6"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#3b82f6' }}
                activeDot={{ r: 5.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
