'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { LeafletMarkerData } from './leaflet-gis-map';

interface OpnaviMapOverlayProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  markers?: LeafletMarkerData[];
  selectedMarkerId?: string | null;
  onMarkerClick?: (id: string) => void;
  isPanLocked?: boolean;
}

declare global {
  interface Window {
    _AMapServiceConfig?: { type: string };
    AMap?: any;
  }
}

let opnaviScriptPromise: Promise<any> | null = null;

function loadOpnaviJsSdk(apiKey: string): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser only'));
  if (window.AMap) return Promise.resolve(window.AMap);
  if (opnaviScriptPromise) return opnaviScriptPromise;

  opnaviScriptPromise = new Promise((resolve, reject) => {
    window._AMapServiceConfig = { type: 'oversea_sg' };
    const script = document.createElement('script');
    script.src = `https://sg-webapi.opnavi.com/maps?v=2.0&key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.onload = () => {
      if (window.AMap) {
        resolve(window.AMap);
      } else {
        opnaviScriptPromise = null;
        reject(new Error('AMap global tidak ditemukan setelah script dimuat.'));
      }
    };
    script.onerror = () => {
      opnaviScriptPromise = null;
      reject(new Error('Gagal memuat Opnavi Maps JavaScript API.'));
    };
    document.head.appendChild(script);
  });

  return opnaviScriptPromise;
}

export function OpnaviMapOverlay({
  center = { lat: -0.444, lng: 116.992 },
  zoom = 9,
  markers = [],
  onMarkerClick,
  isPanLocked = false,
}: OpnaviMapOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const amapMarkersRef = useRef<any[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const jsKey =
      process.env.NEXT_PUBLIC_OPNAVI_JS_KEY || '6153313f498cf558f071ecd8ac9e9e5c';

    loadOpnaviJsSdk(jsKey)
      .then((AMap) => {
        if (!isMounted || !containerRef.current || mapRef.current) return;
        const map = new AMap.Map(containerRef.current, {
          viewMode: '3D',
          pitch: 35,
          zoom: zoom || 9,
          showOversea: true,
          center: [center.lng, center.lat],
          mapStyle: 'amap://styles/darkblue',
        });
        mapRef.current = map;
      })
      .catch((err) => {
        if (isMounted) setLoadError(err?.message || 'Gagal memuat Opnavi 3D Map.');
      });

    return () => {
      isMounted = false;
      if (mapRef.current) {
        try {
          mapRef.current.destroy();
        } catch {
          // Ignore destroy error
        }
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setZoomAndCenter(zoom || 9, [center.lng, center.lat]);
  }, [center.lat, center.lng, zoom]);

  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setStatus({
      dragEnable: !isPanLocked,
      zoomEnable: !isPanLocked,
    });
  }, [isPanLocked]);

  useEffect(() => {
    const map = mapRef.current;
    const AMap = typeof window !== 'undefined' ? window.AMap : null;
    if (!map || !AMap) return;

    if (amapMarkersRef.current.length > 0) {
      map.remove(amapMarkersRef.current);
      amapMarkersRef.current = [];
    }

    const created: any[] = [];
    for (const m of markers) {
      if (m.lat == null || m.lng == null) continue;
      const marker = new AMap.Marker({
        position: [m.lng, m.lat],
        title: m.name || m.subType || 'Objek',
      });
      if (onMarkerClick) {
        marker.on('click', () => onMarkerClick(m.id));
      }
      created.push(marker);
    }

    if (created.length > 0) {
      map.add(created);
      amapMarkersRef.current = created;
    }
  }, [markers, onMarkerClick]);

  if (loadError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-300 text-xs p-4 text-center">
        {loadError}
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full min-h-[250px]" />;
}
