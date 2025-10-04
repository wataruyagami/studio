
'use client';

import React, {useMemo, useState} from 'react';
import {APIProvider, Map, AdvancedMarker, useMap} from '@vis.gl/react-google-maps';
import { Card, CardContent } from './ui/card';
import { MapIcon, LocateFixed } from 'lucide-react';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';


type MarkerData = {
    id: string;
    lat?: number;
    lng?: number;
}

type MapComponentProps = {
    markers?: MarkerData[];
    selectedMarkerId?: string | null;
}

const KUTAI_KARTANEGARA_CENTER = {lat: -0.444, lng: 116.992};

function GoToCurrentLocationButton() {
    const map = useMap();
    const { toast } = useToast();

    const handleClick = () => {
        if (!map) return;
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const currentLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    map.panTo(currentLocation);
                    map.setZoom(14);
                    toast({
                        title: "Lokasi Ditemukan",
                        description: "Peta telah dipusatkan ke lokasi Anda saat ini.",
                    });
                },
                (error) => {
                    console.error("Error getting location:", error);
                    toast({
                        variant: 'destructive',
                        title: "Gagal Mendapatkan Lokasi",
                        description: "Pastikan layanan lokasi aktif dan diizinkan.",
                    });
                }
            );
        } else {
            toast({
                variant: 'destructive',
                title: "Geolocation Tidak Didukung",
                description: "Browser Anda tidak mendukung geolokasi.",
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
    )
}

export function MapComponent({ markers = [], selectedMarkerId }: MapComponentProps) {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    const validMarkers = useMemo(() => markers.filter(m => m.lat != null && m.lng != null), [markers]);

    if (!apiKey) {
        return (
            <Card className="h-full flex flex-col">
              <CardContent className="flex-1 flex flex-col items-center justify-center bg-muted/50 rounded-lg">
                <div className="text-center p-4">
                    <MapIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                    <p className="text-sm text-muted-foreground">Google Maps API Key tidak ditemukan.</p>
                    <p className="text-xs text-muted-foreground mt-1">Mohon konfigurasikan NEXT_PUBLIC_GOOGLE_MAPS_API_KEY di file .env</p>
                </div>
              </CardContent>
            </Card>
        )
    }

    return (
        <Card className="h-full relative">
            <APIProvider apiKey={apiKey}>
                <Map
                    defaultCenter={KUTAI_KARTANEGARA_CENTER}
                    defaultZoom={8}
                    gestureHandling={'greedy'}
                    disableDefaultUI={false}
                    mapId={'9fb983ff186ad4fab6235a86'}
                    mapTypeControl={true}
                    streetViewControl={false}
                    fullscreenControl={false}
                >
                    {validMarkers.map(marker => (
                        <AdvancedMarker 
                            key={marker.id}
                            position={{ lat: marker.lat!, lng: marker.lng! }}
                            gmpClickable={true}
                        >
                             <div className={`w-4 h-4 rounded-full bg-red-600 border-2 border-white transition-all ${selectedMarkerId === marker.id ? 'scale-150 ring-2 ring-red-600' : ''}`} />
                        </AdvancedMarker>
                    ))}
                </Map>
                <GoToCurrentLocationButton />
            </APIProvider>
        </Card>
    );
}
