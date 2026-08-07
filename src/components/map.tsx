'use client';

import { GOOGLE_MAPS_API_KEY } from '@/firebase/config';

import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMap,
  InfoWindow,
  useMapsLibrary,
  ControlPosition,
} from '@vis.gl/react-google-maps';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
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
} from 'lucide-react';
import {Button} from './ui/button';
import {useToast} from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { KmlLayer } from './kml-layer';
import { FirmsWmsLayer } from './wms-layer';

type MarkerData = {
  id: string;
  lat?: number;
  lng?: number;
  name: string;
  subType: string;
  location?: string;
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
  wmsLayers?: string;
  wmsOpacity?: number;
  showRealtime?: boolean;
};



const KUTAI_KARTANEGARA_CENTER = {lat: -0.444, lng: 116.992};

function GoToCurrentLocationButton() {
  const map = useMap();
  const {toast} = useToast();

  const handleClick = () => {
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
    <Button
      variant="outline"
      size="icon"
      onClick={handleClick}
      className="absolute top-2 right-2 z-10 bg-background/80 hover:bg-background"
      aria-label="Go to my current location"
    >
      <LocateFixed className="h-4 w-4" />
    </Button>
  );
}

function MapLegend({ 
  showKml, 
  showWms,
  showRealtime, 
  realtimeCount = 0, 
  highConfidenceCount = 0 
}: { 
  showKml?: boolean; 
  showWms?: boolean;
  showRealtime?: boolean; 
  realtimeCount?: number; 
  highConfidenceCount?: number;
}) {
  if (!showKml && !showWms && !showRealtime) return null;

  return (
    <div className="absolute bottom-8 left-2 z-10 bg-background/90 backdrop-blur-sm rounded-md shadow-md border p-2.5 max-w-[280px] pointer-events-auto">
      <h4 className="text-[11px] font-semibold mb-2 flex items-center gap-1.5 uppercase tracking-wider text-muted-foreground">
        <Flame className="w-3.5 h-3.5 text-orange-500" /> Legenda Hotspot NASA FIRMS
      </h4>

      {showWms && (
        <div className="mb-3 pb-2 border-b border-border/50">
          <p className="text-[10px] text-muted-foreground font-medium mb-1.5">
            Satelit NASA FIRMS WMS Overlay
          </p>
          <div className="flex items-start gap-2">
            <div className="w-6 h-6 rounded bg-gradient-to-r from-yellow-500 via-orange-500 to-red-600 border border-orange-400 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm" />
            <p className="text-[10px] leading-tight text-muted-foreground">
              Citra thermal anomaly WMS layer dari satelit VIIRS SNPP, NOAA-20 & MODIS (real-time).
            </p>
          </div>
        </div>
      )}
      
      {showRealtime && (
        <div className={cn("mb-3 pb-2", showKml && "border-b border-border/50")}>
          <p className="text-[10px] text-muted-foreground font-medium mb-2">
            Data Titik Satelit Real-time (Total: {realtimeCount} titik)
          </p>
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <div className="w-6 h-6 rounded-full bg-red-50 border-red-300 border shadow-md flex items-center justify-center flex-shrink-0 mt-0.5">
                <Flame className="w-3.5 h-3.5 text-red-500 animate-pulse" />
              </div>
              <p className="text-[10px] leading-tight text-muted-foreground">
                <strong className="text-foreground">Tingkat Tinggi (h):</strong> {highConfidenceCount} titik dengan probabilitas sangat tinggi.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-6 h-6 rounded-full bg-background border-orange-200 border shadow-sm flex items-center justify-center flex-shrink-0 mt-0.5">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
              </div>
              <p className="text-[10px] leading-tight text-muted-foreground">
                <strong className="text-foreground">Nominal / Rendah (n/l):</strong> {realtimeCount - highConfidenceCount} titik terdeteksi.
              </p>
            </div>
          </div>
        </div>
      )}

      {showKml && (
        <div>
          <p className="text-[10px] text-muted-foreground font-medium mb-1.5">
            Data Historis (KMZ)
          </p>
          <div className="flex items-start gap-2">
            <div className="w-6 h-6 rounded-md bg-orange-100/50 border border-orange-300 flex items-center justify-center flex-shrink-0 mt-0.5">
              <MapIcon className="w-3.5 h-3.5 text-orange-600" />
            </div>
            <p className="text-[10px] leading-tight text-muted-foreground">
              Menampilkan area deteksi kebakaran LANCE dari produk Anomali Termal MODIS.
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
  center: {lat: number; lng: number};
  zoom: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (map && center) {
      map.panTo(center);
      map.setZoom(zoom);
    }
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
    const newClusterer = new MarkerClusterer({ map });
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
    if (isHigh) {
      return {
        icon: <Flame className="h-3.5 w-3.5 text-red-500 animate-pulse" />,
        className: isSelected ? 'w-8 h-8 bg-red-100 text-red-600 border-red-500 shadow-lg z-50 ring-2 ring-red-400' : 'w-6 h-6 bg-red-50 border-red-300 shadow-md hover:scale-110'
      };
    }
    return {
      icon: <Flame className="h-3.5 w-3.5 text-orange-500" />,
      className: isSelected ? 'w-8 h-8 bg-orange-100 text-orange-600 border-orange-500 shadow-lg z-50 ring-2 ring-orange-400' : 'w-6 h-6 bg-background border-orange-200 shadow-sm hover:scale-110'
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

  return (
    <div className="absolute bottom-8 left-2 z-10 bg-background/90 backdrop-blur-sm rounded-md shadow-md border p-2.5 max-w-[260px] pointer-events-auto">
      <h4 className="text-[11px] font-semibold mb-2 flex items-center gap-1.5 uppercase tracking-wider text-muted-foreground">
        <MapIcon className="w-3.5 h-3.5 text-primary" /> Legenda Kategori Objek
      </h4>
      <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
        {uniqueSubTypes.map(st => {
          const style = getCategoryStyle(st, false);
          return (
            <div key={st} className="flex items-center gap-2">
              <div className={cn("rounded-full flex items-center justify-center flex-shrink-0 w-6 h-6 border", style.className.replace('hover:scale-110', ''))}>
                {React.cloneElement(style.icon, { className: 'h-3 w-3' })}
              </div>
              <span className="text-[11px] font-medium text-foreground truncate">{st}</span>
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
  wmsLayers,
  wmsOpacity = 0.85,
  showRealtime = false,
}: MapComponentProps) {
  const apiKey = GOOGLE_MAPS_API_KEY;
  const { toast } = useToast();

  const isHotspotMarker = useCallback((m: MarkerData) => {
    const subType = (m.subType || "").toLowerCase();
    const name = (m.name || "").toLowerCase();
    return subType.includes('confidence') || name.includes('titik panas');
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
    return hotspotsData.filter((m: MarkerData) => (m.subType || "").toLowerCase().includes('high') || (m.subType || "").toLowerCase().includes(': h'));
  }, [hotspotsData]);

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
    const isKmz = (m.satellite || "").includes("KMZ") || (m.name || "").includes("KMZ");
    const isRealtime = !isKmz || (m.satellite || "").includes("VIIRS") || (m.satellite || "").includes("MODIS");

    if (showKml && showRealtime) return true;
    if (showKml && !showRealtime) return isKmz;
    if (!showKml && showRealtime) return isRealtime && !isKmz;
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
          mapTypeControl={true}
          streetViewControl={false}
          fullscreenControl={false}
        >
          <MapControl center={currentCenter} zoom={currentZoom} />
          
          <FirmsWmsLayer visible={showWms} opacity={wmsOpacity} layers={wmsLayers} />


          {hotspotsData.length > 0 && <HeatmapLayer data={hotspotsData} />}
          
          {kmlUrls && showKml && kmlUrls.map((url, i) => (
            <KmlLayer key={url + i} url={url} visible={showKml} />
          ))}

          <ClusteredHotspotMarkers 
            markers={hotspotMarkers} 
            selectedMarkerId={selectedMarkerId} 
            onMarkerClick={onMarkerClick} 
          />

          {regularMarkers.map((marker: MarkerData) => (
            <AdvancedMarker
              key={marker.id}
              position={{lat: marker.lat!, lng: marker.lng!}}
              clickable={true}
              onClick={() => onMarkerClick && onMarkerClick(marker.id)}
            >
              <CustomMarkerIcon subType={marker.subType} isSelected={selectedMarkerId === marker.id} />
            </AdvancedMarker>
          ))}

          {selectedMarker && (
            <InfoWindow
              position={{lat: selectedMarker.lat!, lng: selectedMarker.lng!}}
              pixelOffset={[0, -50]}
              onCloseClick={() =>
                onMarkerClick && onMarkerClick(selectedMarker.id)
              }
            >
              <div className="p-3 w-64">
                <h4 className="font-semibold text-sm truncate text-slate-50">{selectedMarker.name}</h4>
                <p className="text-xs text-orange-400 font-medium mt-0.5">{selectedMarker.subType}</p>
                
                {(selectedMarker.satellite || selectedMarker.frp != null || selectedMarker.brightness != null) && (
                  <div className="mt-2 text-[11px] space-y-1 bg-slate-800/80 p-2 rounded border border-slate-700 text-slate-300">
                    {selectedMarker.satellite && (
                      <p><strong className="text-slate-200">Satelit:</strong> {selectedMarker.satellite} {selectedMarker.instrument ? `(${selectedMarker.instrument})` : ''}</p>
                    )}
                    {selectedMarker.frp != null && (
                      <p><strong className="text-slate-200">Radiative Power (FRP):</strong> {selectedMarker.frp} MW</p>
                    )}
                    {selectedMarker.brightness != null && (
                      <p><strong className="text-slate-200">Brightness Temp:</strong> {selectedMarker.brightness} K</p>
                    )}
                    {selectedMarker.daynight && (
                      <p><strong className="text-slate-200">Pass:</strong> {selectedMarker.daynight === 'D' ? 'Siang (Day)' : 'Malam (Night)'}</p>
                    )}
                    {selectedMarker.acq_date && (
                      <p><strong className="text-slate-200">Waktu:</strong> {selectedMarker.acq_date} {selectedMarker.acq_time ? `${selectedMarker.acq_time} UTC` : ''}</p>
                    )}
                  </div>
                )}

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
        </Map>
        <MapLegend 
          showKml={showKml} 
          showWms={showWms}
          showRealtime={showRealtime} 
          realtimeCount={hotspotsData.length} 
          highConfidenceCount={highConfidenceData.length} 
        />
        {!showKml && !showWms && !showRealtime && (
          <SectorLegend markers={regularMarkers} />
        )}
        <GoToCurrentLocationButton />
      </APIProvider>
    </Card>
  );
}

