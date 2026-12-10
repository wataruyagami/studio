'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sparkles,
  Trees,
  Newspaper,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  Building2,
  MapPin,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ForestOverlapAiBoxProps {
  type: 'IUP' | 'HGU';
  id: string;
  name: string;
  alamat?: string;
  koordinat?: string;
  kabupaten?: string;
  provinsi?: string;
  komoditas?: string;
}

interface AiResponse {
  companyName: string;
  resolvedAddress: string;
  overlap: {
    luasTotalHa: number;
    luasIrisanHa: number;
    persentaseIrisan: number;
    forestSkema: string;
  } | null;
  aiSummary: string;
  legalNote: string;
  aiMode: 'gemini-grounded' | 'live-news-verified';
  news: Array<{
    title: string;
    snippet: string;
    source?: string;
    publishedAt?: string;
    url?: string;
  }>;
  sources: Array<{ title: string; url: string }>;
}

export function ForestOverlapAiBox({
  type,
  id,
  name,
  alamat,
  koordinat,
  kabupaten,
  provinsi,
  komoditas,
}: ForestOverlapAiBoxProps) {
  const [data, setData] = useState<AiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAnalysis = useCallback(
    async (refresh = false) => {
      setIsLoading(true);
      try {
        const qs = new URLSearchParams({
          type,
          id,
          name,
          alamat: alamat || '',
          koordinat: koordinat || '',
          kabupaten: kabupaten || '',
          provinsi: provinsi || '',
          komoditas: komoditas || '',
          ...(refresh ? { refresh: '1' } : {}),
        });
        const res = await fetch(`/api/forest-overlap-ai?${qs.toString()}`);
        if (res.ok) {
          const json = (await res.json()) as AiResponse;
          setData(json);
        }
      } catch {
        // Ignore fetch failure
      } finally {
        setIsLoading(false);
      }
    },
    [type, id, name, alamat, koordinat, kabupaten, provinsi, komoditas]
  );

  useEffect(() => {
    fetchAnalysis(false);
  }, [fetchAnalysis]);

  return (
    <div className="space-y-2.5 pt-2 border-t border-border/60">
      {/* Spesifikasi Perusahaan, Alamat, & Luas Irisan Kawasan Hutan */}
      {data?.overlap && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wide">
              <Trees className="h-3.5 w-3.5" />
              Detail Irisan / Tindihan Kawasan Hutan
            </span>
            <Badge
              variant="outline"
              className="text-[10px] border-amber-500/60 bg-amber-500/15 text-amber-300 font-bold"
            >
              {data.overlap.persentaseIrisan}% Irisan
            </Badge>
          </div>

          <div className="space-y-1.5 text-xs bg-background/50 rounded-md p-2 border border-border/50">
            <div className="flex items-start gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-muted-foreground">Nama Perusahaan / Konsesi</div>
                <div className="font-semibold text-foreground break-words">{data.companyName}</div>
              </div>
            </div>
            <div className="flex items-start gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-sky-400 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-muted-foreground">Alamat Lokasi Terverifikasi</div>
                <div className="font-medium text-foreground text-[11px] leading-snug break-words">
                  {data.resolvedAddress}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-background/50 rounded-md p-2 border border-emerald-500/30">
              <div className="text-[10px] text-muted-foreground">Luas Wilayah Irisan</div>
              <div className="font-bold text-emerald-300">
                ± {data.overlap.luasIrisanHa.toLocaleString('id-ID')} Ha
              </div>
            </div>
            <div className="bg-background/50 rounded-md p-2 border border-border/50">
              <div className="text-[10px] text-muted-foreground">Luas Total Konsesi</div>
              <div className="font-semibold text-foreground">
                {data.overlap.luasTotalHa.toLocaleString('id-ID')} Ha
              </div>
            </div>
          </div>

          <div className="text-[10px] text-muted-foreground flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 text-amber-400 flex-shrink-0" />
            <span className="truncate">Skema Kawasan Hutan: {data.overlap.forestSkema}</span>
          </div>
        </div>
      )}

      {/* AI & Recent News Terverifikasi Internet */}
      <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="h-3.5 w-3.5 text-sky-400 flex-shrink-0" />
            <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wide truncate">
              Recent News &amp; Fakta AI
            </span>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {data && (
              <Badge
                variant="outline"
                className="text-[9px] px-1.5 py-0 border-sky-500/40 text-sky-300"
              >
                {data.aiMode === 'gemini-grounded' ? 'Gemini AI' : 'Fakta Internet'}
              </Badge>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => fetchAnalysis(true)}
              disabled={isLoading}
              title="Muat ulang berita & analisis AI"
            >
              <RefreshCw className={cn('h-3 w-3', isLoading && 'animate-spin')} />
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-[11px] text-muted-foreground py-2">
            Menelusuri alamat, fakta kawasan, &amp; berita terkini dari internet...
          </div>
        ) : data ? (
          <div className="space-y-2 text-xs">
            {!data.overlap && data.resolvedAddress && data.resolvedAddress !== '-' && (
              <div className="text-[10px] text-muted-foreground flex items-start gap-1">
                <MapPin className="h-3 w-3 text-sky-400 mt-0.5 flex-shrink-0" />
                <span className="leading-snug">{data.resolvedAddress}</span>
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-foreground/90">{data.aiSummary}</p>

            {data.legalNote && (
              <p className="text-[10px] leading-relaxed text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded px-2 py-1">
                {data.legalNote}
              </p>
            )}

            {data.news && data.news.length > 0 ? (
              <div className="space-y-1.5 pt-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Newspaper className="h-3 w-3" />
                  Recent News Terverifikasi ({data.news.length})
                </div>
                {data.news.map((item, idx) => (
                  <a
                    key={idx}
                    href={item.url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded border border-border/50 bg-background/60 hover:bg-muted/70 p-2 space-y-0.5 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="text-[11px] font-semibold text-foreground leading-snug">
                        {item.title}
                      </span>
                      {item.url && (
                        <ExternalLink className="h-3 w-3 text-sky-400 flex-shrink-0 mt-0.5" />
                      )}
                    </div>
                    {item.snippet && (
                      <p className="text-[10px] text-muted-foreground leading-snug">
                        {item.snippet}
                      </p>
                    )}
                    {(item.source || item.publishedAt) && (
                      <div className="text-[9px] text-sky-400/90">
                        {[item.source, item.publishedAt].filter(Boolean).join(' • ')}
                      </div>
                    )}
                  </a>
                ))}
              </div>
            ) : (
              <div className="text-[10px] text-muted-foreground italic">
                Belum ditemukan berita media terkini yang spesifik untuk kata kunci ini.
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
