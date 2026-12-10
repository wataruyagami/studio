'use client';

import React, { useEffect, useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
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

import { Card } from './ui/card';
import {
  MapIcon,
  Truck,
  Ship,
  Wrench,
  Fuel,
  Warehouse,
  Building,
  GanttChartSquare,
  Factory,
  TreePine,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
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
  onFeatureSelect?: (id: string | null, feature?: any) => void;
  filterProvinsi?: string;
  filterKabupaten?: string;
  filterJenisIzin?: string;
  filterKomoditas?: string;
  showHgu?: boolean;
  hguFilters?: HguFilterState;
  selectedHguId?: string | null;
  onHguSelect?: (id: string | null, feature?: any) => void;
  initialForestHatch?: boolean;
  showForestHatch?: boolean;
  onForestHatchChange?: (value: boolean) => void;
};



const KUTAI_KARTANEGARA_CENTER = {lat: -0.444, lng: 116.992};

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
        className="absolute bottom-4 left-3 z-[400] bg-background/85 hover:bg-background backdrop-blur-md transition-all duration-200 rounded-lg shadow-md border border-border/60 px-3 py-2 pointer-events-auto flex items-center gap-2 text-xs font-semibold text-foreground hover:border-accent"
        title="Buka / Tampilkan Legenda Objek"
      >
        <MapIcon className="w-4 h-4 text-primary" />
        <span>Legenda Objek ({uniqueSubTypes.length})</span>
        <Maximize2 className="w-3.5 h-3.5 text-muted-foreground ml-1" />
      </button>
    );
  }

  return (
    <div className="absolute bottom-4 left-3 z-[400] bg-background/80 backdrop-blur-md hover:bg-background/95 transition-all duration-300 rounded-lg shadow-lg border border-border/60 p-2 sm:p-3 max-w-[200px] xs:max-w-[240px] sm:max-w-[260px] max-h-[35vh] sm:max-h-[220px] overflow-y-auto pointer-events-auto">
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
  initialForestHatch = false,
  showForestHatch,
  onForestHatchChange,
}: MapComponentProps) {
  const [internalCenter, setInternalCenter] = useState<{ lat: number; lng: number }>(
    center || KUTAI_KARTANEGARA_CENTER
  );
  const [internalZoom, setInternalZoom] = useState<number>(zoom || 9);

  useEffect(() => {
    if (center) setInternalCenter(center);
  }, [center]);

  useEffect(() => {
    if (zoom !== undefined) setInternalZoom(zoom);
  }, [zoom]);

  const validMarkers = useMemo(
    () => markers.filter((m: MarkerData) => m.lat != null && m.lng != null),
    [markers]
  );

  return (
    <Card className="h-full relative overflow-hidden">
      <LeafletGisMap
        markers={validMarkers}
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
        initialForestHatch={initialForestHatch}
        showForestHatch={showForestHatch}
        onForestHatchChange={onForestHatchChange}
      />
      {!showProtectedArea && !hideLegend && (
        <SectorLegend markers={validMarkers} />
      )}
    </Card>
  );
}
