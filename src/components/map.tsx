'use client';

import { GOOGLE_MAPS_API_KEY } from '@/firebase/config';

import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { cachedFetch } from '@/lib/data-cache';
import { useCookieState } from '@/lib/cookie-utils';

type GeoLocationData = {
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
import { MarkerClusterer, SuperClusterAlgorithm } from '@googlemaps/markerclusterer';
import {Card, CardContent} from './ui/card';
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
} from 'lucide-react';
import {Button} from './ui/button';
import {useToast} from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { KmlLayer } from './kml-layer';
import { FirmsWmsLayer } from './wms-layer';
import { FirmsWfsLayer } from './wfs-layer';

type MarkerData = {
  id: string;
  lat?: number;
  lng?: number;
  name: string;
  subType: string;
  location?: string;
  desa?: string;
  kecamatan?: string;
  kabupaten?: string;
  provinsi?: string;
  brightness?: number | null;
  confidence?: string;
  acq_date?: string;
  acq_time?: string;
  satellite?: string;
  instrument?: string;
  frp?: number | null;
  daynight?: string;
};

type MapComponentProps = {
  markers?: MarkerData[];
  selectedMarkerId?: string | null;
  onMarkerClick?: (id: string) => void;
  center?: {lat: number; lng: number};
  zoom?: number;
  kmlUrls?: string[];
  showKml?: boolean;
  showWms?: boolean;
  showWfs?: boolean;
  wmsLayers?: string;
  wmsOpacity?: number;
  showRealtime?: boolean;
};



const KUTAI_KARTANEGARA_CENTER = {lat: -0.444, lng: 116.992};

function CustomRightMapControls() {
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
          console.error('Error getting location:', error);
          toast({
            variant: 'destructive',
            title: 'Gagal Mendapatkan Lokasi',
            description: 'Pastikan layanan lokasi aktif dan diizinkan.',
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

function MapLegend({ 
  showKml, 
  showWms,
  showWfs,
  showRealtime, 
  realtimeCount = 0, 
  highConfidenceCount = 0,
  mediumConfidenceCount = 0,
  lowConfidenceCount = 0,
}: { 
  showKml?: boolean; 
  showWms?: boolean;
  showWfs?: boolean;
  showRealtime?: boolean; 
  realtimeCount?: number; 
  highConfidenceCount?: number;
  mediumConfidenceCount?: number;
  lowConfidenceCount?: number;
}) {
  const [isCollapsed, setIsCollapsed] = useCookieState<boolean>('app_map_legend_minimized', false);

  if (!showKml && !showWms && !showWfs && !showRealtime) return null;

  if (isCollapsed) {
    return (
      <button
        onClick={() => setIsCollapsed(false)}
        className="absolute bottom-4 left-3 z-10 bg-background/85 hover:bg-background backdrop-blur-md transition-all duration-200 rounded-lg shadow-md border border-border/60 px-3 py-2 pointer-events-auto flex items-center gap-2 text-xs font-semibold text-foreground hover:border-accent"
        title="Buka / Tampilkan Legenda Peta"
      >
        <Flame className="w-4 h-4 text-orange-500" />
        <span>Legenda Hotspot</span>
        <Maximize2 className="w-3.5 h-3.5 text-muted-foreground ml-1" />
      </button>
    );
  }

  return (
    <div className="absolute bottom-4 left-3 z-10 bg-background/80 backdrop-blur-md hover:bg-background/95 transition-all duration-300 rounded-lg shadow-lg border border-border/60 p-2 sm:p-3 max-w-[200px] xs:max-w-[240px] sm:max-w-[280px] max-h-[35vh] sm:max-h-[220px] overflow-y-auto pointer-events-auto">
      <div className="flex items-center justify-between gap-1 mb-2 pb-1 border-b border-border/40">
        <h4 className="text-[10px] sm:text-[11px] font-semibold flex items-center gap-1.5 uppercase tracking-wider text-muted-foreground truncate">
          <Flame className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" /> Legenda Hotspot NASA
        </h4>
        <button
          onClick={() => setIsCollapsed(true)}
          className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted/60 transition-colors flex-shrink-0 flex items-center gap-1 text-[10px]"
          title="Minimize Legenda Peta"
        >
          <Minimize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {showWms && (
        <div className="mb-2.5 pb-2 border-b border-border/50">
          <p className="text-[9px] sm:text-[10px] text-muted-foreground font-medium mb-1">
            Satelit FIRMS WMS Overlay
          </p>
          <div className="flex items-start gap-1.5">
            <div className="w-5 h-5 rounded bg-gradient-to-r from-yellow-500 via-orange-500 to-red-600 border border-orange-400 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm" />
            <p className="text-[9px] sm:text-[10px] leading-tight text-muted-foreground">
              Thermal anomaly WMS layer (VIIRS SNPP, NOAA-20 & MODIS).
            </p>
          </div>
        </div>
      )}

      {showWfs && (
        <div className="mb-2.5 pb-2 border-b border-border/50">
          <p className="text-[9px] sm:text-[10px] text-muted-foreground font-medium mb-1">
            FIRMS WFS (Web Feature Services)
          </p>
          <div className="flex items-start gap-1.5">
            <div className="w-5 h-5 rounded bg-blue-500/20 border border-blue-400 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
              <Flame className="w-3 h-3 text-orange-400" />
            </div>
            <p className="text-[9px] sm:text-[10px] leading-tight text-muted-foreground">
              Real-time WFS vector features (SouthEast Asia).
            </p>
          </div>
        </div>
      )}
      
      {showRealtime && (
        <div className={cn("mb-2.5 pb-2", showKml && "border-b border-border/50")}>
          <p className="text-[9px] sm:text-[10px] text-muted-foreground font-medium mb-1.5">
            Titik Satelit Real-time ({realtimeCount} titik)
          </p>
          <div className="space-y-1.5">
            <div className="flex items-start gap-1.5">
              <div className="w-5 h-5 rounded-full bg-red-50 border-red-300 border shadow-md flex items-center justify-center flex-shrink-0 mt-0.5">
                <Flame className="w-3 h-3 text-red-500 animate-pulse" />
              </div>
              <p className="text-[9px] sm:text-[10px] leading-tight text-muted-foreground">
                <strong className="text-foreground">Tinggi (Merah):</strong> {highConfidenceCount} titik.
              </p>
            </div>
            <div className="flex items-start gap-1.5">
              <div className="w-5 h-5 rounded-full bg-yellow-50 border-yellow-300 border shadow-sm flex items-center justify-center flex-shrink-0 mt-0.5">
                <Flame className="w-3 h-3 text-yellow-500" />
              </div>
              <p className="text-[9px] sm:text-[10px] leading-tight text-muted-foreground">
                <strong className="text-foreground">Sedang (Kuning):</strong> {mediumConfidenceCount} titik.
              </p>
            </div>
            <div className="flex items-start gap-1.5">
              <div className="w-5 h-5 rounded-full bg-emerald-50 border-emerald-300 border shadow-sm flex items-center justify-center flex-shrink-0 mt-0.5">
                <Flame className="w-3 h-3 text-emerald-500" />
              </div>
              <p className="text-[9px] sm:text-[10px] leading-tight text-muted-foreground">
                <strong className="text-foreground">Rendah (Hijau):</strong> {lowConfidenceCount} titik.
              </p>
            </div>
          </div>
        </div>
      )}

      {showKml && (
        <div>
          <p className="text-[9px] sm:text-[10px] text-muted-foreground font-medium mb-1">
            Data Historis (KMZ)
          </p>
          <div className="flex items-start gap-1.5">
            <div className="w-5 h-5 rounded-md bg-orange-100/50 border border-orange-300 flex items-center justify-center flex-shrink-0 mt-0.5">
              <MapIcon className="w-3 h-3 text-orange-600" />
            </div>
            <p className="text-[9px] sm:text-[10px] leading-tight text-muted-foreground">
              Area deteksi kebakaran LANCE MODIS.
            </p>
          </div>
        </div>
      )}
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

const ClusteredHotspotMarkers = ({ 
  markers, 
  selectedMarkerId, 
  onMarkerClick 
}: { 
  markers: MarkerData[]; 
  selectedMarkerId?: string | null; 
  onMarkerClick?: (id: string) => void;
}) => {
  const map = useMap();
  const [clusterer, setClusterer] = useState<MarkerClusterer | null>(null);
  const markersRef = useRef<{[key: string]: google.maps.marker.AdvancedMarkerElement}>({});

  useEffect(() => {
    if (!map) return;
    const renderer = {
      render: ({ count, position }: { count: number; position: google.maps.LatLng }) => {
        const color = count > 100 ? 'rgba(239, 68, 68, 0.2)' : count > 70 ? 'rgba(249, 115, 22, 0.2)' : 'rgba(234, 179, 8, 0.2)';
        const div = document.createElement('div');
        div.className = 'flex items-center justify-center rounded-full text-white/60 font-bold text-xs shadow-sm border border-white/20 transition-transform hover:scale-110';
        div.style.backgroundColor = color;
        div.style.width = count > 100 ? '36px' : count > 70 ? '32px' : '28px';
        div.style.height = count > 100 ? '36px' : count > 70 ? '32px' : '28px';
        div.innerText = String(count);

        return new google.maps.marker.AdvancedMarkerElement({
          position,
          content: div,
          zIndex: 1000 + count,
        });
      }
    };
    // Only cluster when 50+ points are very close together
    const algorithm = new SuperClusterAlgorithm({ minPoints: 50, radius: 80 });
    const newClusterer = new MarkerClusterer({ map, renderer, algorithm });
    setClusterer(newClusterer);
    return () => {
      newClusterer.clearMarkers();
    };
  }, [map]);

  const setMarkerRef = useCallback((marker: google.maps.marker.AdvancedMarkerElement | null, key: string) => {
    if (marker) {
      markersRef.current[key] = marker;
    } else {
      delete markersRef.current[key];
    }
  }, []);

  useEffect(() => {
    if (!clusterer) return;
    const timer = setTimeout(() => {
      clusterer.clearMarkers(true);
      const activeMarkers = markers
        .map(m => markersRef.current[m.id])
        .filter((m): m is google.maps.marker.AdvancedMarkerElement => m != null);
      if (activeMarkers.length > 0) {
        clusterer.addMarkers(activeMarkers, true);
      }
      clusterer.render();
    }, 0);
    return () => clearTimeout(timer);
  }, [clusterer, markers]);

  return (
    <>
      {markers.map(marker => (
        <AdvancedMarker
          key={marker.id}
          position={{lat: marker.lat!, lng: marker.lng!}}
          clickable={true}
          onClick={() => onMarkerClick && onMarkerClick(marker.id)}
          ref={m => setMarkerRef(m, marker.id)}
        >
          <CustomMarkerIcon subType={marker.subType} isSelected={selectedMarkerId === marker.id} />
        </AdvancedMarker>
      ))}
    </>
  );
};

const getCategoryStyle = (subType: string, isSelected: boolean) => {
  const st = (subType || "").toLowerCase();
  
  // Hotspots
  if (st.includes('confidence')) {
    const isHigh = st.includes('high') || st.includes(': h');
    const isLow = st.includes('low') || st.includes(': l');

    if (isHigh) {
      return {
        icon: <Flame className="h-3.5 w-3.5 text-red-500 animate-pulse" />,
        className: isSelected 
          ? 'w-8 h-8 bg-red-100/90 text-red-600 border-red-500 shadow-lg z-50 ring-2 ring-red-400 opacity-90' 
          : 'w-6 h-6 bg-red-50/70 border-red-300/80 shadow-md hover:scale-110 opacity-70'
      };
    }
    if (isLow) {
      return {
        icon: <Flame className="h-3.5 w-3.5 text-emerald-500" />,
        className: isSelected 
          ? 'w-8 h-8 bg-emerald-100/90 text-emerald-600 border-emerald-500 shadow-lg z-50 ring-2 ring-emerald-400 opacity-90' 
          : 'w-6 h-6 bg-emerald-50/70 border-emerald-300/80 shadow-sm hover:scale-110 opacity-70'
      };
    }
    // Medium / Nominal (Kuning)
    return {
      icon: <Flame className="h-3.5 w-3.5 text-yellow-500" />,
      className: isSelected 
        ? 'w-8 h-8 bg-yellow-100/90 text-yellow-600 border-yellow-500 shadow-lg z-50 ring-2 ring-yellow-400 opacity-90' 
        : 'w-6 h-6 bg-yellow-50/70 border-yellow-300/80 shadow-sm hover:scale-110 opacity-70'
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

const CustomMarkerIcon = ({ subType, isSelected }: { subType: string, isSelected: boolean }) => {
  const style = getCategoryStyle(subType, isSelected);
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
  kmlUrls,
  showKml = false,
  showWms = false,
  showWfs = false,
  wmsLayers,
  wmsOpacity = 0.85,
  showRealtime = false,
}: MapComponentProps) {
  // Internal state for hotspot InfoWindow popup (independent from dashboard sidebar)
  const [selectedHotspot, setSelectedHotspot] = useState<MarkerData | null>(null);
  // Reverse geocoding data for selected hotspot
  const [geoLocationData, setGeoLocationData] = useState<GeoLocationData>({
    desa: '-', kecamatan: '-', kabupaten: '-', provinsi: '-', isLoading: false,
  });
  // Cache for reverse geocode results to avoid refetching
  const geoCache = useRef<Record<string, Omit<GeoLocationData, 'isLoading'>>>({});

  // Fetch reverse geocoding data when a hotspot is selected
  useEffect(() => {
    if (!selectedHotspot || selectedHotspot.lat == null || selectedHotspot.lng == null) {
      return;
    }

    const cacheKey = `${selectedHotspot.lat.toFixed(4)}_${selectedHotspot.lng.toFixed(4)}`;
    const cached = geoCache.current[cacheKey];
    if (cached) {
      setGeoLocationData({ ...cached, isLoading: false });
      return;
    }

    // Show loading state immediately
    setGeoLocationData({ desa: '-', kecamatan: '-', kabupaten: '-', provinsi: '-', isLoading: true });

    const controller = new AbortController();
    cachedFetch(`/api/reverse-geocode?lat=${selectedHotspot.lat}&lng=${selectedHotspot.lng}`, {
      signal: controller.signal,
    }, 24 * 60 * 60 * 1000)
      .then(data => {
        const result = {
          desa: data.desa || '-',
          kecamatan: data.kecamatan || '-',
          kabupaten: data.kabupaten || '-',
          provinsi: data.provinsi || '-',
        };
        geoCache.current[cacheKey] = result;
        setGeoLocationData({ ...result, isLoading: false });
      })
      .catch(err => {
        if (err.name !== 'AbortError') {
          setGeoLocationData({ desa: '-', kecamatan: '-', kabupaten: '-', provinsi: '-', isLoading: false });
        }
      });

    return () => controller.abort();
  }, [selectedHotspot]);
  const apiKey = GOOGLE_MAPS_API_KEY;
  const { toast } = useToast();

  const isHotspotMarker = useCallback((m: MarkerData) => {
    const subType = (m.subType || "").toLowerCase();
    const name = (m.name || "").toLowerCase();
    return (m as any).isWfs || (m as any).isHotspot || subType.includes('confidence') || name.includes('titik panas');
  }, []);

  const validMarkers = useMemo(
    () => markers.filter((m: MarkerData) => m.lat != null && m.lng != null),
    [markers]
  );

  const hotspotsData = useMemo(() => {
    if (!showRealtime && !showKml) return [];
    return validMarkers.filter(isHotspotMarker);
  }, [validMarkers, showRealtime, showKml, isHotspotMarker]);

  const highConfidenceData = useMemo(() => {
    return hotspotsData.filter((m: MarkerData) => {
      const conf = (m.confidence || m.subType || "").toLowerCase();
      return conf.includes('high') || conf.includes(': h');
    });
  }, [hotspotsData]);

  const mediumConfidenceData = useMemo(() => {
    return hotspotsData.filter((m: MarkerData) => {
      const conf = (m.confidence || m.subType || "").toLowerCase();
      return conf.includes('medium') || conf.includes('nominal') || conf.includes(': m') || conf.includes(': n');
    });
  }, [hotspotsData]);

  const lowConfidenceData = useMemo(() => {
    return hotspotsData.filter((m: MarkerData) => {
      const conf = (m.confidence || m.subType || "").toLowerCase();
      return conf.includes('low') || conf.includes(': l');
    });
  }, [hotspotsData]);

  // Handle marker clicks: hotspots open popup internally, non-hotspots propagate to dashboard
  const handleMarkerClick = useCallback((markerId: string) => {
    const marker = validMarkers.find(m => m.id === markerId);
    if (!marker) return;

    if (isHotspotMarker(marker)) {
      // Toggle hotspot popup internally
      setSelectedHotspot(prev => prev?.id === markerId ? null : marker);
    } else {
      // Close any open hotspot popup, then propagate to dashboard sidebar
      setSelectedHotspot(null);
      onMarkerClick && onMarkerClick(markerId);
    }
  }, [validMarkers, isHotspotMarker, onMarkerClick]);

  const handleGetDirections = (lat: number, lng: number) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const url = `https://www.google.com/maps/dir/?api=1&origin=${latitude},${longitude}&destination=${lat},${lng}`;
          window.open(url, '_blank');
        },
        () => {
          toast({
            variant: 'destructive',
            title: 'Lokasi Tidak Ditemukan',
            description: 'Tidak dapat mengambil lokasi Anda saat ini untuk membuat rute.',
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


  if (!apiKey) {
    return (
      <Card className="h-full flex flex-col">
        <CardContent className="flex-1 flex flex-col items-center justify-center bg-muted/50 rounded-lg">
          <div className="text-center p-4">
            <MapIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">
              Google Maps API Key tidak ditemukan.
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Mohon konfigurasikan NEXT_PUBLIC_GOOGLE_MAPS_API_KEY di file .env
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const isMarkerVisible = useCallback((m: MarkerData) => {
    if (!isHotspotMarker(m)) return true;
    const hasKmz = (m as any).hasKmz ?? ((m.satellite || "").includes("KMZ") || (m.name || "").includes("KMZ"));
    const hasSat = (m as any).hasSatellite ?? (!hasKmz || (m.satellite || "").includes("VIIRS") || (m.satellite || "").includes("MODIS") || (m.satellite || "").includes("NASA"));

    if (showKml && showRealtime) return true;
    if (showKml && !showRealtime) return hasKmz;
    if (!showKml && showRealtime) return hasSat && !hasKmz;
    return false;
  }, [showKml, showRealtime, isHotspotMarker]);

  const selectedMarker = useMemo(() => {
    const marker = validMarkers.find(m => m.id === selectedMarkerId);
    if (marker && isMarkerVisible(marker)) return marker;
    return null;
  }, [validMarkers, selectedMarkerId, isMarkerVisible]);

  const currentCenter = center || KUTAI_KARTANEGARA_CENTER;
  const currentZoom = zoom || 8;

  const hotspotMarkers = useMemo(() => {
    if (!showRealtime && !showKml) return [];
    return validMarkers.filter(m => isHotspotMarker(m) && isMarkerVisible(m));
  }, [validMarkers, showRealtime, showKml, isHotspotMarker, isMarkerVisible]);

  const regularMarkers = useMemo(() => {
    return validMarkers.filter(m => !isHotspotMarker(m));
  }, [validMarkers, isHotspotMarker]);

  return (
    <Card className="h-full relative">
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
          gestureHandling={'greedy'}
          disableDefaultUI={true}
          mapId={'9fb983ff186ad4fab6235a86'}
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl={false}
        >
          <MapControl center={center} zoom={zoom} />
          
          <FirmsWmsLayer visible={showWms} opacity={wmsOpacity} layers={wmsLayers} />
          <FirmsWfsLayer visible={showWfs} />


          {hotspotsData.length > 0 && <HeatmapLayer data={hotspotsData} />}
          
          {kmlUrls && showKml && kmlUrls.map((url, i) => (
            <KmlLayer key={url + i} url={url} visible={showKml} />
          ))}

          <ClusteredHotspotMarkers 
            markers={hotspotMarkers} 
            selectedMarkerId={selectedHotspot?.id || null} 
            onMarkerClick={handleMarkerClick} 
          />

          {regularMarkers.map((marker: MarkerData) => (
            <AdvancedMarker
              key={marker.id}
              position={{lat: marker.lat!, lng: marker.lng!}}
              clickable={true}
              onClick={() => handleMarkerClick(marker.id)}
            >
              <CustomMarkerIcon subType={marker.subType} isSelected={selectedMarkerId === marker.id} />
            </AdvancedMarker>
          ))}

          {/* Hotspot InfoWindow popup (managed internally) */}
          {selectedHotspot && (
            <InfoWindow
              position={{lat: selectedHotspot.lat!, lng: selectedHotspot.lng!}}
              pixelOffset={[0, -50]}
              onCloseClick={() => setSelectedHotspot(null)}
            >
              <div className="p-3 w-72">
                <h4 className="font-semibold text-sm truncate text-slate-50 flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-orange-400 flex-shrink-0" />
                  {selectedHotspot.name}
                </h4>
                <div className="mt-2 text-xs space-y-1.5 bg-slate-800/90 p-3 rounded-md border border-slate-700 text-slate-200">
                  <p><strong className="text-slate-100 font-semibold">Tanggal dan waktu:</strong> {selectedHotspot.acq_date || '-'}{selectedHotspot.acq_time ? ` ${selectedHotspot.acq_time} UTC` : ''}</p>
                  <p><strong className="text-slate-100 font-semibold">Sumber:</strong> {selectedHotspot.satellite || 'Satelit NASA (VIIRS/MODIS)'} {selectedHotspot.instrument ? `(${selectedHotspot.instrument})` : ''}</p>
                  <p><strong className="text-slate-100 font-semibold">Latitude:</strong> {selectedHotspot.lat?.toFixed(5) ?? '-'}, <strong className="text-slate-100 font-semibold">Longitude:</strong> {selectedHotspot.lng?.toFixed(5) ?? '-'}</p>
                  <p><strong className="text-slate-100 font-semibold">Kepercayaan:</strong> {selectedHotspot.confidence ? `${selectedHotspot.confidence} (Terkonfirmasi)` : 'Terkonfirmasi'}</p>
                  <p><strong className="text-slate-100 font-semibold">Desa:</strong> {geoLocationData.isLoading ? <span className="text-slate-400 italic">Memuat...</span> : (geoLocationData.desa !== '-' ? geoLocationData.desa : (selectedHotspot.desa || '-'))}</p>
                  <p><strong className="text-slate-100 font-semibold">Kecamatan:</strong> {geoLocationData.isLoading ? <span className="text-slate-400 italic">Memuat...</span> : (geoLocationData.kecamatan !== '-' ? geoLocationData.kecamatan : (selectedHotspot.kecamatan || '-'))}</p>
                  <p><strong className="text-slate-100 font-semibold">Kota/Kabupaten :</strong> {geoLocationData.isLoading ? <span className="text-slate-400 italic">Memuat...</span> : (geoLocationData.kabupaten !== '-' ? geoLocationData.kabupaten : (selectedHotspot.kabupaten || 'Kutai Kartanegara'))}</p>
                  <p><strong className="text-slate-100 font-semibold">Provinsi:</strong> {geoLocationData.isLoading ? <span className="text-slate-400 italic">Memuat...</span> : (geoLocationData.provinsi !== '-' ? geoLocationData.provinsi : (selectedHotspot.provinsi || 'Kalimantan Timur'))}</p>
                  {selectedHotspot.frp != null && (
                    <p><strong className="text-slate-100 font-semibold">Radiative Power (FRP):</strong> {selectedHotspot.frp} MW</p>
                  )}
                  {selectedHotspot.brightness != null && (
                    <p><strong className="text-slate-100 font-semibold">Brightness Temp:</strong> {selectedHotspot.brightness} K</p>
                  )}
                </div>
                <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full mt-3 h-8 border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700 hover:text-white"
                    onClick={() => handleGetDirections(selectedHotspot.lat!, selectedHotspot.lng!)}
                >
                    <Navigation className="mr-2 h-3 w-3"/>
                    Dapatkan Rute
                </Button>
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
              <div className="p-3 w-72">
                <h4 className="font-semibold text-sm truncate text-slate-50">{selectedMarker.name}</h4>
                <p className="text-xs text-orange-400 font-medium mt-0.5">{selectedMarker.subType}</p>
                {selectedMarker.location && <p className="text-xs text-slate-400 mt-1 font-medium">{selectedMarker.location}</p>}
                <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full mt-3 h-8 border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700 hover:text-white"
                    onClick={() => handleGetDirections(selectedMarker.lat!, selectedMarker.lng!)}
                >
                    <Navigation className="mr-2 h-3 w-3"/>
                    Dapatkan Rute
                </Button>
              </div>
            </InfoWindow>
          )}
          <CustomRightMapControls />
        </Map>
        <MapLegend 
          showKml={showKml} 
          showWms={showWms}
          showWfs={showWfs}
          showRealtime={showRealtime} 
          realtimeCount={hotspotsData.length} 
          highConfidenceCount={highConfidenceData.length} 
          mediumConfidenceCount={mediumConfidenceData.length}
          lowConfidenceCount={lowConfidenceData.length}
        />
        {!showKml && !showWms && !showWfs && !showRealtime && (
          <SectorLegend markers={regularMarkers} />
        )}
      </APIProvider>
    </Card>
  );
}

