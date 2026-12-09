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

import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMap,
  InfoWindow,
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
  Layers,
  Plus,
  Minus,
  ChevronDown,
  ChevronUp,
  Minimize2,
  Maximize2,
  Trees,
  Hand,
  Lock,
  Share2,
} from 'lucide-react';
import {Button} from './ui/button';
import {useToast} from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { ProtectedAreaLayer } from './protected-area-layer';
import { WiupLayer } from './wiup-layer';
import type { NormalizedFeatureCollection } from '@/lib/iup-geojson';
import type { HguFilterState } from './leaflet-gis-map';

type MarkerData = {
  id: string;
  lat: number | null;
  lng: number | null;
  name?: string;
  subType?: string;
  location?: string;
  [key: string]: any;
};

type MapComponentProps = {
  markers?: MarkerData[];
  selectedMarkerId?: string | null;
  onMarkerClick?: (id: string) => void;
  center?: {lat: number; lng: number};
  zoom?: number;
  showProtectedArea?: boolean;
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
            <CustomMarkerIcon subType={subType} isSelected={selectedMarkerId === markerId} />
          </AdvancedMarker>
        );
      })}
    </>
  );
};

const getCategoryStyle = (subType: string, isSelected: boolean) => {
  const st = (subType || "").toLowerCase();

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
      if (m.subType) {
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

export function MapComponent({
  markers = [],
  selectedMarkerId,
  onMarkerClick,
  center,
  zoom,
  showProtectedArea = true,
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
}: MapComponentProps) {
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

  const apiKey = GOOGLE_MAPS_API_KEY;
  const { toast } = useToast();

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

  // Handle marker clicks
  const handleMarkerClick = useCallback((markerId: string) => {
    onMarkerClick && onMarkerClick(markerId);
  }, [onMarkerClick]);

  const handleShare = async (data: any) => {
    let shareText = `📍 INFORMASI ${data.subType?.toUpperCase() || 'LOKASI'} 📍\n\n`;
    shareText += `Nama: ${data.name}\n`;
    shareText += `Kategori: ${data.subType}\n`;
    shareText += `Koordinat: ${data.lat?.toFixed(5)}, ${data.lng?.toFixed(5)}\n`;
    if (data.location) {
      shareText += `Lokasi: ${data.location}\n`;
    }
    shareText += `\n\nDibagikan dari Sistem Peta GIS Reskukar`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Info Lokasi',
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


  const selectedMarker = useMemo(() => {
    return validMarkers.find(m => m.id === selectedMarkerId) || null;
  }, [validMarkers, selectedMarkerId]);

  const currentCenter = center || KUTAI_KARTANEGARA_CENTER;
  const currentZoom = zoom || 8;

  const regularMarkers = validMarkers;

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
        {!showProtectedArea && !hideLegend && (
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

          <ClusteredRegularMarkers
            markers={regularMarkers}
            selectedMarkerId={selectedMarkerId}
            onMarkerClick={handleMarkerClick}
          />

          {/* Regular InfoWindow popup (managed by dashboard sidebar) */}
          {selectedMarker && (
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
                      onClick={() => handleShare(selectedMarker)}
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
        {!showProtectedArea && !hideLegend && (
          <SectorLegend markers={regularMarkers} />
        )}
      </APIProvider>
    </Card>
  );

}
