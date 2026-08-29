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
            <div className="relative group cursor-pointer flex items-center justify-center">
              {/* Outer pulsing glow */}
              <span
                className={cn(
                  'absolute -inset-2 rounded-full animate-ping opacity-60 pointer-events-none',
                  isHigh ? 'bg-orange-600' : 'bg-amber-500'
                )}
                style={{ animationDuration: '3s' }}
              />

              {/* Distinct Google Wildfire Crisis Pin */}
              <div
                className={cn(
                  'relative flex items-center justify-center rounded-full shadow-2xl transition-all duration-200 border-2',
                  isHigh
                    ? 'w-8 h-8 bg-gradient-to-tr from-red-600 via-orange-600 to-amber-500 border-white text-white'
                    : 'w-7 h-7 bg-gradient-to-tr from-orange-600 to-amber-500 border-amber-200 text-white',
                  isSelected && 'ring-4 ring-orange-400 scale-125 z-50'
                )}
                title={`🔥 Google Maps Wildfire • ${wf.satellite || 'Satelit'} (FRP: ${wf.frp || '-'} MW)`}
              >
                <Flame className="w-4 h-4 fill-current drop-shadow text-amber-100 animate-pulse" />

                {/* Google Wildfires Badge Icon */}
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600 border border-white items-center justify-center">
                    <span className="text-[7px] font-black text-white">G</span>
                  </span>
                </span>
              </div>
            </div>
          </AdvancedMarker>
        );
      })}
    </>
  );
}
