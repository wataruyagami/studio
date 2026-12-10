'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Trees, AlertTriangle, Pause, Play, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ForestOverlapItem {
  type: 'IUP' | 'HGU';
  id: string;
  name: string;
  izin: string;
  komoditas: string;
  kabupaten: string;
  provinsi: string;
  forestSkema: string;
  luasTotalHa?: number;
  luasIrisanHa?: number;
  persentaseIrisan?: number;
  center: [number, number];
}

interface ForestOverlapSummary {
  iupCount: number;
  hguCount: number;
  items: ForestOverlapItem[];
}

interface ForestOverlapRollingWidgetProps {
  onFocusCoordinate?: (lat: number, lng: number) => void;
}

export function ForestOverlapRollingWidget({
  onFocusCoordinate,
}: ForestOverlapRollingWidgetProps) {
  const router = useRouter();
  const [summary, setSummary] = useState<ForestOverlapSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const cached = (globalThis as any).__FOREST_OVERLAP_SUMMARY_CACHE__ as
      | ForestOverlapSummary
      | undefined;
    if (cached) {
      setSummary(cached);
      setIsLoading(false);
      return;
    }

    fetch('/data/forest-overlap-summary.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!isMounted || !data) return;
        (globalThis as any).__FOREST_OVERLAP_SUMMARY_CACHE__ = data;
        setSummary(data);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const items = summary?.items || [];

  useEffect(() => {
    if (isPaused || items.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [isPaused, items.length]);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-muted-foreground p-3">
        Memuat info irisan kawasan hutan...
      </div>
    );
  }

  if (!summary || items.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-xs text-muted-foreground p-3 text-center gap-1">
        <Trees className="w-5 h-5 text-emerald-500/70" />
        <span>Tidak ada irisan IUP/HGU dengan kawasan hutan yang terdeteksi.</span>
      </div>
    );
  }

  // Show a rolling window of 4 lines starting from activeIndex
  const visibleCount = Math.min(4, items.length);
  const visibleItems: ForestOverlapItem[] = [];
  for (let i = 0; i < visibleCount; i++) {
    visibleItems.push(items[(activeIndex + i) % items.length]);
  }

  return (
    <div
      className="h-full flex flex-col justify-between gap-2 pt-1"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Summary Badges + Pause/Play */}
      <div className="flex items-center justify-between gap-1.5 flex-shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge
            variant="outline"
            className="text-[10px] px-1.5 py-0 border-amber-500/60 bg-amber-500/15 text-amber-300 font-semibold"
          >
            {summary.iupCount} IUP Irisan Hutan
          </Badge>
          <Badge
            variant="outline"
            className="text-[10px] px-1.5 py-0 border-emerald-500/60 bg-emerald-500/15 text-emerald-300 font-semibold"
          >
            {summary.hguCount} HGU Kawasan Hutan
          </Badge>
        </div>
        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          className="text-muted-foreground hover:text-foreground p-1 rounded hover:bg-muted/60 transition-colors flex-shrink-0"
          title={isPaused ? 'Lanjutkan Rolling Info' : 'Jeda Rolling Info'}
        >
          {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
        </button>
      </div>

      {/* Rolling Lines */}
      <div className="flex-1 flex flex-col gap-1.5 overflow-hidden">
        {visibleItems.map((item, idx) => {
          const isLead = idx === 0;
          return (
            <button
              key={`${item.type}-${item.id}-${idx}`}
              type="button"
              onClick={() => {
                const targetBase = item.type === 'IUP' ? '/data-iup' : '/data-hgu';
                router.push(`${targetBase}?focusId=${encodeURIComponent(item.id)}&forestOverlay=1`);
                if (onFocusCoordinate && item.center?.length === 2) {
                  onFocusCoordinate(item.center[0], item.center[1]);
                }
              }}
              className={cn(
                'w-full text-left rounded-md border px-2 py-1.5 transition-all duration-300 flex items-start gap-2',
                isLead
                  ? 'bg-amber-500/10 border-amber-500/50 shadow-sm'
                  : 'bg-background/50 border-border/50 hover:bg-muted/60 opacity-90'
              )}
              title="Klik untuk fokus ke lokasi irisan di peta"
            >
              <span
                className={cn(
                  'mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider flex-shrink-0',
                  item.type === 'IUP'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                )}
              >
                {item.type}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-foreground truncate">
                    {item.name}
                  </span>
                  <MapPin className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                </div>
                <div className="text-[10px] text-muted-foreground truncate flex items-center gap-1">
                  <AlertTriangle className="w-2.5 h-2.5 text-amber-400 flex-shrink-0" />
                  <span className="truncate">
                    {item.luasIrisanHa != null ? `± ${item.luasIrisanHa.toLocaleString('id-ID')} Ha • ` : ''}
                    {item.forestSkema} • {item.kabupaten !== '-' ? item.kabupaten : item.provinsi}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer Ticker Indicator */}
      <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-0.5 border-t border-border/40 flex-shrink-0">
        <span>
          Menampilkan {activeIndex + 1} / {items.length} data terdeteksi
        </span>
        <span className="text-emerald-400/90">Klik baris untuk fokus peta</span>
      </div>
    </div>
  );
}
