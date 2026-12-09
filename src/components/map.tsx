'use client';

import { GOOGLE_MAPS_API_KEY } from '@/firebase/config';

import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { cachedFetch } from '@/lib/data-cache';
import { useCookieState } from '@/lib/cookie-utils';

const LeafletGisMap = dynamic(
  () => import('./leaflet-gis-map').then((m) => m.LeafletGisMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[250px] flex items-center justify-center bg-slate-900 text-slate-300 text-xs">
        Memuat Peta GIS...
      </div>
    ),
  }
);

type GeoLocationData = {
  jalan: string;
  desa: string;
  kecamatan: string;
  kabupaten: string;
  provinsi: string;
  isLoading: boolean;
};
import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMap,
  InfoWindow,
  useMapsLibrary,
  ControlPosition,
} from '@vis.gl/react-google-maps';
type BBox = [number, number, number, number];
import { Card, CardContent } from './ui/card';
import {
  MapIcon,
  LocateFixed,
  Truck,
  Ship,
  Wrench,
  Fuel,
  Warehouse,
  Building,
  GanttChartSquare,
  Factory,
  TreePine,
  Navigation,
  Flame,
  Layers,
  Plus,
  Minus,
  ChevronDown,
  ChevronUp,
  Minimize2,
  Maximize2,
  ShieldCheck,
  Trees,
  Hand,
  Lock,
  Share2,
  Clock,
  Cpu,
  Satellite,
  AlertTriangle,
} from 'lucide-react';
import {Button} from './ui/button';
import {useToast} from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { ProtectedAreaLayer } from './protected-area-layer';
import { WiupLayer } from './wiup-layer';
import { GoogleWildfireLayer, GoogleWildfireFeature } from './google-wildfire-layer';
import type { NormalizedFeatureCollection } from '@/lib/iup-geojson';
import type { HguFilterState } from './leaflet-gis-map';

type MarkerData = {
  id: string;
  lat: number | null;
  lng: number | null;
  name?: string;
  subType?: string;
  location?: string;
  isHotspot?: boolean;
  isWfs?: boolean;
  centroid?: { latitude: number; longitude: number; radius_meters: number };
  source_detections?: any[];
  isDualValidated?: boolean;
  dualValidationInfo?: {
    source?: string;
    distanceMeters?: number;
    matchedSatellite?: string;
    matchedFrp?: number | null;
  };
  [key: string]: any;
};

const getSpatialDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

const formatIsoToWITA = (isoStr?: string) => {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Makassar',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(d) + ' WITA'
  );
};

const formatToWITA = (dateStr?: string, timeStr?: string) => {
  if (!dateStr) return '-';
  if (!timeStr) return dateStr;
  
  let hh = parseInt(timeStr.slice(0, 2), 10);
  let mm = parseInt(timeStr.slice(2, 4), 10);
  if (timeStr.includes(':')) {
    const parts = timeStr.split(':');
    hh = parseInt(parts[0], 10);
    mm = parseInt(parts[1], 10);
  }
  
  const d = new Date(`${dateStr}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00Z`);
  if (isNaN(d.getTime())) return `${dateStr} ${timeStr} UTC`;
  
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(d) + ' WITA';
};

const formatTimeRange = (firstIso?: string, lastIso?: string, acqDate?: string, acqTime?: string) => {
  // Fallback to legacy acqDate/acqTime if ISO strings are not available
  if (!firstIso || !lastIso) {
    return formatToWITA(acqDate, acqTime);
  }

  const formatter = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Makassar',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  
  const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const d1 = new Date(firstIso);
  const d2 = new Date(lastIso);

  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
    return formatToWITA(acqDate, acqTime);
  }

  const dateStr1 = dateFormatter.format(d1);
  const dateStr2 = dateFormatter.format(d2);
  const timeStr1 = formatter.format(d1);
  const timeStr2 = formatter.format(d2);

  if (d1.getTime() === d2.getTime()) {
    return `${dateStr1} ${timeStr1} WITA`;
  }
  
  // If same date, show "Date Time1 - Time2 WITA"
  if (dateStr1 === dateStr2) {
    return `${dateStr1} ${timeStr1} - ${timeStr2} WITA`;
  }

  // If different dates, show full range
  return `${dateStr1} ${timeStr1} - ${dateStr2} ${timeStr2} WITA`;
};

type MapComponentProps = {
  markers?: MarkerData[];
  selectedMarkerId?: string | null;
  onMarkerClick?: (id: string) => void;
  center?: {lat: number; lng: number};
  zoom?: number;
  showProtectedArea?: boolean;
  showGoogleWildfires?: boolean;
  showRealtime?: boolean;
  hideLegend?: boolean;
  showWiup?: boolean;
  wiupGeoJson?: NormalizedFeatureCollection | null;
  wiupFitBoundsKey?: number;
  filteredWiupIds?: Set<string> | null;
  selectedFeatureId?: string | null;
  onFeatureSelect?: (id: string | null) => void;
  filterProvinsi?: string;
  filterKabupaten?: string;
  filterJenisIzin?: string;
  filterKomoditas?: string;
  showHgu?: boolean;
  hguFilters?: HguFilterState;
  selectedHguId?: string | null;
  onHguSelect?: (id: string | null) => void;
  activeConfidenceFilter?: 'all' | 'high' | 'medium' | 'low';
};



const KUTAI_KARTANEGARA_CENTER = {lat: -0.444, lng: 116.992};

function CustomRightMapControls({
  isPanLocked,
  onTogglePan,
}: {
  isPanLocked: boolean;
  onTogglePan: () => void;
}) {
  const map = useMap();
  const { toast } = useToast();
  const [mapTypeId, setMapTypeId] = useCookieState<'roadmap' | 'hybrid'>('app_map_type_id', 'roadmap');

  useEffect(() => {
    if (map && mapTypeId) {
      map.setMapTypeId(mapTypeId);
    }
  }, [map, mapTypeId]);

  const handleZoomIn = () => {
    if (!map) return;
    map.setZoom((map.getZoom() ?? 8) + 1);
  };

  const handleZoomOut = () => {
    if (!map) return;
    map.setZoom((map.getZoom() ?? 8) - 1);
  };

  const handleToggleMapStyle = () => {
    if (!map) return;
    const nextType = mapTypeId === 'roadmap' ? 'hybrid' : 'roadmap';
    map.setMapTypeId(nextType);
    setMapTypeId(nextType);
    toast({
      title: nextType === 'hybrid' ? 'Tampilan Satelit' : 'Tampilan Peta Jalan',
      description: `Jenis peta diubah ke mode ${nextType === 'hybrid' ? 'Satelit + Label' : 'Peta Jalan (Vektor)'}.`,
    });
  };

  const handleGoToLocation = () => {
    if (!map) return;
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        position => {
          const currentLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          map.panTo(currentLocation);
          map.setZoom(14);
          toast({
            title: 'Lokasi Ditemukan',
            description: 'Peta telah dipusatkan ke lokasi Anda saat ini.',
          });
        },
        error => {
          console.warn(`Geolocation error: ${error.message} (Code: ${error.code})`);
          toast({
            variant: 'destructive',
            title: 'Gagal Mendapatkan Lokasi',
            description: `Pastikan layanan lokasi aktif dan diizinkan. (${error.message})`,
          });
        },
        { enableHighAccuracy: true, maximumAge: 0 }
      );
    } else {
      toast({
        variant: 'destructive',
        title: 'Geolocation Tidak Didukung',
        description: 'Browser Anda tidak mendukung geolokasi.',
      });
    }
  };

  return (
    <div className="absolute bottom-4 right-3 z-10 flex flex-col gap-1.5 pointer-events-auto shadow-lg">
      <Button
        variant="outline"
        size="icon"
        className={cn("w-9 h-9 sm:w-10 sm:h-10 bg-background/90 backdrop-blur border-border/50", isPanLocked ? "text-red-500 bg-red-500/10" : "text-foreground")}
        onClick={onTogglePan}
        title={isPanLocked ? 'Buka Kunci Geser Peta' : 'Kunci Geser Peta'}
      >
        {isPanLocked ? <Lock className="w-4 h-4 sm:w-5 sm:h-5" /> : <Hand className="w-4 h-4 sm:w-5 sm:h-5" />}
      </Button>
      <Button
        variant="outline"
        size="icon"
        onClick={handleGoToLocation}
        className="h-9 w-9 rounded-md bg-background/80 hover:bg-background backdrop-blur-md border-border/60 shadow-md text-foreground"
        title="Lokasi Saya saat Ini"
        aria-label="Go to my current location"
      >
        <LocateFixed className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        onClick={handleToggleMapStyle}
        className={cn(
          "h-9 w-9 rounded-md bg-background/80 hover:bg-background backdrop-blur-md border-border/60 shadow-md transition-colors",
          mapTypeId === 'hybrid' && "bg-amber-500/20 border-amber-500/50 text-amber-500"
        )}
        title={mapTypeId === 'roadmap' ? 'Ganti ke Tampilan Satelit' : 'Ganti ke Tampilan Peta Jalan'}
        aria-label="Toggle map style"
      >
        <Layers className="h-4 w-4" />
      </Button>
      <div className="flex flex-col rounded-md border border-border/60 bg-background/80 backdrop-blur-md shadow-md divide-y divide-border/50 overflow-hidden">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleZoomIn}
          className="h-9 w-9 rounded-none hover:bg-muted/80 text-foreground"
          title="Perbesar (Zoom In)"
          aria-label="Zoom In"
        >
          <Plus className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleZoomOut}
          className="h-9 w-9 rounded-none hover:bg-muted/80 text-foreground"
          title="Perkecil (Zoom Out)"
          aria-label="Zoom Out"
        >
          <Minus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}


function MapControl({
  center,
  zoom,
}: {
  center?: {lat: number; lng: number};
  zoom?: number;
}) {
  const map = useMap();
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    if (!map || !center || zoom === undefined) return;

    const currentCenter = map.getCenter();
    const currentZoom = map.getZoom();

    if (!currentCenter) {
      map.panTo(center);
      map.setZoom(zoom);
      return;
    }

    const startLat = currentCenter.lat();
    const startLng = currentCenter.lng();
    const startZoom = currentZoom ?? 8;

    const targetLat = center.lat;
    const targetLng = center.lng;
    const targetZoom = zoom;

    const dLat = Math.abs(startLat - targetLat);
    const dLng = Math.abs(startLng - targetLng);
    const dZoom = Math.abs(startZoom - targetZoom);

    // If target position is virtually identical to current camera, skip animation
    if (dLat < 0.00001 && dLng < 0.00001 && dZoom < 0.01) {
      return;
    }

    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
    }

    const duration = 1200; // 1.2 seconds smooth flyTo animation
    const startTime = performance.now();

    // Smooth cubic ease-in-out curve
    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = easeInOutCubic(progress);

      const lat = startLat + (targetLat - startLat) * ease;
      const lng = startLng + (targetLng - startLng) * ease;
      const z = startZoom + (targetZoom - startZoom) * ease;

      if ('moveCamera' in map && typeof map.moveCamera === 'function') {
        map.moveCamera({
          center: { lat, lng },
          zoom: z,
        });
      } else {
        map.panTo({ lat, lng });
        if (progress === 1 || Math.abs(z - startZoom) >= 1) {
          map.setZoom(Math.round(z));
        }
      }

      if (progress < 1) {
        animRef.current = requestAnimationFrame(step);
      } else {
        animRef.current = null;
      }
    };

    animRef.current = requestAnimationFrame(step);

    return () => {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }
    };
  }, [map, center, zoom]);

  return null;
}

const HotspotCircles = ({ markers }: { markers: MarkerData[] }) => {
  const map = useMap();
  const [circles, setCircles] = useState<google.maps.Circle[]>([]);

  useEffect(() => {
    if (!map) return;

    circles.forEach(c => c.setMap(null));
    const newCircles: google.maps.Circle[] = [];

    markers.forEach(marker => {
      const radius = (marker as any).centroid?.radius_meters;
      if (radius && marker.lat && marker.lng) {
        const score = (marker as any).system_confidence_score || (marker as any).confidenceScore || 0;
        const circle = new google.maps.Circle({
          strokeColor: score >= 90 ? "#DC2626" : "#EA580C",
          strokeOpacity: 0.8,
          strokeWeight: 1.5,
          fillColor: score >= 90 ? "#EF4444" : "#F97316",
          fillOpacity: 0.25,
          map,
          center: { lat: marker.lat, lng: marker.lng },
          radius: radius
        });
        newCircles.push(circle);
      }
    });

    setCircles(newCircles);

    return () => {
      newCircles.forEach(c => c.setMap(null));
    };
  }, [map, markers]);

  return null;
};

/**
 * Lightweight Google Maps Hotspot Pin
 * Optimized for high performance, zero continuous CSS animations,
 * clear severity distinction, and fast GPU/CPU rendering.
 */
const GoogleMapsWildfireMarker = ({
  score = 0,
  isSelected = false,
  statusLabel = '',
  insideIup = false,
  confidence = '',
}: {
  score?: number;
  isSelected?: boolean;
  statusLabel?: string;
  insideIup?: boolean;
  confidence?: string;
}) => {
  const isHigh = score >= 90 || (score === 0 && (confidence.toLowerCase() === 'high' || confidence.toLowerCase() === 'h'));
  const isMedium = (score >= 50 && score < 90) || (score === 0 && (confidence.toLowerCase() === 'medium' || confidence.toLowerCase() === 'nominal'));

  return (
    <div
      className={cn(
        "cursor-pointer transition-transform duration-150 transform-gpu flex items-center justify-center",
        isSelected ? "scale-125 z-50" : "hover:scale-110"
      )}
      title={`🔥 Hotspot • ${statusLabel || (isHigh ? 'Tinggi' : isMedium ? 'Sedang' : 'Rendah')} (${score > 0 ? `Skor: ${score}%` : 'Terdeteksi'}${insideIup ? ' • Kawasan IUP' : ''})`}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-full border border-white/90 shadow-md",
          isHigh
            ? "w-7 h-7 bg-red-600 text-white shadow-red-950/50"
            : isMedium
            ? "w-6 h-6 bg-amber-500 text-white shadow-amber-950/40"
            : "w-5 h-5 bg-yellow-500 text-slate-950 shadow-yellow-950/30",
          insideIup && "ring-2 ring-amber-300",
          isSelected && "ring-3 ring-white ring-offset-1 ring-offset-slate-900 shadow-xl"
        )}
      >
        <Flame
          className={cn(
            "fill-current",
            isHigh ? "w-4 h-4 text-white" : isMedium ? "w-3.5 h-3.5 text-white" : "w-3 h-3 text-slate-900"
          )}
        />
      </div>
    </div>
  );
};

const ClusteredHotspotMarkers = ({ 
  markers, 
  selectedMarkerId, 
  onMarkerClick 
}: { 
  markers: MarkerData[]; 
  selectedMarkerId?: string | null; 
  onMarkerClick?: (id: string) => void;
}) => {
  return (
    <>
      <HotspotCircles markers={markers} />
      {markers.map((marker) => {
        const markerId = marker.id;
        const score = (marker as any).system_confidence_score || (marker as any).confidenceScore || 0;
        const isSelected = selectedMarkerId === markerId;
        const statusLabel = (marker as any).validation_status || (marker as any).statusLabel || '';
        const insideIup = Boolean((marker as any).insideIup);
        const confidence = (marker as any).confidence || '';

        return (
          <AdvancedMarker
            key={markerId}
            position={{ lat: marker.lat!, lng: marker.lng! }}
            clickable={true}
            onClick={() => onMarkerClick && onMarkerClick(markerId)}
            zIndex={isSelected ? 999 : 900}
          >
            <GoogleMapsWildfireMarker
              score={score}
              isSelected={isSelected}
              statusLabel={statusLabel}
              insideIup={insideIup}
              confidence={confidence}
            />
          </AdvancedMarker>
        );
      })}
    </>
  );
};

const ClusteredRegularMarkers = ({ 
  markers, 
  selectedMarkerId, 
  onMarkerClick 
}: { 
  markers: MarkerData[]; 
  selectedMarkerId?: string | null; 
  onMarkerClick?: (id: string) => void;
}) => {
  return (
    <>
      {markers.map((marker) => {
        if (marker.lat == null || marker.lng == null) return null;
        const markerId = marker.id;
        const subType = marker.subType || '';

        return (
          <AdvancedMarker
            key={markerId}
            position={{ lat: marker.lat, lng: marker.lng }}
            clickable={true}
            onClick={() => onMarkerClick && onMarkerClick(markerId)}
          >
            <CustomMarkerIcon subType={subType} isSelected={selectedMarkerId === markerId} isHotspot={marker.isHotspot} />
          </AdvancedMarker>
        );
      })}
    </>
  );
};

const getCategoryStyle = (subType: string, isSelected: boolean, isHotspot?: boolean) => {
  const st = (subType || "").toLowerCase();
  
  // Hotspots
  if (isHotspot || st.includes('confidence') || st.includes('hotspot') || st.includes('titik panas') || st.includes('wfs')) {
    const isHigh = st.includes('high') || st.includes(': h') || (st.includes('verified') && !st.includes('unverified')) || st === 'true';
    const isLow = st.includes('low') || st.includes(': l') || st.includes('unverified') || st === 'false';

    if (isHigh) {
      return {
        icon: <Flame className="h-3.5 w-3.5 text-red-500" />,
        className: isSelected 
          ? 'w-8 h-8 bg-red-100/90 text-red-600 border-red-500 shadow-lg z-50 ring-2 ring-red-400 opacity-90' 
          : 'w-6 h-6 bg-red-50/70 border-red-300/80 shadow-md hover:scale-110 opacity-70'
      };
    }
    if (isLow) {
      // Low confidence -> Yellow
      return {
        icon: <Flame className="h-3.5 w-3.5 text-yellow-500" />,
        className: isSelected 
          ? 'w-8 h-8 bg-yellow-100/90 text-yellow-600 border-yellow-500 shadow-lg z-50 ring-2 ring-yellow-400 opacity-90' 
          : 'w-6 h-6 bg-yellow-50/70 border-yellow-300/80 shadow-sm hover:scale-110 opacity-70'
      };
    }
    // Medium / Nominal -> Orange
    return {
      icon: <Flame className="h-3.5 w-3.5 text-orange-500" />,
      className: isSelected 
        ? 'w-8 h-8 bg-orange-100/90 text-orange-600 border-orange-500 shadow-lg z-50 ring-2 ring-orange-400 opacity-90' 
        : 'w-6 h-6 bg-orange-50/70 border-orange-300/80 shadow-sm hover:scale-110 opacity-70'
    };
  }

  // Pertambangan
  if (st.includes('jetty')) {
    const isNr = st.includes('nr');
    return {
      icon: <Ship className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-amber-600 text-white border-amber-900 shadow-xl z-50 scale-110 ring-2 ring-amber-400' 
        : isNr 
          ? 'w-8 h-8 bg-orange-600 text-white border-orange-800 shadow-md hover:scale-110' 
          : 'w-8 h-8 bg-amber-500 text-white border-amber-700 shadow-md hover:scale-110'
    };
  }
  if (st.includes('pit')) {
    const isNr = st.includes('nr');
    return {
      icon: <Truck className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-yellow-600 text-white border-yellow-900 shadow-xl z-50 scale-110 ring-2 ring-yellow-400' 
        : isNr 
          ? 'w-8 h-8 bg-rose-600 text-white border-rose-800 shadow-md hover:scale-110' 
          : 'w-8 h-8 bg-amber-500 text-white border-amber-700 shadow-md hover:scale-110'
    };
  }
  if (st.includes('stockpile')) {
    const isNr = st.includes('nr');
    return {
      icon: <Warehouse className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-amber-800 text-white border-amber-950 shadow-xl z-50 scale-110 ring-2 ring-amber-400' 
        : isNr 
          ? 'w-8 h-8 bg-red-700 text-white border-red-900 shadow-md hover:scale-110' 
          : 'w-8 h-8 bg-amber-700 text-white border-amber-900 shadow-md hover:scale-110'
    };
  }
  if (st.includes('spbu')) {
    return {
      icon: <Fuel className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-cyan-600 text-white border-cyan-900 shadow-xl z-50 scale-110 ring-2 ring-cyan-400' 
        : 'w-8 h-8 bg-cyan-500 text-white border-cyan-700 shadow-md hover:scale-110'
    };
  }
  if (st.includes('pangkalan')) {
    return {
      icon: <Building className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-stone-700 text-white border-stone-900 shadow-xl z-50 scale-110 ring-2 ring-stone-400' 
        : 'w-8 h-8 bg-stone-600 text-white border-stone-800 shadow-md hover:scale-110'
    };
  }

  // Perkebunan
  if (st.includes('pks')) {
    return {
      icon: <Factory className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-emerald-600 text-white border-emerald-900 shadow-xl z-50 scale-110 ring-2 ring-emerald-400' 
        : 'w-8 h-8 bg-emerald-500 text-white border-emerald-700 shadow-md hover:scale-110'
    };
  }
  if (st.includes('lahan')) {
    return {
      icon: <TreePine className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-green-600 text-white border-green-900 shadow-xl z-50 scale-110 ring-2 ring-green-400' 
        : 'w-8 h-8 bg-green-500 text-white border-green-700 shadow-md hover:scale-110'
    };
  }

  // Lainnya
  if (st.includes('pabrik')) {
    return {
      icon: <Factory className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-indigo-600 text-white border-indigo-900 shadow-xl z-50 scale-110 ring-2 ring-indigo-400' 
        : 'w-8 h-8 bg-indigo-500 text-white border-indigo-700 shadow-md hover:scale-110'
    };
  }
  if (st.includes('gudang')) {
    return {
      icon: <Warehouse className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-purple-600 text-white border-purple-900 shadow-xl z-50 scale-110 ring-2 ring-purple-400' 
        : 'w-8 h-8 bg-purple-500 text-white border-purple-700 shadow-md hover:scale-110'
    };
  }
  if (st.includes('kantor')) {
    return {
      icon: <Building className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-sky-600 text-white border-sky-900 shadow-xl z-50 scale-110 ring-2 ring-sky-400' 
        : 'w-8 h-8 bg-sky-500 text-white border-sky-700 shadow-md hover:scale-110'
    };
  }
  if (st.includes('workshop')) {
    return {
      icon: <Wrench className="h-4 w-4" />,
      className: isSelected 
        ? 'w-10 h-10 bg-blue-600 text-white border-blue-900 shadow-xl z-50 scale-110 ring-2 ring-blue-400' 
        : 'w-8 h-8 bg-blue-500 text-white border-blue-700 shadow-md hover:scale-110'
    };
  }

  // Default
  return {
    icon: <GanttChartSquare className="h-4 w-4" />,
    className: isSelected 
      ? 'w-10 h-10 bg-accent text-accent-foreground border-accent-foreground shadow-xl z-50 scale-110 ring-2 ring-primary' 
      : 'w-8 h-8 bg-slate-700 text-white border-slate-900 shadow-md hover:scale-110'
  };
};

const CustomMarkerIcon = ({ subType, isSelected, isHotspot }: { subType: string, isSelected: boolean, isHotspot?: boolean }) => {
  const style = getCategoryStyle(subType, isSelected, isHotspot);
  return (
    <div className={cn("flex items-center justify-center rounded-full border-2 transition-all duration-300", style.className)}>
      {style.icon}
    </div>
  );
};

function SectorLegend({ markers }: { markers: MarkerData[] }) {
  const [isCollapsed, setIsCollapsed] = useCookieState<boolean>('app_sector_legend_minimized', false);

  const uniqueSubTypes = useMemo(() => {
    const set = new Set<string>();
    markers.forEach(m => {
      if (m.subType && !m.subType.toLowerCase().includes('confidence')) {
        set.add(m.subType);
      }
    });
    return Array.from(set);
  }, [markers]);

  if (uniqueSubTypes.length === 0) return null;

  if (isCollapsed) {
    return (
      <button
        onClick={() => setIsCollapsed(false)}
        className="absolute bottom-4 left-3 z-10 bg-background/85 hover:bg-background backdrop-blur-md transition-all duration-200 rounded-lg shadow-md border border-border/60 px-3 py-2 pointer-events-auto flex items-center gap-2 text-xs font-semibold text-foreground hover:border-accent"
        title="Buka / Tampilkan Legenda Objek"
      >
        <MapIcon className="w-4 h-4 text-primary" />
        <span>Legenda Objek ({uniqueSubTypes.length})</span>
        <Maximize2 className="w-3.5 h-3.5 text-muted-foreground ml-1" />
      </button>
    );
  }

  return (
    <div className="absolute bottom-4 left-3 z-10 bg-background/80 backdrop-blur-md hover:bg-background/95 transition-all duration-300 rounded-lg shadow-lg border border-border/60 p-2 sm:p-3 max-w-[200px] xs:max-w-[240px] sm:max-w-[260px] max-h-[35vh] sm:max-h-[220px] overflow-y-auto pointer-events-auto">
      <div className="flex items-center justify-between gap-1 mb-2 pb-1 border-b border-border/40">
        <h4 className="text-[10px] sm:text-[11px] font-semibold flex items-center gap-1.5 uppercase tracking-wider text-muted-foreground truncate">
          <MapIcon className="w-3.5 h-3.5 text-primary flex-shrink-0" /> Legenda Objek
        </h4>
        <button
          onClick={() => setIsCollapsed(true)}
          className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted/60 transition-colors flex-shrink-0 flex items-center gap-1 text-[10px]"
          title="Minimize Legenda Objek"
        >
          <Minimize2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
        {uniqueSubTypes.map(st => {
          const style = getCategoryStyle(st, false);
          return (
            <div key={st} className="flex items-center gap-2">
              <div className={cn("rounded-full flex items-center justify-center flex-shrink-0 w-5 h-5 border", style.className.replace('hover:scale-110', ''))}>
                {React.cloneElement(style.icon, { className: 'h-3 w-3' })}
              </div>
              <span className="text-[10px] sm:text-[11px] font-medium text-foreground truncate">{st}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * HeatmapLayer legacy wrapper.
 * Note: google.maps.visualization.HeatmapLayer is no longer available in Google Maps API v3.65+.
 * Hotspot density & location clustering is handled natively via ClusteredHotspotMarkers.
 */
function HeatmapLayer({ data }: { data: MarkerData[] }) {
  return null;
}

export function MapComponent({
  markers = [],
  selectedMarkerId,
  onMarkerClick,
  center,
  zoom,
  showProtectedArea = true,
  showGoogleWildfires = true,
  showRealtime = true,
  hideLegend = false,
  showWiup = false,
  wiupGeoJson = null,
  wiupFitBoundsKey = 0,
  filteredWiupIds = null,
  selectedFeatureId = null,
  onFeatureSelect,
  filterProvinsi = 'ALL',
  filterKabupaten = 'ALL',
  filterJenisIzin = 'ALL',
  filterKomoditas = 'ALL',
  showHgu = false,
  hguFilters,
  selectedHguId = null,
  onHguSelect,
  activeConfidenceFilter = 'all',
}: MapComponentProps) {
  // Internal state for hotspot InfoWindow popup (independent from dashboard sidebar)
  const [selectedHotspot, setSelectedHotspot] = useState<MarkerData | null>(null);

  // Standalone state for Google Wildfires layer
  const [googleWildfires, setGoogleWildfires] = useState<GoogleWildfireFeature[]>([]);
  const [selectedGoogleWildfire, setSelectedGoogleWildfire] = useState<GoogleWildfireFeature | null>(null);

  const handleGoogleWildfiresLoaded = useCallback((features: GoogleWildfireFeature[]) => {
    setGoogleWildfires(features);
  }, []);
  
  // Dynamic camera center and zoom controller
  const [internalCenter, setInternalCenter] = useState<{ lat: number; lng: number }>(
    center || { lat: -0.4439, lng: 116.9856 }
  );
  const [internalZoom, setInternalZoom] = useState<number>(zoom || 9);

  // Sync external center and zoom props
  useEffect(() => {
    if (center) setInternalCenter(center);
  }, [center]);

  useEffect(() => {
    if (zoom !== undefined) setInternalZoom(zoom);
  }, [zoom]);

  // Reverse geocoding data for selected hotspot
  const [geoLocationData, setGeoLocationData] = useState<GeoLocationData>({
    jalan: '-', desa: '-', kecamatan: '-', kabupaten: '-', provinsi: '-', isLoading: false,
  });
  // Cache for reverse geocode results to avoid refetching
  const geoCache = useRef<Record<string, Omit<GeoLocationData, 'isLoading' & { fullAddress?: string }>>>({});

  // Reset loading state when a new hotspot is selected
  useEffect(() => {
    if (!selectedHotspot || selectedHotspot.lat == null || selectedHotspot.lng == null) {
      return;
    }
    const cacheKey = `${selectedHotspot.lat.toFixed(4)}_${selectedHotspot.lng.toFixed(4)}`;
    const cached = geoCache.current[cacheKey];
    if (cached) {
      setGeoLocationData({ ...cached, isLoading: false });
    } else {
      setGeoLocationData({ jalan: '-', desa: '-', kecamatan: '-', kabupaten: '-', provinsi: '-', isLoading: true });
    }
  }, [selectedHotspot]);

  const apiKey = GOOGLE_MAPS_API_KEY;
  const { toast } = useToast();

  const isHotspotMarker = useCallback((m: MarkerData) => {
    if ((m as any).isWfs || (m as any).isHotspot) return true;
    if ((m as any).category === 'Hotspot') return true;
    if ((m as any).satellite || (m as any).instrument || (m as any).confidence) return true;
    const subType = (m.subType || "").toLowerCase();
    const name = (m.name || "").toLowerCase();
    return subType.includes('confidence') || name.includes('titik panas') || name.includes('hotspot') || name.includes('wfs');
  }, []);

  const [isPanLocked, setIsPanLocked] = useState(false);
  const [mapEngine, setMapEngine] = useCookieState<'osm' | 'google'>('app_map_engine', 'osm');
  const googleContainerRef = useRef<HTMLDivElement | null>(null);

  // Auto-fallback to OSM/Leaflet if Google Maps triggers auth/billing failure
  useEffect(() => {
    if (mapEngine !== 'google' || typeof window === 'undefined') return;
    const prevHandler = (window as any).gm_authFailure;
    (window as any).gm_authFailure = () => {
      setMapEngine('osm');
      toast({
        variant: 'destructive',
        title: 'Google Maps Gagal Dimuat',
        description: 'Beralih otomatis ke Peta GIS OSM/Satelit lokal.',
      });
    };

    const timer = setInterval(() => {
      if (googleContainerRef.current?.querySelector('.gm-err-container')) {
        setMapEngine('osm');
        clearInterval(timer);
      }
    }, 1000);

    return () => {
      clearInterval(timer);
      (window as any).gm_authFailure = prevHandler;
    };
  }, [mapEngine, setMapEngine, toast]);

  const validMarkers = useMemo(
    () => markers.filter((m: MarkerData) => m.lat != null && m.lng != null),
    [markers]
  );

  // Cross-validation: Corroborate high-confidence spots with Google Wildfires overlay
  const enhancedMarkers = useMemo(() => {
    return validMarkers.map((m) => {
      if (!isHotspotMarker(m) || m.lat == null || m.lng == null) {
        return m;
      }

      const score = (m as any).system_confidence_score || (m as any).confidenceScore || 0;
      const isHighConfidence = score >= 80 || (m as any).confidence === 'High';

      // Check matching Google Wildfires within 1.8 km
      let matchedGw: GoogleWildfireFeature | null = null;
      let minDistanceKm = 999;

      if (googleWildfires.length > 0) {
        for (const gw of googleWildfires) {
          const dist = getSpatialDistanceKm(m.lat, m.lng, gw.latitude, gw.longitude);
          if (dist <= 1.8 && dist < minDistanceKm) {
            minDistanceKm = dist;
            matchedGw = gw;
          }
        }
      }

      // If high confidence in our app AND matched with Google Wildfires -> 100% CONFIRMED ACTIVE WILDFIRE
      if (isHighConfidence && matchedGw) {
        return {
          ...m,
          system_confidence_score: 100,
          confidenceScore: 100,
          isDualValidated: true,
          validation_status: 'TERKONFIRMASI 100% AKTIF (VALIDASI GANDA NASA & GOOGLE WILDFIRES)',
          statusLabel: 'CONFIRMED ACTIVE WILDFIRE (DUAL-VALIDATED)',
          dualValidationInfo: {
            source: 'Sensor Satelit NASA + Google Wildfires Layer',
            distanceMeters: Math.round(minDistanceKm * 1000),
            matchedSatellite: matchedGw.satellite,
            matchedFrp: matchedGw.frp,
          },
        };
      }

      return m;
    });
  }, [validMarkers, googleWildfires, isHotspotMarker]);

  const hotspotsData = useMemo(() => {
    if (!showRealtime) return [];
    return enhancedMarkers.filter(isHotspotMarker);
  }, [enhancedMarkers, showRealtime, isHotspotMarker]);

  // Handle marker clicks: hotspots open popup internally, non-hotspots propagate to dashboard
  const handleMarkerClick = useCallback((markerId: string) => {
    const marker = enhancedMarkers.find(m => m.id === markerId);
    if (!marker) return;

    setSelectedGoogleWildfire(null);

    if (isHotspotMarker(marker)) {
      // Toggle hotspot popup internally
      setSelectedHotspot(prev => prev?.id === markerId ? null : marker);
    } else {
      // Close any open hotspot popup, then propagate to dashboard sidebar
      setSelectedHotspot(null);
      onMarkerClick && onMarkerClick(markerId);
    }
  }, [enhancedMarkers, isHotspotMarker, onMarkerClick]);

  // Focus and open hotspot InfoWindow when clicking a notification or entering via URL params
  useEffect(() => {
    const handleFocusHotspotEvent = (e: any) => {
      const detail = e.detail || e;
      if (!detail) return;
      const lat = typeof detail.lat === 'number' ? detail.lat : parseFloat(detail.lat);
      const lng = typeof detail.lng === 'number' ? detail.lng : parseFloat(detail.lng);
      if (isNaN(lat) || isNaN(lng)) return;

      // Pan & Zoom directly to the hotspot location with smooth camera move
      setInternalCenter({ lat, lng });
      setInternalZoom(15);

      // Find the matching marker in validMarkers or synthesize one
      const matchingMarker = validMarkers.find(
        (m) =>
          (detail.id && m.id === detail.id) ||
          (Math.abs((m.lat ?? 0) - lat) < 0.001 && Math.abs((m.lng ?? 0) - lng) < 0.001)
      );

      if (matchingMarker) {
        setSelectedHotspot(matchingMarker);
      } else {
        setSelectedHotspot({
          id: detail.id || `spot_${lat.toFixed(4)}_${lng.toFixed(4)}`,
          name: detail.name || 'Titik Api Terverifikasi',
          lat,
          lng,
          isHotspot: true,
          system_confidence_score: detail.system_confidence_score || detail.confidenceScore || 100,
          confidenceScore: detail.confidenceScore || 100,
          statusLabel: detail.statusLabel || 'HIGH / VERIFIED HOTSPOT',
          insideIup: detail.insideIup ?? false,
          concessionType: detail.concessionType,
          iupName: detail.iupName,
          iupKomoditas: detail.iupKomoditas,
          iupTahapan: detail.iupTahapan,
          total_frp_mw: detail.total_frp_mw || detail.frp,
          max_brightness_kelvin: detail.max_brightness_kelvin || detail.brightness,
          time_span_hours: detail.time_span_hours,
          desa: detail.desa || '-',
          kecamatan: detail.kecamatan || '-',
          kabupaten: detail.kabupaten || 'Kutai Kartanegara',
          provinsi: detail.provinsi || 'Kalimantan Timur',
          source_detections: detail.source_detections || [],
          first_detected: detail.first_detected,
          last_detected: detail.last_detected,
          acq_date: detail.acq_date,
          acq_time: detail.acq_time,
          createdAt: detail.createdAt,
          location: detail.location || `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
        });
      }
    };

    window.addEventListener('sentinel:focus-hotspot', handleFocusHotspotEvent);

    // Also check URL parameters on mount / refresh
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlLat = parseFloat(params.get('lat') || params.get('focusLat') || '');
      const urlLng = parseFloat(params.get('lng') || params.get('focusLng') || '');
      const urlId = params.get('hotspotId') || params.get('focusId') || '';
      if (!isNaN(urlLat) && !isNaN(urlLng)) {
        setTimeout(() => {
          handleFocusHotspotEvent({ lat: urlLat, lng: urlLng, id: urlId });
        }, 400);
      }
    }

    return () => {
      window.removeEventListener('sentinel:focus-hotspot', handleFocusHotspotEvent);
    };
  }, [validMarkers]);

  const handleShare = async (data: any, type: 'hotspot' | 'regular') => {
    let shareText = '';
    
    if (type === 'hotspot') {
      shareText = `🚨 INFORMASI HOTSPOT (TITIK API) 🚨\n\n`;
      shareText += `Status: ${data.validation_status || data.analysis?.status || 'Terdeteksi'}\n`;
      shareText += `Confidence: ${data.system_confidence_score || data.analysis?.system_confidence_score || '-'}%\n`;
      shareText += `Koordinat: ${data.lat?.toFixed(5)}, ${data.lng?.toFixed(5)}\n`;
      shareText += `Radius Area: ± ${Math.round(data.centroid?.radius_meters || 1100)} meter\n`;
      shareText += `Waktu: ${formatTimeRange(
                          data.first_detected,
                          data.last_detected,
                          data.acq_date,
                          data.acq_time
                        )}\n`;
      const jalan = geoLocationData.jalan !== '-' && !geoLocationData.isLoading ? geoLocationData.jalan : (data.jalan || '-');
      const desa = geoLocationData.desa !== '-' && !geoLocationData.isLoading ? geoLocationData.desa : (data.desa || '-');
      const kecamatan = geoLocationData.kecamatan !== '-' && !geoLocationData.isLoading ? geoLocationData.kecamatan : (data.kecamatan || '-');
      const kab = geoLocationData.kabupaten !== '-' && !geoLocationData.isLoading ? geoLocationData.kabupaten : (data.kabupaten || 'Kutai Kartanegara');
      shareText += `Lokasi: ${jalan !== '-' ? `Jl. ${jalan}, ` : ''}Desa ${desa}, Kec. ${kecamatan}, ${kab}\n\n`;
      if (data.source_detections && data.source_detections.length > 0) {
        shareText += `Terdeteksi oleh ${data.source_detections.length} satelit.`;
      } else {
        shareText += `Sumber: ${data.satellite || 'Satelit NASA'} ${data.instrument ? `(${data.instrument})` : ''}`;
      }
    } else {
      shareText = `📍 INFORMASI ${data.subType?.toUpperCase() || 'LOKASI'} 📍\n\n`;
      shareText += `Nama: ${data.name}\n`;
      shareText += `Kategori: ${data.subType}\n`;
      shareText += `Koordinat: ${data.lat?.toFixed(5)}, ${data.lng?.toFixed(5)}\n`;
      if (data.location) {
        shareText += `Lokasi: ${data.location}\n`;
      }
    }
    
    shareText += `\n\nDibagikan dari Sistem Peta Karhutla Reskukar`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: type === 'hotspot' ? 'Info Hotspot' : 'Info Lokasi',
          text: shareText,
        });
      } else {
        await navigator.clipboard.writeText(shareText);
        toast({
          title: 'Tersalin',
          description: 'Informasi berhasil disalin ke clipboard',
        });
      }
    } catch (error) {
      console.log('Error sharing:', error);
    }
  };

  const handleGetDirections = (lat: number, lng: number) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const url = `https://www.google.com/maps/dir/?api=1&origin=${latitude},${longitude}&destination=${lat},${lng}`;
          window.open(url, '_blank');
        },
        error => {
          console.warn(`Geolocation error for directions: ${error.message} (Code: ${error.code})`);
          toast({
            variant: 'destructive',
            title: 'Lokasi Tidak Ditemukan',
            description: `Tidak dapat mengambil lokasi Anda saat ini untuk membuat rute. (${error.message})`,
          });
          // Fallback to destination only
          const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
          window.open(url, '_blank');
        },
        { enableHighAccuracy: true, maximumAge: 0 }
      );
    } else {
      // Fallback for browsers without geolocation
      const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
      window.open(url, '_blank');
    }
  };


  const isMarkerVisible = useCallback((m: MarkerData) => {
    if (!isHotspotMarker(m)) return true;
    return showRealtime;
  }, [showRealtime, isHotspotMarker]);

  const selectedMarker = useMemo(() => {
    const marker = validMarkers.find(m => m.id === selectedMarkerId);
    if (marker && isMarkerVisible(marker)) return marker;
    return null;
  }, [validMarkers, selectedMarkerId, isMarkerVisible]);

  const currentCenter = center || KUTAI_KARTANEGARA_CENTER;
  const currentZoom = zoom || 8;

  const hotspotMarkers = useMemo(() => {
    if (!showRealtime) return [];
    return enhancedMarkers.filter(m => {
      if (!isHotspotMarker(m) || !isMarkerVisible(m)) return false;

      // Exclude markers from other provinces or outside Kukar & Kaltim vicinity
      const prov = ((m as any).provinsi || '').toLowerCase();
      if (prov && prov !== '-' && !prov.includes('kalimantan timur') && !prov.includes('kaltim')) {
        return false;
      }
      const lat = m.lat ?? (m as any).latitude;
      const lng = m.lng ?? (m as any).longitude;
      if (lat != null && lng != null) {
        if (lat < -1.40 || lat > 1.25 || lng < 115.30 || lng > 117.85) {
          return false;
        }
      }

      const score = m.system_confidence_score || m.confidenceScore || 0;
      
      // Filter by single active confidence (Google Wildfires is NOT filtered here as it has its own independent layer toggle!)
      if (activeConfidenceFilter === 'high') {
        if (score < 90) return false;
      } else if (activeConfidenceFilter === 'medium') {
        if (score < 50 || score >= 90) return false;
      } else if (activeConfidenceFilter === 'low') {
        if (score >= 50) return false;
      }
      
      return true;
    });
  }, [enhancedMarkers, showRealtime, isHotspotMarker, isMarkerVisible, activeConfidenceFilter]);

  const regularMarkers = useMemo(() => {
    return enhancedMarkers.filter(m => !isHotspotMarker(m));
  }, [enhancedMarkers, isHotspotMarker]);

  if (mapEngine === 'osm' || !apiKey) {
    return (
      <Card className="h-full relative overflow-hidden">
        <LeafletGisMap
          markers={regularMarkers}
          selectedMarkerId={selectedMarkerId}
          onMarkerClick={onMarkerClick}
          center={internalCenter}
          zoom={internalZoom}
          showProtectedArea={showProtectedArea}
          showWiup={showWiup}
          wiupGeoJson={wiupGeoJson}
          wiupFitBoundsKey={wiupFitBoundsKey}
          filteredWiupIds={filteredWiupIds}
          selectedFeatureId={selectedFeatureId}
          onFeatureSelect={onFeatureSelect}
          filterProvinsi={filterProvinsi}
          filterKabupaten={filterKabupaten}
          filterJenisIzin={filterJenisIzin}
          filterKomoditas={filterKomoditas}
          showHgu={showHgu}
          hguFilters={hguFilters}
          selectedHguId={selectedHguId}
          onHguSelect={onHguSelect}
          onSwitchToGoogle={apiKey ? () => setMapEngine('google') : undefined}
        />
        {!showProtectedArea && !showRealtime && !hideLegend && (
          <SectorLegend markers={regularMarkers} />
        )}
      </Card>
    );
  }

  return (
    <Card className="h-full relative" ref={googleContainerRef}>
      <div className="absolute top-3 right-3 z-20 pointer-events-auto">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setMapEngine('osm')}
          className="h-7 px-2.5 text-[11px] gap-1.5 bg-background/85 backdrop-blur-md border-border/60 shadow-md"
          title="Gunakan Peta OSM/Satelit (bebas kuota & watermark)"
        >
          <MapIcon className="h-3.5 w-3.5 text-emerald-500" />
          <span>Pakai Peta OSM/Satelit</span>
        </Button>
      </div>
      <APIProvider apiKey={apiKey}>
        <style dangerouslySetInnerHTML={{__html: `
          .gm-style .gm-style-iw-c {
            background-color: #0f172a !important; /* slate-900 */
            border-radius: 0.75rem !important;
            color: #f8fafc !important; /* slate-50 */
          }
          .gm-style .gm-style-iw-tc::after {
            background: #0f172a !important;
          }
          .gm-style-iw-d {
            overflow: auto !important;
          }
          /* Invert the close button (X) to be visible on black */
          .gm-style .gm-ui-hover-effect {
            filter: invert(1);
            top: 4px !important;
            right: 4px !important;
          }
          /* Fix any tables inside KMZ popup */
          .gm-style-iw-d table {
            color: #f8fafc !important;
          }
        `}} />
        <Map
          defaultCenter={KUTAI_KARTANEGARA_CENTER}
          defaultZoom={8}
          gestureHandling={isPanLocked ? 'none' : 'greedy'}
          disableDefaultUI={true}
          mapId={'9fb983ff186ad4fab6235a86'}
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl={false}
        >
          <MapControl center={internalCenter} zoom={internalZoom} />
          
          <ProtectedAreaLayer visible={showProtectedArea} opacity={0.65} />
          <WiupLayer
            visible={showWiup}
            geojsonData={wiupGeoJson}
            fitBoundsKey={wiupFitBoundsKey}
            filteredIds={filteredWiupIds}
            selectedFeatureId={selectedFeatureId}
            onFeatureSelect={onFeatureSelect}
            filterProvinsi={filterProvinsi}
            filterKabupaten={filterKabupaten}
            filterJenisIzin={filterJenisIzin}
            filterKomoditas={filterKomoditas}
          />

          <GoogleWildfireLayer
            visible={showGoogleWildfires}
            selectedWildfireId={selectedGoogleWildfire?.id}
            onWildfireClick={(wf) => {
              setSelectedGoogleWildfire(wf);
              setSelectedHotspot(null);
            }}
            onDataLoaded={handleGoogleWildfiresLoaded}
          />

          {hotspotsData.length > 0 && <HeatmapLayer data={hotspotsData} />}

          <ClusteredHotspotMarkers 
            markers={hotspotMarkers} 
            selectedMarkerId={selectedHotspot?.id || null} 
            onMarkerClick={handleMarkerClick} 
          />

          <ClusteredRegularMarkers
            markers={regularMarkers}
            selectedMarkerId={selectedMarkerId}
            onMarkerClick={handleMarkerClick}
          />

          {/* Client-side Geocoding for selected hotspot */}
          {selectedHotspot && !geoCache.current[`${selectedHotspot.lat?.toFixed(4)}_${selectedHotspot.lng?.toFixed(4)}`] && (
            <HotspotGeocoder
              lat={selectedHotspot.lat!}
              lng={selectedHotspot.lng!}
              onResult={(res) => {
                const cacheKey = `${selectedHotspot.lat?.toFixed(4)}_${selectedHotspot.lng?.toFixed(4)}`;
                if (res) {
                  geoCache.current[cacheKey] = res;
                  setGeoLocationData({ ...res, isLoading: false });
                } else {
                  const fallback = {
                    jalan: selectedHotspot.jalan || '-',
                    desa: selectedHotspot.desa || '-',
                    kecamatan: selectedHotspot.kecamatan || '-',
                    kabupaten: selectedHotspot.kabupaten || 'Kutai Kartanegara',
                    provinsi: selectedHotspot.provinsi || 'Kalimantan Timur',
                  };
                  geoCache.current[cacheKey] = fallback;
                  setGeoLocationData({ ...fallback, isLoading: false });
                }
              }}
            />
          )}

          {/* Standalone Google Wildfires InfoWindow popup */}
          {selectedGoogleWildfire && (
            <InfoWindow
              position={{ lat: selectedGoogleWildfire.latitude, lng: selectedGoogleWildfire.longitude }}
              pixelOffset={[0, -40]}
              onCloseClick={() => setSelectedGoogleWildfire(null)}
            >
              <div className="p-3.5 w-80 sm:w-96 text-white bg-slate-900 rounded-xl shadow-2xl border border-orange-500/80">
                <div className="flex items-center justify-between border-b border-slate-700 pb-2 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-full bg-orange-500/20 border border-orange-500/50 text-orange-400">
                      <Flame className="w-4 h-4 fill-current animate-pulse" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Google Maps Wildfire</h4>
                      <p className="text-[10px] text-orange-300">Crisis Layer • Realtime Perimeter</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-orange-600 text-white">
                    OVERLAY GOOGLE
                  </span>
                </div>
                <div className="space-y-1.5 text-xs text-slate-200 bg-slate-800/90 p-2.5 rounded-lg border border-slate-700">
                  <p><strong className="text-white font-semibold">Koordinat:</strong> {selectedGoogleWildfire.latitude.toFixed(5)}, {selectedGoogleWildfire.longitude.toFixed(5)}</p>
                  <p><strong className="text-white font-semibold">Platform Satelit:</strong> {selectedGoogleWildfire.satellite || 'VIIRS / MODIS'}</p>
                  {selectedGoogleWildfire.frp != null && (
                    <p><strong className="text-white font-semibold">Total FRP:</strong> {selectedGoogleWildfire.frp} MW</p>
                  )}
                  {selectedGoogleWildfire.brightness != null && (
                    <p><strong className="text-white font-semibold">Kecerahan Termal:</strong> {selectedGoogleWildfire.brightness} K</p>
                  )}
                  <p><strong className="text-white font-semibold">Waktu Observasi:</strong> {formatToWITA(selectedGoogleWildfire.acq_date || '', selectedGoogleWildfire.acq_time || '')}</p>
                </div>
                <div className="flex gap-2 mt-2.5">
                  <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 h-7 border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white font-medium text-xs"
                      onClick={() => handleGetDirections(selectedGoogleWildfire.latitude, selectedGoogleWildfire.longitude)}
                  >
                      <Navigation className="mr-1.5 h-3 w-3 text-sky-400"/>
                      Rute Peta
                  </Button>
                </div>
                <p className="mt-2 text-[10px] text-amber-300/90 italic">
                  * Lapisan pemantauan krisis kebakaran hutan Google Maps (Overlay Independen).
                </p>
              </div>
            </InfoWindow>
          )}

          {/* Hotspot InfoWindow popup (managed internally) */}
          {selectedHotspot && (
            <InfoWindow
              position={{lat: selectedHotspot.lat!, lng: selectedHotspot.lng!}}
              pixelOffset={[0, -50]}
              onCloseClick={() => setSelectedHotspot(null)}
            >
              <div className="p-4 w-84 sm:w-[420px] text-white bg-slate-900 rounded-xl shadow-2xl border border-slate-700">
                <h4 className="font-bold text-base text-white flex flex-col gap-1.5 border-b border-slate-700 pb-2.5 mb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-full bg-red-500/20 border border-red-500/40 text-red-400">
                        <Flame className="h-4 w-4 fill-current animate-pulse text-amber-400" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-white tracking-wide">
                          {selectedHotspot.insideIup ? 'Peringatan Karhutla Konsesi' : 'Peringatan Karhutla'}
                        </span>
                        <span className="text-[10px] font-medium text-amber-400/90">Google Maps • Multi-Sensor Realtime</span>
                      </div>
                    </div>
                    <span className="text-xs font-normal text-slate-300 text-right">
                      {selectedHotspot.acq_date ? formatToWITA(selectedHotspot.acq_date, selectedHotspot.acq_time) : formatTimeRange(
                        (selectedHotspot as any).first_detected,
                        (selectedHotspot as any).last_detected,
                        selectedHotspot.acq_date,
                        selectedHotspot.acq_time
                      )}
                    </span>
                  </div>
                  {selectedHotspot.system_confidence_score != null && (
                    <div className="flex items-center gap-2 mt-1">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-xs font-black shadow-sm",
                        selectedHotspot.system_confidence_score >= 90 ? "bg-red-600 text-white border border-red-400/80" :
                        selectedHotspot.system_confidence_score >= 50 ? "bg-orange-600 text-white border border-orange-400/80" :
                        "bg-yellow-600 text-white border border-yellow-400/80"
                      )}>
                        Validitas: {selectedHotspot.system_confidence_score}%
                      </span>
                      <span className="text-xs font-semibold text-slate-200 truncate">
                        {selectedHotspot.statusLabel || selectedHotspot.validation_status || (selectedHotspot.system_confidence_score >= 90 ? 'HIGH / VERIFIED HOTSPOT' : 'MODERATE CONFIDENCE')}
                      </span>
                    </div>
                  )}
                </h4>

                {/* Prominent Dual Validation Badge (NASA Satellite + Google Wildfires) */}
                {(selectedHotspot.isDualValidated || (selectedHotspot.dualValidationInfo && selectedHotspot.system_confidence_score === 100)) && (
                  <div className="mb-3 p-2.5 rounded-xl bg-gradient-to-r from-emerald-950/95 via-slate-900/95 to-slate-900/95 border-2 border-emerald-500/90 text-white shadow-xl flex items-start gap-2.5">
                    <div className="p-1 rounded-lg bg-emerald-500/20 text-emerald-400 mt-0.5 shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 font-black text-xs text-emerald-300 tracking-wide">
                        <span>TERKONFIRMASI 100% API AKTIF (DUAL-VALIDATED)</span>
                      </div>
                      <p className="text-[10px] text-slate-200 mt-0.5 leading-snug">
                        Titik api ini telah <strong>dipastikan 100% sebagai kobaran api aktif</strong> karena terdeteksi secara bersamaan oleh <strong>Sensor Satelit NASA</strong> dan <strong>Google Wildfires Crisis Layer</strong> pada titik koordinat yang sama.
                      </p>
                    </div>
                  </div>
                )}
                
                {/* Detailed Concession Warning Section (HGU / IUP) */}
                {selectedHotspot.insideIup && (
                  <div className="mb-3 p-3 rounded-xl bg-gradient-to-br from-red-950/95 to-slate-900/95 border-2 border-red-500/80 text-white shadow-xl">
                    <div className="flex items-center justify-between gap-1.5 border-b border-red-800/70 pb-2 mb-2">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-red-300 tracking-wide uppercase">
                        <AlertTriangle className="w-4 h-4 text-red-400 animate-pulse shrink-0" />
                        <span>Kawasan Konsesi Berizin</span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-black bg-red-600/90 text-white border border-red-400">
                        {selectedHotspot.concessionType === 'HGU' ? 'HGU PERKEBUNAN' : 'IUP PERTAMBANGAN'}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-slate-400 text-[11px]">Nama Perusahaan:</span>
                        <span className="font-bold text-amber-300 text-right text-xs">
                          {selectedHotspot.iupName || 'Konsesi Berizin'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-400 text-[11px]">Komoditas Izin:</span>
                        <span className="font-semibold text-slate-200 text-right text-[11px]">
                          {selectedHotspot.iupKomoditas || '-'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-400 text-[11px]">Status Legalitas:</span>
                        <span className="font-semibold text-slate-200 text-right text-[11px]">
                          {selectedHotspot.iupTahapan || 'Aktif Berizin'}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-red-900/60 mt-1.5 text-[10px] text-amber-200/90 leading-relaxed bg-red-950/40 p-2 rounded-lg border border-red-800/40">
                        <p className="font-semibold text-red-300 mb-0.5">⚠️ Catatan Penyelidikan Unit Tipidter Sat Reskrim:</p>
                        <p>Pemegang izin memiliki tanggung jawab hukum mutlak atas karhutla di areal konsesi (UU No. 39/2014 & UU Kehutanan). Wajib menyiagakan regu damkar (KTPA), menara pantau, & embung air.</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Hotspot Full Telemetry Section */}
                <div className="text-xs space-y-2 bg-slate-800/90 p-3 rounded-lg border border-slate-700 text-white max-h-[42vh] overflow-y-auto">
                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-900/60 p-2 rounded-lg border border-slate-700/60">
                    <div>
                      <span className="text-slate-400 block">Koordinat Geodesi:</span>
                      <strong className="text-slate-100">{selectedHotspot.lat?.toFixed(5) ?? '-'}, {selectedHotspot.lng?.toFixed(5) ?? '-'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Radius Sebaran Api:</span>
                      <strong className="text-amber-300">± {selectedHotspot.centroid?.radius_meters ? Math.round(selectedHotspot.centroid.radius_meters) : 1100} meter</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Energi Termal (FRP):</span>
                      <strong className="text-orange-400">{selectedHotspot.total_frp_mw || (selectedHotspot as any).frp || '-'} MW</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Temperatur Maksimal:</span>
                      <strong className="text-red-400">
                        {selectedHotspot.max_brightness_kelvin || (selectedHotspot as any).brightness || '-'} K
                        {selectedHotspot.max_brightness_kelvin || (selectedHotspot as any).brightness ? ` (${Math.round((Number(selectedHotspot.max_brightness_kelvin || (selectedHotspot as any).brightness) - 273.15))}°C)` : ''}
                      </strong>
                    </div>
                  </div>

                  <p className="text-[11px] leading-relaxed"><strong className="text-white font-semibold">Alamat Wilayah:</strong> {geoLocationData.isLoading ? <span className="text-slate-300 italic">Memuat...</span> : (
                    (() => {
                      const displayJalan = geoLocationData.jalan !== '-' ? geoLocationData.jalan : (selectedHotspot.jalan || '-');
                      const displayDesa = geoLocationData.desa !== '-' ? geoLocationData.desa : (selectedHotspot.desa || '-');
                      const displayKec = geoLocationData.kecamatan !== '-' ? geoLocationData.kecamatan : (selectedHotspot.kecamatan || '-');
                      const displayKab = geoLocationData.kabupaten !== '-' ? geoLocationData.kabupaten : (selectedHotspot.kabupaten || 'Kutai Kartanegara');
                      
                      if (displayDesa === '-' && displayKec === '-') {
                         const rawLoc = (geoLocationData as any).fullAddress || selectedHotspot.location;
                         if (rawLoc && !rawLoc.startsWith('Lat:')) {
                            return <>{rawLoc}</>;
                         }
                      }
                      
                      return (
                        <>{displayJalan !== '-' ? `Jl. ${displayJalan}, ` : ''}Desa ${displayDesa}, Kec. {displayKec}, Kab. {displayKab}</>
                      );
                    })()
                  )}</p>
                  
                  {selectedHotspot.source_detections && selectedHotspot.source_detections.length > 0 && (
                    <div className="pt-2 mt-2 border-t border-slate-700">
                      <strong className="text-white font-semibold block mb-1.5 text-[11px]">
                        Sensor Satelit Pengonfirmasi ({selectedHotspot.source_detections.length} pass):
                      </strong>
                      <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                        {selectedHotspot.source_detections.map((sat: any, idx: number) => (
                          <div key={idx} className="bg-slate-900/80 p-2 rounded border border-slate-700/70 text-[11px]">
                            <div className="flex justify-between items-center">
                              <span className="text-orange-300 font-bold">{sat.platform || sat.satellite} ({sat.resolution || '375m'})</span>
                              <span className="text-slate-300 text-[10px]">{formatToWITA(sat.acq_time.split(' ')[0], sat.acq_time.split(' ')[1])}</span>
                            </div>
                            <div className="flex gap-2.5 mt-1 text-[10px] text-slate-400">
                              {sat.frp != null && <span>FRP: <strong className="text-slate-200">{sat.frp} MW</strong></span>}
                              {sat.brightness != null && <span>Temp: <strong className="text-slate-200">{sat.brightness}K</strong></span>}
                              <span>Conf: <strong className="text-slate-200">{sat.confidence}</strong></span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Detail Waktu Observasi & Pengolahan Sistem */}
                  <div className="pt-2 mt-2 border-t border-slate-700 bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/70 space-y-1 text-[11px]">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-center gap-1 text-slate-400 font-medium">
                        <Satellite className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span>Observasi Satelit:</span>
                      </span>
                      <span className="font-semibold text-slate-200 text-right">
                        {selectedHotspot.acq_date
                          ? formatToWITA(selectedHotspot.acq_date, selectedHotspot.acq_time)
                          : formatTimeRange(
                              (selectedHotspot as any).first_detected,
                              (selectedHotspot as any).last_detected,
                              selectedHotspot.acq_date,
                              selectedHotspot.acq_time
                            )}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-center gap-1 text-amber-400 font-medium">
                        <Cpu className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>Diolah Sistem (WITA):</span>
                      </span>
                      <span className="font-bold text-amber-300 text-right">
                        {formatIsoToWITA(
                          selectedHotspot.createdAt ||
                            selectedHotspot.syncedAt ||
                            selectedHotspot.analysis?.last_updated_at ||
                            (selectedHotspot as any).last_updated ||
                            (selectedHotspot as any).first_detected
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 mt-3">
                  <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 h-8 border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white font-medium text-xs"
                      onClick={() => handleGetDirections(selectedHotspot.lat!, selectedHotspot.lng!)}
                  >
                      <Navigation className="mr-1.5 h-3.5 w-3.5 text-sky-400"/>
                      Rute Peta
                  </Button>
                  <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 h-8 border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white font-medium text-xs"
                      onClick={() => handleShare(selectedHotspot, 'hotspot')}
                  >
                      <Share2 className="mr-1.5 h-3.5 w-3.5 text-emerald-400"/>
                      Bagikan Info
                  </Button>
                </div>
              </div>
            </InfoWindow>
          )}

          {/* Non-hotspot InfoWindow popup (managed by dashboard sidebar) */}
          {selectedMarker && !isHotspotMarker(selectedMarker) && (
            <InfoWindow
              position={{lat: selectedMarker.lat!, lng: selectedMarker.lng!}}
              pixelOffset={[0, -50]}
              onCloseClick={() =>
                onMarkerClick && onMarkerClick(selectedMarker.id)
              }
            >
              <div className="p-4 w-80 sm:w-96 text-white bg-slate-900 rounded-xl">
                <div className="border-b border-slate-700 pb-2 mb-2">
                  <h4 className="font-bold text-base truncate text-white">{selectedMarker.name}</h4>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {selectedMarker.subType}
                  </span>
                </div>
                <div className="text-xs space-y-1.5 bg-slate-800/90 p-3 rounded-lg border border-slate-700 text-white">
                  {selectedMarker.location && (
                    <p><strong className="text-white font-semibold">Lokasi Detil:</strong> {selectedMarker.location}</p>
                  )}
                  <p><strong className="text-white font-semibold">Koordinat Lat/Lng:</strong> {selectedMarker.lat?.toFixed(5)}, {selectedMarker.lng?.toFixed(5)}</p>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 h-8 border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white font-medium"
                      onClick={() => handleGetDirections(selectedMarker.lat!, selectedMarker.lng!)}
                  >
                      <Navigation className="mr-2 h-3.5 w-3.5 text-sky-400"/>
                      Rute
                  </Button>
                  <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 h-8 border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white font-medium"
                      onClick={() => handleShare(selectedMarker, 'regular')}
                  >
                      <Share2 className="mr-2 h-3.5 w-3.5 text-emerald-400"/>
                      Bagikan
                  </Button>
                </div>
              </div>
            </InfoWindow>
          )}
          <CustomRightMapControls isPanLocked={isPanLocked} onTogglePan={() => setIsPanLocked(!isPanLocked)} />
        </Map>
        {!showProtectedArea && !showRealtime && !hideLegend && (
          <SectorLegend markers={regularMarkers} />
        )}
      </APIProvider>
    </Card>
  );

}

const HotspotGeocoder = ({ lat, lng, onResult }: { lat: number, lng: number, onResult: (res: any) => void }) => {
  const geocodingLibrary = useMapsLibrary('geocoding');
  
  useEffect(() => {
    if (!geocodingLibrary || lat == null || lng == null) return;
    
    const geocoder = new geocodingLibrary.Geocoder();
    geocoder.geocode({ location: { lat, lng }, language: 'id' }, (results, status) => {
      if (status === 'OK' && results && results.length > 0) {
        const result = results[0];
        let jalan = '-', desa = '-', kecamatan = '-', kabupaten = '-', provinsi = '-';
        for (const component of result.address_components) {
            const types = component.types;
            if (types.includes('route')) jalan = component.long_name;
            if (types.includes('administrative_area_level_4') || types.includes('locality') || types.includes('sublocality_level_1') || types.includes('sublocality')) {
                desa = component.long_name;
            }
            if (types.includes('administrative_area_level_3')) kecamatan = component.long_name;
            if (types.includes('administrative_area_level_2')) kabupaten = component.long_name;
            if (types.includes('administrative_area_level_1')) provinsi = component.long_name;
        }
        onResult({ jalan, desa, kecamatan, kabupaten, provinsi, fullAddress: result.formatted_address });
      } else {
        onResult(null);
      }
    });
  }, [geocodingLibrary, lat, lng, onResult]);
  
  return null;
};
