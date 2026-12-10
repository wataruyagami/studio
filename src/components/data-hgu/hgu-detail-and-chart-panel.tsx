'use client';

import React, { useMemo } from 'react';
import { ResponsiveContainer, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Line } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X, MapPin, Scale, Layers, Award, FileText, Compass, TrendingUp, Navigation, Info } from 'lucide-react';
import type { DataHGUItem } from './columns';
import { ForestOverlapAiBox } from '@/components/shared/forest-overlap-ai-box';

interface HGUDetailAndChartPanelProps {
  selectedItem?: DataHGUItem | null;
  allItems: DataHGUItem[];
  onCloseDetail?: () => void;
}

export function HGUDetailAndChartPanel({
  selectedItem,
  allItems,
  onCloseDetail,
}: HGUDetailAndChartPanelProps) {
  // Compare Kalimantan Timur vs Wilayah Kalimantan Lain across HGU categories
  const lineChartData = useMemo(() => {
    const categories = [
      { key: 'HGU_SAWIT', label: 'HGU Sawit' },
      { key: 'HGU_NON_SAWIT', label: 'HGU Non-Sawit' },
      { key: 'NON_HGU_SAWIT', label: 'Non-HGU Sawit' },
      { key: 'LAINNYA', label: 'Lainnya' },
    ];

    const counts: Record<string, { kaltim: number; lainnya: number }> = {};
    categories.forEach((c) => {
      counts[c.key] = { kaltim: 0, lainnya: 0 };
    });

    allItems.forEach((item) => {
      const kat = (item.kategori || '').toUpperCase();
      const prov = (item.provinsi || '').toUpperCase();
      const isKaltim = prov.includes('TIMUR') || prov.includes('KALTIM');

      let catKey = 'LAINNYA';
      if (kat.includes('NON HGU')) catKey = 'NON_HGU_SAWIT';
      else if (kat.includes('HGU') && kat.includes('NON KELAPA SAWIT')) catKey = 'HGU_NON_SAWIT';
      else if (kat.includes('HGU') && kat.includes('KELAPA SAWIT')) catKey = 'HGU_SAWIT';

      if (isKaltim) counts[catKey].kaltim += 1;
      else counts[catKey].lainnya += 1;
    });

    return categories.map((c) => ({
      subject: c.label,
      'Kalimantan Timur': counts[c.key].kaltim,
      'Kalimantan Lainnya': counts[c.key].lainnya,
    }));
  }, [allItems]);

  const kukarStats = useMemo(() => {
    const targetItems = allItems.filter((item) => {
      const kab = (item.kabupaten || '').toUpperCase();
      return kab.includes('KUTAI KARTANEGARA') || kab.includes('KUKAR');
    });
    const source = targetItems.length > 0 ? targetItems : allItems;

    const skemaCounts: Record<string, number> = {};
    const katCounts: Record<string, number> = {};

    source.forEach((item) => {
      const s = (item.skema && item.skema !== '-' ? item.skema : 'Lainnya').trim();
      const k = (item.kategori && item.kategori !== '-' ? item.kategori : 'Lainnya').trim();
      skemaCounts[s] = (skemaCounts[s] || 0) + 1;
      katCounts[k] = (katCounts[k] || 0) + 1;
    });

    let topSkema = { name: '-', count: 0 };
    Object.entries(skemaCounts).forEach(([name, count]) => {
      if (count > topSkema.count) topSkema = { name, count };
    });

    let topKategori = { name: '-', count: 0 };
    Object.entries(katCounts).forEach(([name, count]) => {
      if (count > topKategori.count) topKategori = { name, count };
    });

    return {
      scopeLabel: targetItems.length > 0 ? 'Kutai Kartanegara' : 'Kalimantan',
      topSkema,
      topKategori,
    };
  }, [allItems]);

  if (selectedItem) {
    return (
      <Card className="h-full flex flex-col overflow-hidden border shadow-sm bg-card">
        <CardHeader className="p-3 pb-2 border-b bg-muted/30 flex flex-row items-start justify-between gap-2 flex-shrink-0">
          <div>
            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
              <Badge variant="default" className="text-[10px] uppercase font-bold bg-emerald-600 hover:bg-emerald-700">
                {selectedItem.skema || 'HGU'}
              </Badge>
              <Badge variant="outline" className="text-[10px] font-bold border-amber-500 text-amber-600 dark:text-amber-400">
                ID: {selectedItem.objectid || selectedItem.id}
              </Badge>
            </div>
            <CardTitle className="text-sm font-bold leading-snug line-clamp-2 text-foreground">
              {selectedItem.kategori && selectedItem.kategori !== '-'
                ? selectedItem.kategori
                : 'Area Hak Guna Usaha / Sawit'}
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

        <CardContent className="p-3 flex-1 overflow-y-auto space-y-2.5 text-xs">
          <div className="grid grid-cols-2 gap-2">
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
                <Scale className="h-3 w-3 text-orange-500" /> Luas Area
              </span>
              <p className="font-medium text-foreground text-[11px]">
                {selectedItem.luas && selectedItem.luas !== '-' ? `${selectedItem.luas} Ha` : '-'}
              </p>
            </div>

            <div className="p-2 rounded-lg bg-muted/40 border space-y-0.5">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
                <FileText className="h-3 w-3 text-blue-500" /> Dasar Hukum
              </span>
              <p className="font-medium text-foreground text-[11px] break-words">{selectedItem.dasar_hukum || '-'}</p>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-muted/40 border space-y-0.5">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
              <Navigation className="h-3 w-3 text-cyan-500" /> Koordinat Pusat (Lat, Lng)
            </span>
            <p className="font-mono font-medium text-foreground text-[11px]">{selectedItem.koordinat || '-'}</p>
          </div>

          <div className="p-2.5 rounded-lg bg-muted/40 border space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
              <Layers className="h-3 w-3 text-amber-500" /> Tipologi
            </span>
            <p className="font-medium text-foreground text-[11px] leading-relaxed break-words">
              {selectedItem.tipologi || '-'}
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-muted/40 border space-y-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase flex items-center gap-1">
              <Info className="h-3 w-3 text-sky-500" /> Keterangan
            </span>
            <p className="font-medium text-foreground text-[11px] leading-relaxed break-words">
              {selectedItem.keterangan || '-'}
            </p>
          </div>

          <ForestOverlapAiBox
            type="HGU"
            id={selectedItem.id}
            name={selectedItem.skema || 'HGU Perkebunan'}
            alamat={selectedItem.keterangan}
            koordinat={selectedItem.koordinat}
            kabupaten={selectedItem.kabupaten}
            provinsi={selectedItem.provinsi}
            komoditas={selectedItem.kategori}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col overflow-hidden border shadow-sm bg-card">
      <CardHeader className="p-3 pb-1 border-b bg-muted/30 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-500">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-xs sm:text-sm font-bold">
              Perbandingan Tutupan HGU & Sawit
            </CardTitle>
            <CardDescription className="text-[10px] line-clamp-1">
              Kalimantan Timur vs Provinsi Kalimantan Lainnya
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <div className="p-2 border-b bg-muted/20 grid grid-cols-2 gap-2 flex-shrink-0">
        <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 flex flex-col justify-between">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <Award className="h-3 w-3" /> Skema ({kukarStats.scopeLabel})
          </div>
          <div className="mt-1">
            <p className="text-xs font-bold text-foreground truncate" title={kukarStats.topSkema.name}>
              {kukarStats.topSkema.name}
            </p>
            <p className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400">
              {kukarStats.topSkema.count.toLocaleString('id-ID')} <span className="text-[10px] font-normal text-muted-foreground">Area</span>
            </p>
          </div>
        </div>

        <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex flex-col justify-between">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            <Layers className="h-3 w-3" /> Kategori Terbanyak
          </div>
          <div className="mt-1">
            <p className="text-xs font-bold text-foreground truncate" title={kukarStats.topKategori.name}>
              {kukarStats.topKategori.name}
            </p>
            <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
              {kukarStats.topKategori.count.toLocaleString('id-ID')} <span className="text-[10px] font-normal text-muted-foreground">Area</span>
            </p>
          </div>
        </div>
      </div>

      <CardContent className="p-2 flex-1 flex flex-col justify-center items-center overflow-hidden min-h-0">
        <div className="w-full h-full min-h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineChartData} margin={{ top: 15, right: 20, bottom: 5, left: -10 }}>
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
              <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }} iconType="circle" />
              <Line
                type="monotone"
                name="Kalimantan Timur"
                dataKey="Kalimantan Timur"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#10b981' }}
                activeDot={{ r: 5.5 }}
              />
              <Line
                type="monotone"
                name="Kalimantan Lainnya"
                dataKey="Kalimantan Lainnya"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#f59e0b' }}
                activeDot={{ r: 5.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
