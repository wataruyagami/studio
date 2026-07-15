
'use client';

import { GOOGLE_MAPS_API_KEY } from '@/firebase/config';

import React, {useEffect, useMemo} from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMap,
  InfoWindow,
} from '@vis.gl/react-google-maps';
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
} from 'lucide-react';
import {Button} from './ui/button';
import {useToast} from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type MarkerData = {
  id: string;
  lat?: number;
  lng?: number;
  name: string;
  subType: string;
  location?: string;
};

type MapComponentProps = {
  markers?: MarkerData[];
  selectedMarkerId?: string | null;
  onMarkerClick?: (id: string) => void;
  center?: {lat: number; lng: number};
  zoom?: number;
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

const CustomMarkerIcon = ({ subType, isSelected }: { subType: string, isSelected: boolean }) => {
    const getIconForSubType = () => {
      // Pertambangan
      if (subType.toLowerCase().includes('jetty')) return <Ship className="h-5 w-5" />;
      if (subType.toLowerCase().includes('pit')) return <Truck className="h-5 w-5" />;
      if (subType.toLowerCase().includes('workshop')) return <Wrench className="h-5 w-5" />;
      if (subType.toLowerCase().includes('spbu')) return <Fuel className="h-5 w-5" />;
      if (subType.toLowerCase().includes('stockpile')) return <Warehouse className="h-5 w-5" />;
      if (subType.toLowerCase().includes('pangkalan')) return <Building className="h-5 w-5" />;
      // Perkebunan
      if (subType.toLowerCase().includes('pks')) return <Factory className="h-5 w-5" />;
      if (subType.toLowerCase().includes('lahan')) return <TreePine className="h-5 w-5" />;
      // Lainnya
      if (subType.toLowerCase().includes('pabrik')) return <Factory className="h-5 w-5" />;
      if (subType.toLowerCase().includes('gudang')) return <Warehouse className="h-5 w-5" />;
      if (subType.toLowerCase().includes('kantor')) return <Building className="h-5 w-5" />;
      
      return <GanttChartSquare className="h-5 w-5" />; // Default
    };
  
    return (
      <div className={cn(
        "flex items-center justify-center rounded-full border-2 transition-all duration-300",
        isSelected 
            ? 'w-10 h-10 bg-accent text-accent-foreground border-accent-foreground' 
            : 'w-8 h-8 bg-card text-card-foreground border-muted-foreground'
      )}>
        {getIconForSubType()}
      </div>
    );
  };

export function MapComponent({
  markers = [],
  selectedMarkerId,
  onMarkerClick,
  center,
  zoom,
}: MapComponentProps) {
  const apiKey = GOOGLE_MAPS_API_KEY;
  const { toast } = useToast();

  const validMarkers = useMemo(
    () => markers.filter(m => m.lat != null && m.lng != null),
    [markers]
  );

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

  const selectedMarker = validMarkers.find(m => m.id === selectedMarkerId);
  const currentCenter = center || KUTAI_KARTANEGARA_CENTER;
  const currentZoom = zoom || 8;

  return (
    <Card className="h-full relative">
      <APIProvider apiKey={apiKey}>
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
          {validMarkers.map(marker => (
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
              <div className="p-2 bg-background rounded-lg shadow-lg text-foreground w-60">
                <h4 className="font-semibold text-sm truncate">{selectedMarker.name}</h4>
                <p className="text-xs text-muted-foreground">{selectedMarker.subType}</p>
                {selectedMarker.location && <p className="text-xs text-muted-foreground mt-1">{selectedMarker.location}</p>}
                <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full mt-3 h-8"
                    onClick={() => handleGetDirections(selectedMarker.lat!, selectedMarker.lng!)}
                >
                    <Navigation className="mr-2 h-3 w-3"/>
                    Dapatkan Rute
                </Button>
              </div>
            </InfoWindow>
          )}
        </Map>
        <GoToCurrentLocationButton />
      </APIProvider>
    </Card>
  );
}
