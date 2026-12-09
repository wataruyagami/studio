'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { AdvancedMarker } from '@vis.gl/react-google-maps';
import { Flame, ShieldAlert } from 'lucide-react';
import { cachedFetch } from '@/lib/data-cache';
import { cn } from '@/lib/utils';

export interface GoogleWildfireFeature {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  brightness?: number | null;
  confidence?: 'High' | 'Medium' | 'Low' | string;
  acq_date?: string;
  acq_time?: string;
  satellite?: string;
  instrument?: string;
  frp?: number | null;
  daynight?: string;
  isGoogleWildfire: boolean;
  source: string;
  createdAt: string;
}

interface GoogleWildfireLayerProps {
  visible?: boolean;
  area?: string;
  timeRangeHours?: number;
  selectedWildfireId?: string | null;
  onWildfireClick?: (feature: GoogleWildfireFeature) => void;
  onDataLoaded?: (features: GoogleWildfireFeature[]) => void;
}

export function GoogleWildfireLayer({
  visible = true,
  area = 'kukar',
  timeRangeHours = 24,
  selectedWildfireId,
  onWildfireClick,
  onDataLoaded,
}: GoogleWildfireLayerProps) {
  const [wildfires, setWildfires] = useState<GoogleWildfireFeature[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchWildfires = useCallback(async () => {
    if (!visible) return;
    setIsLoading(true);
    try {
      const days = timeRangeHours > 24 ? '7days' : '24hrs';
      const data = await cachedFetch(
        `/api/google-wildfires?area=${encodeURIComponent(area)}&days=${days}`,
        {},
        3 * 60 * 1000 // 3 minutes TTL
      );

      if (data && Array.isArray(data.wildfires)) {
        setWildfires(data.wildfires);
        if (onDataLoaded) {
          onDataLoaded(data.wildfires);
        }
      }
    } catch (err) {
      console.error('Error fetching Google Wildfires layer:', err);
    } finally {
      setIsLoading(false);
    }
  }, [visible, area, timeRangeHours, onDataLoaded]);

  useEffect(() => {
    fetchWildfires();
    const interval = setInterval(fetchWildfires, 10 * 60 * 1000); // 10 mins
    return () => clearInterval(interval);
  }, [fetchWildfires]);

  if (!visible) return null;

  return (
    <>
      {wildfires.map((wf) => {
        const isSelected = selectedWildfireId === wf.id;
        const isHigh = wf.confidence === 'High' || (wf.frp && wf.frp > 20);

        return (
          <AdvancedMarker
            key={wf.id}
            position={{ lat: wf.latitude, lng: wf.longitude }}
            clickable={true}
            onClick={() => onWildfireClick && onWildfireClick(wf)}
            zIndex={isSelected ? 999 : 850}
          >
            <div
              className={cn(
                "cursor-pointer flex items-center justify-center transition-transform duration-150 transform-gpu",
                isSelected ? "scale-125 z-50" : "hover:scale-110"
              )}
              title={`🔥 Google Maps Wildfire • ${wf.satellite || 'Satelit'} (FRP: ${wf.frp || '-'} MW)`}
            >
              {/* Distinct Lightweight Google Wildfire Crisis Pin */}
              <div
                className={cn(
                  'relative flex items-center justify-center rounded-full shadow-md border-2 border-white',
                  isHigh
                    ? 'w-7 h-7 bg-red-600 text-white shadow-red-950/50'
                    : 'w-6 h-6 bg-orange-500 text-white shadow-orange-950/40',
                  isSelected && 'ring-3 ring-orange-400 shadow-xl'
                )}
              >
                <Flame className="w-3.5 h-3.5 fill-current text-white" />

                {/* Google Wildfires Small Badge Icon */}
                <span className="absolute -top-1 -right-1 flex h-3 w-3 rounded-full bg-red-700 border border-white items-center justify-center">
                  <span className="text-[7px] font-black text-white leading-none">G</span>
                </span>
              </div>
            </div>
          </AdvancedMarker>
        );
      })}
    </>
  );
}
