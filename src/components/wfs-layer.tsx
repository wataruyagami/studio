'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { cachedFetch } from '@/lib/data-cache';

interface WfsFeatureData {
  id: string;
  name: string;
  subType: string;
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
  location?: string;
  desa?: string;
  kecamatan?: string;
  kabupaten?: string;
  provinsi?: string;
  isHotspot: boolean;
  isWfs: boolean;
  category: string;
}

interface FirmsWfsLayerProps {
  visible?: boolean;
  area?: string;
  timeRangeHours?: number;
  onDataFetched?: (features: WfsFeatureData[]) => void;
}

export function FirmsWfsLayer({
  visible = true,
  area = 'kukar',
  timeRangeHours = 24,
  onDataFetched,
}: FirmsWfsLayerProps) {
  const [wfsHotspots, setWfsHotspots] = useState<WfsFeatureData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchWfsData = useCallback(async () => {
    if (!visible) return;
    setIsLoading(true);
    try {
      const days = timeRangeHours > 24 ? '7days' : '24hrs';
      const data = await cachedFetch(
        `/api/wfs-hotspots?area=${encodeURIComponent(area)}&days=${days}`,
        {},
        3 * 60 * 1000 // 3 min cache TTL
      );

      if (data && Array.isArray(data.hotspots)) {
        setWfsHotspots(data.hotspots);
        if (onDataFetched) {
          onDataFetched(data.hotspots);
        }
      }
    } catch (err) {
      console.error('Error fetching WFS FIRMS hotspot features:', err);
    } finally {
      setIsLoading(false);
    }
  }, [visible, area, timeRangeHours, onDataFetched]);

  useEffect(() => {
    fetchWfsData();
    const interval = setInterval(fetchWfsData, 15 * 60 * 1000); // 15 mins refresh
    return () => clearInterval(interval);
  }, [fetchWfsData]);

  return null;
}
