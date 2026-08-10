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
import Supercluster, { PointFeature } from 'supercluster';
type BBox = [number, number, number, number];
import KDBush from 'kdbush';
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
} from 'lucide-react';
import {Button} from './ui/button';
import {useToast} from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { ProtectedAreaLayer } from './protected-area-layer';
import { WiupLayer } from './wiup-layer';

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
  showProtectedArea?: boolean;
  showRealtime?: boolean;
  hideLegend?: boolean;
  showWiup?: boolean;
  selectedFeatureId?: string | null;
  onFeatureSelect?: (id: string | null) => void;
  filterProvinsi?: string;
  filterKabupaten?: string;
  filterJenisIzin?: string;
  filterKomoditas?: string;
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
  showProtectedArea, 
  showRealtime = true, 
  realtimeCount = 0, 
  highConfidenceCount = 0,
  mediumConfidenceCount = 0,
  lowConfidenceCount = 0,
}: { 
  showProtectedArea?: boolean; 
  showRealtime?: boolean; 
  realtimeCount?: number; 
  highConfidenceCount?: number;
  mediumConfidenceCount?: number;
  lowConfidenceCount?: number;
}) {
  const [isCollapsed, setIsCollapsed] = useCookieState<boolean>('app_map_legend_minimized', false);

  if (!showProtectedArea && !showRealtime) return null;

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
    <div className="absolute bottom-4 left-3 z-10 bg-background/85 backdrop-blur-md hover:bg-background/95 transition-all duration-300 rounded-lg shadow-lg border border-border/60 p-2 sm:p-3 max-w-[220px] xs:max-w-[260px] sm:max-w-[300px] max-h-[40vh] sm:max-h-[280px] overflow-y-auto pointer-events-auto">
      <div className="flex items-center justify-between gap-1 mb-2 pb-1 border-b border-border/40">
        <h4 className="text-[10px] sm:text-[11px] font-semibold flex items-center gap-1.5 uppercase tracking-wider text-muted-foreground truncate">
          <Flame className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" /> Legenda Hotspot & Area
        </h4>
        <button
          onClick={() => setIsCollapsed(true)}
          className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted/60 transition-colors flex-shrink-0 flex items-center gap-1 text-[10px]"
          title="Minimize Legenda Peta"
        >
          <Minimize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {showRealtime && (
        <div className={cn("mb-2.5 pb-2", showProtectedArea && "border-b border-border/50")}>
          <p className="text-[9px] sm:text-[10px] text-muted-foreground font-medium mb-1.5">
            Titik Konsolidasi Real-time ({realtimeCount} titik)
          </p>
          <div className="space-y-1.5">
            <div className="flex items-start gap-1.5">
              <div className="w-5 h-5 rounded-full bg-red-50 border-red-300 border shadow-md flex items-center justify-center flex-shrink-0 mt-0.5">
                <Flame className="w-3 h-3 text-red-500 animate-pulse" />
              </div>
              <p className="text-[9px] sm:text-[10px] leading-tight text-muted-foreground">
                <strong className="text-foreground">Tinggi (Merah):</strong> {highConfidenceCount} titik. Sensor Landsat [30m] / Konfirmasi Multi-Sensor.
              </p>
            </div>
            <div className="flex items-start gap-1.5">
              <div className="w-5 h-5 rounded-full bg-yellow-50 border-yellow-300 border shadow-sm flex items-center justify-center flex-shrink-0 mt-0.5">
                <Flame className="w-3 h-3 text-yellow-500" />
              </div>
              <p className="text-[9px] sm:text-[10px] leading-tight text-muted-foreground">
                <strong className="text-foreground">Sedang (Kuning):</strong> {mediumConfidenceCount} titik. Sensor VIIRS (S-NPP, NOAA-20 & NOAA-21) [375m].
              </p>
            </div>
            <div className="flex items-start gap-1.5">
              <div className="w-5 h-5 rounded-full bg-emerald-50 border-emerald-300 border shadow-sm flex items-center justify-center flex-shrink-0 mt-0.5">
                <Flame className="w-3 h-3 text-emerald-500" />
              </div>
              <p className="text-[9px] sm:text-[10px] leading-tight text-muted-foreground">
                <strong className="text-foreground">Rendah (Hijau):</strong> {lowConfidenceCount} titik. Sensor MODIS (Aqua & Terra) [1km].
              </p>
            </div>
          </div>

          <div className="mt-2 p-1.5 rounded bg-muted/40 text-[9px] text-muted-foreground space-y-0.5 border border-border/30">
            <p className="font-semibold text-foreground text-[9.5px] mb-0.5">Resolusi Sumber Satelit:</p>
            <p>• <strong>Landsat 8/9</strong>: Resolusi 30m</p>
            <p>• <strong>VIIRS (S-NPP, NOAA-20, 21)</strong>: Resolusi 375m</p>
            <p>• <strong>MODIS (Aqua & Terra)</strong>: Resolusi 1km</p>
          </div>
        </div>
      )}

      {showProtectedArea && (
        <div>
          <p className="text-[9px] sm:text-[10px] text-muted-foreground font-medium mb-1 flex items-center gap-1">
            <Trees className="w-3 h-3 text-emerald-500" /> Kawasan Lindung (Protected Area)
          </p>
          <div className="flex items-start gap-1.5">
            <div className="w-5 h-5 rounded-md bg-emerald-500/20 border border-emerald-500 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
              <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="text-[9px] sm:text-[10px] leading-tight text-muted-foreground">
              Overlay Kawasan Hutan Lindung, Cagar Alam & Taman Nasional (WDPA / IUCN).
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

type SuperclusterProperties = {
  cluster?: boolean;
  cluster_id?: number;
  point_count?: number;
  markerId?: string;
  subType?: string;
  name?: string;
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
  const map = useMap();
  const [clusters, setClusters] = useState<PointFeature<SuperclusterProperties>[]>([]);
  const superclusterRef = useRef<Supercluster<SuperclusterProperties> | null>(null);

  // Initialize 2D K-d tree spatial index (Supercluster + KDBush)
  const supercluster = useMemo(() => {
    const sc = new Supercluster<SuperclusterProperties>({
      radius: 80,
      minPoints: 2,
      maxZoom: 16,
    });

    const points: PointFeature<SuperclusterProperties>[] = markers
      .filter(m => m.lat != null && m.lng != null)
      .map(m => ({
        type: 'Feature',
        properties: {
          cluster: false,
          markerId: m.id,
          subType: m.subType,
          name: m.name,
        },
        geometry: {
          type: 'Point',
          coordinates: [m.lng!, m.lat!],
        },
      }));

    sc.load(points);
    superclusterRef.current = sc;
    return sc;
  }, [markers]);

  // Ultra-fast 2D viewport spatial query on bounds/zoom change
  const updateClusters = useCallback(() => {
    if (!map || !supercluster) return;
    const bounds = map.getBounds();
    const zoom = Math.floor(map.getZoom() ?? 8);
    if (!bounds) return;

    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    const bbox: BBox = [sw.lng(), sw.lat(), ne.lng(), ne.lat()];

    const queried = supercluster.getClusters(bbox, zoom) as PointFeature<SuperclusterProperties>[];
    setClusters(queried);
  }, [map, supercluster]);

  useEffect(() => {
    if (!map) return;
    updateClusters();

    const idleListener = map.addListener('idle', updateClusters);
    const zoomListener = map.addListener('zoom_changed', updateClusters);

    return () => {
      google.maps.event.removeListener(idleListener);
      google.maps.event.removeListener(zoomListener);
    };
  }, [map, updateClusters]);

  const handleClusterClick = useCallback((clusterId: number, lat: number, lng: number) => {
    if (!map || !superclusterRef.current) return;
    const expansionZoom = Math.min(
      superclusterRef.current.getClusterExpansionZoom(clusterId),
      18
    );
    map.panTo({ lat, lng });
    map.setZoom(expansionZoom);
  }, [map]);

  return (
    <>
      {clusters.map((cluster) => {
        const [lng, lat] = cluster.geometry.coordinates;
        const isCluster = cluster.properties.cluster === true;
        const count = cluster.properties.point_count || 1;
        const clusterId = cluster.id as number;

        if (isCluster) {
          const color = count > 100 ? 'rgba(239, 68, 68, 0.9)' : count > 30 ? 'rgba(249, 115, 22, 0.9)' : 'rgba(234, 179, 8, 0.9)';
          const size = count > 100 ? '36px' : count > 30 ? '32px' : '28px';

          return (
            <AdvancedMarker
              key={`hotspot-cluster-${clusterId}`}
              position={{ lat, lng }}
              clickable={true}
              onClick={() => handleClusterClick(clusterId, lat, lng)}
              zIndex={1000 + count}
            >
              <div
                className="flex items-center justify-center rounded-full text-white font-bold text-xs shadow-md border-2 border-white/60 transition-transform hover:scale-110 cursor-pointer"
                style={{
                  backgroundColor: color,
                  width: size,
                  height: size,
                }}
              >
                {count}
              </div>
            </AdvancedMarker>
          );
        }

        const markerId = cluster.properties.markerId!;
        const subType = cluster.properties.subType || '';

        return (
          <AdvancedMarker
            key={markerId}
            position={{ lat, lng }}
            clickable={true}
            onClick={() => onMarkerClick && onMarkerClick(markerId)}
          >
            <CustomMarkerIcon subType={subType} isSelected={selectedMarkerId === markerId} />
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
  const map = useMap();
  const [clusters, setClusters] = useState<PointFeature<SuperclusterProperties>[]>([]);
  const superclusterRef = useRef<Supercluster<SuperclusterProperties> | null>(null);

  // Initialize 2D K-d tree spatial index (Supercluster + KDBush)
  const supercluster = useMemo(() => {
    const sc = new Supercluster<SuperclusterProperties>({
      radius: 60,
      minPoints: 2,
      maxZoom: 16,
    });

    const points: PointFeature<SuperclusterProperties>[] = markers
      .filter(m => m.lat != null && m.lng != null)
      .map(m => ({
        type: 'Feature',
        properties: {
          cluster: false,
          markerId: m.id,
          subType: m.subType,
          name: m.name,
        },
        geometry: {
          type: 'Point',
          coordinates: [m.lng!, m.lat!],
        },
      }));

    sc.load(points);
    superclusterRef.current = sc;
    return sc;
  }, [markers]);

  // High-speed 2D spatial viewport query
  const updateClusters = useCallback(() => {
    if (!map || !supercluster) return;
    const bounds = map.getBounds();
    const zoom = Math.floor(map.getZoom() ?? 8);
    if (!bounds) return;

    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    const bbox: BBox = [sw.lng(), sw.lat(), ne.lng(), ne.lat()];

    const queried = supercluster.getClusters(bbox, zoom) as PointFeature<SuperclusterProperties>[];
    setClusters(queried);
  }, [map, supercluster]);

  useEffect(() => {
    if (!map) return;
    updateClusters();

    const idleListener = map.addListener('idle', updateClusters);
    const zoomListener = map.addListener('zoom_changed', updateClusters);

    return () => {
      google.maps.event.removeListener(idleListener);
      google.maps.event.removeListener(zoomListener);
    };
  }, [map, updateClusters]);

  const handleClusterClick = useCallback((clusterId: number, lat: number, lng: number) => {
    if (!map || !superclusterRef.current) return;
    const expansionZoom = Math.min(
      superclusterRef.current.getClusterExpansionZoom(clusterId),
      18
    );
    map.panTo({ lat, lng });
    map.setZoom(expansionZoom);
  }, [map]);

  return (
    <>
      {clusters.map((cluster) => {
        const [lng, lat] = cluster.geometry.coordinates;
        const isCluster = cluster.properties.cluster === true;
        const count = cluster.properties.point_count || 1;
        const clusterId = cluster.id as number;

        if (isCluster) {
          const color = count > 50 ? 'rgba(37, 99, 235, 0.9)' : count > 20 ? 'rgba(59, 130, 246, 0.9)' : 'rgba(96, 165, 250, 0.9)';
          const size = count > 50 ? '36px' : count > 20 ? '32px' : '28px';

          return (
            <AdvancedMarker
              key={`regular-cluster-${clusterId}`}
              position={{ lat, lng }}
              clickable={true}
              onClick={() => handleClusterClick(clusterId, lat, lng)}
              zIndex={1000 + count}
            >
              <div
                className="flex items-center justify-center rounded-full text-white font-bold text-xs shadow-md border-2 border-white transition-transform hover:scale-110 cursor-pointer"
                style={{
                  backgroundColor: color,
                  width: size,
                  height: size,
                }}
              >
                {count}
              </div>
            </AdvancedMarker>
          );
        }

        const markerId = cluster.properties.markerId!;
        const subType = cluster.properties.subType || '';

        return (
          <AdvancedMarker
            key={markerId}
            position={{ lat, lng }}
            clickable={true}
            onClick={() => onMarkerClick && onMarkerClick(markerId)}
          >
            <CustomMarkerIcon subType={subType} isSelected={selectedMarkerId === markerId} />
          </AdvancedMarker>
        );
      })}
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
  showProtectedArea = true,
  showRealtime = true,
  hideLegend = false,
  showWiup = false,
  selectedFeatureId = null,
  onFeatureSelect,
  filterProvinsi = 'ALL',
  filterKabupaten = 'ALL',
  filterJenisIzin = 'ALL',
  filterKomoditas = 'ALL',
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
    if (!showRealtime) return [];
    return validMarkers.filter(isHotspotMarker);
  }, [validMarkers, showRealtime, isHotspotMarker]);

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
    return validMarkers.filter(m => isHotspotMarker(m) && isMarkerVisible(m));
  }, [validMarkers, showRealtime, isHotspotMarker, isMarkerVisible]);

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
          
          <ProtectedAreaLayer visible={showProtectedArea} opacity={0.65} />
          <WiupLayer
            visible={showWiup}
            selectedFeatureId={selectedFeatureId}
            onFeatureSelect={onFeatureSelect}
            filterProvinsi={filterProvinsi}
            filterKabupaten={filterKabupaten}
            filterJenisIzin={filterJenisIzin}
            filterKomoditas={filterKomoditas}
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

          {/* Hotspot InfoWindow popup (managed internally) */}
          {selectedHotspot && (
            <InfoWindow
              position={{lat: selectedHotspot.lat!, lng: selectedHotspot.lng!}}
              pixelOffset={[0, -50]}
              onCloseClick={() => setSelectedHotspot(null)}
            >
              <div className="p-4 w-80 sm:w-96 text-white bg-slate-900 rounded-xl">
                <h4 className="font-bold text-base truncate text-white flex items-center gap-1.5 border-b border-slate-700 pb-2 mb-2">
                  <Flame className="h-4 w-4 text-orange-400 flex-shrink-0" />
                  {selectedHotspot.name}
                </h4>
                <div className="mt-2 text-xs space-y-1.5 bg-slate-800/90 p-3 rounded-lg border border-slate-700 text-white">
                  <p><strong className="text-white font-semibold">Tanggal dan Waktu:</strong> {selectedHotspot.acq_date || '-'}{selectedHotspot.acq_time ? ` ${selectedHotspot.acq_time} UTC` : ''}</p>
                  <p><strong className="text-white font-semibold">Sumber & Instrumen:</strong> {selectedHotspot.satellite || 'Satelit NASA'} {selectedHotspot.instrument ? `(${selectedHotspot.instrument})` : ''}</p>
                  <p><strong className="text-white font-semibold">Koordinat:</strong> {selectedHotspot.lat?.toFixed(5) ?? '-'}, {selectedHotspot.lng?.toFixed(5) ?? '-'}</p>
                  <p><strong className="text-white font-semibold">Kepercayaan:</strong> {selectedHotspot.confidence ? `${selectedHotspot.confidence} (Terkonfirmasi)` : 'Terkonfirmasi'}</p>
                  <p><strong className="text-white font-semibold">Desa:</strong> {geoLocationData.isLoading ? <span className="text-slate-300 italic">Memuat...</span> : (geoLocationData.desa !== '-' ? geoLocationData.desa : (selectedHotspot.desa || '-'))}</p>
                  <p><strong className="text-white font-semibold">Kecamatan:</strong> {geoLocationData.isLoading ? <span className="text-slate-300 italic">Memuat...</span> : (geoLocationData.kecamatan !== '-' ? geoLocationData.kecamatan : (selectedHotspot.kecamatan || '-'))}</p>
                  <p><strong className="text-white font-semibold">Kota/Kabupaten:</strong> {geoLocationData.isLoading ? <span className="text-slate-300 italic">Memuat...</span> : (geoLocationData.kabupaten !== '-' ? geoLocationData.kabupaten : (selectedHotspot.kabupaten || 'Kutai Kartanegara'))}</p>
                  <p><strong className="text-white font-semibold">Provinsi:</strong> {geoLocationData.isLoading ? <span className="text-slate-300 italic">Memuat...</span> : (geoLocationData.provinsi !== '-' ? geoLocationData.provinsi : (selectedHotspot.provinsi || 'Kalimantan Timur'))}</p>
                  {selectedHotspot.frp != null && (
                    <p><strong className="text-white font-semibold">Radiative Power (FRP):</strong> {selectedHotspot.frp} MW</p>
                  )}
                  {selectedHotspot.brightness != null && (
                    <p><strong className="text-white font-semibold">Brightness Temp:</strong> {selectedHotspot.brightness} K</p>
                  )}
                </div>
                <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full mt-3 h-8 border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white font-medium"
                    onClick={() => handleGetDirections(selectedHotspot.lat!, selectedHotspot.lng!)}
                >
                    <Navigation className="mr-2 h-3.5 w-3.5 text-sky-400"/>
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
                <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full mt-3 h-8 border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white font-medium"
                    onClick={() => handleGetDirections(selectedMarker.lat!, selectedMarker.lng!)}
                >
                    <Navigation className="mr-2 h-3.5 w-3.5 text-sky-400"/>
                    Dapatkan Rute
                </Button>
              </div>
            </InfoWindow>
          )}
          <CustomRightMapControls />
        </Map>
        <MapLegend 
          showProtectedArea={showProtectedArea} 
          showRealtime={showRealtime} 
          realtimeCount={hotspotsData.length} 
          highConfidenceCount={highConfidenceData.length} 
          mediumConfidenceCount={mediumConfidenceData.length}
          lowConfidenceCount={lowConfidenceData.length}
        />
        {!showProtectedArea && !showRealtime && !hideLegend && (
          <SectorLegend markers={regularMarkers} />
        )}
      </APIProvider>
    </Card>
  );
}

