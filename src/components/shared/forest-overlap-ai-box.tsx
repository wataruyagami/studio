'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sparkles, Trees, Newspaper, ExternalLink, RefreshCw, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ForestOverlapAiBoxProps {
  type: 'IUP' | 'HGU';
  id: string;
  name: string;
  kabupaten?: string;
  provinsi?: string;
  komoditas?: string;
}

interface AiResponse {
  overlap: {
    luasTotalHa: number;
    luasIrisanHa: number;
    persentaseIrisan: number;
    forestSkema: string;
  } | null;
  aiSummary: string;
  legalNote: string;
  news: Array<{
    title: string;
    snippet: string;
    source?: string;
    url?: string;
  }>;
  sources: Array<{ title: string; url: string }>;
}

export function ForestOverlapAiBox({
  type,
  id,
  name,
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
    [type, id, name, kabupaten, provinsi, komoditas]
  );

  useEffect(() => {
    fetchAnalysis(false);
  }, [fetchAnalysis]);

  return (
    <div className="space-y-2.5 pt-2 border-t border-border/60">
      {/* Overlap Area Metrics */}
      {data?.overlap && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wide">
              <Trees className="h-3.5 w-3.5" />
              Irisan / Tindihan Kawasan Hutan
            </span>
            <Badge
              variant="outline"
              className="text-[10px] border-amber-500/60 bg-amber-500/15 text-amber-300 font-bold"
            >
              {data.overlap.persentaseIrisan}% Area
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs pt-0.5">
            <div>
              <div className="text-[10px] text-muted-foreground">Luas Irisan / Tindihan</div>
              <div className="font-bold text-emerald-300">
                ± {data.overlap.luasIrisanHa.toLocaleString('id-ID')} Ha
              </div>
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">Luas Total Konsesi</div>
              <div className="font-semibold text-foreground">
                {data.overlap.luasTotalHa.toLocaleString('id-ID')} Ha
              </div>
            </div>
          </div>
          <div className="text-[10px] text-muted-foreground flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 text-amber-400 flex-shrink-0" />
            <span className="truncate">Skema Hutan: {data.overlap.forestSkema}</span>
          </div>
        </div>
      )}

      {/* Gemini AI Summary & Recent News */}
      <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-sky-400 flex items-center gap-1.5 uppercase tracking-wide">
            <Sparkles className="h-3.5 w-3.5" />
            Analisis &amp; Recent News (Gemini AI)
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => fetchAnalysis(true)}
            disabled={isLoading}
            title="Muat ulang berita & analisis Gemini AI"
          >
            <RefreshCw className={cn('h-3 w-3', isLoading && 'animate-spin')} />
          </Button>
        </div>

        {isLoading ? (
          <div className="text-[11px] text-muted-foreground py-2">
            Menelusuri informasi kawasan &amp; berita terkini via Gemini AI...
          </div>
        ) : data ? (
          <div className="space-y-2 text-xs">
            <p className="text-[11px] leading-relaxed text-foreground/90">{data.aiSummary}</p>
            {data.legalNote && (
              <p className="text-[10px] leading-relaxed text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded px-2 py-1">
                {data.legalNote}
              </p>
            )}

            {data.news && data.news.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Newspaper className="h-3 w-3" />
                  Berita &amp; Laporan Terkini
                </div>
                {data.news.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded border border-border/50 bg-background/60 p-2 space-y-0.5"
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="text-[11px] font-semibold text-foreground leading-snug">
                        {item.title}
                      </span>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-400 hover:text-sky-300 flex-shrink-0"
                          title="Buka sumber"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    {item.snippet && (
                      <p className="text-[10px] text-muted-foreground leading-snug">
                        {item.snippet}
                      </p>
                    )}
                    {item.source && (
                      <div className="text-[9px] text-sky-400/80">{item.source}</div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {data.sources && data.sources.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {data.sources.map((src, idx) => (
                  <a
                    key={idx}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-muted hover:bg-muted/80 text-sky-400 truncate max-w-[180px]"
                  >
                    <ExternalLink className="h-2.5 w-2.5 flex-shrink-0" />
                    <span className="truncate">{src.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
