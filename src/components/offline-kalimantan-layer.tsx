'use client';

import { useEffect, useRef, useState } from 'react';
import { useMap } from '@vis.gl/react-google-maps';

interface OfflineKalimantanLayerProps {
  visible?: boolean;
}

export function OfflineKalimantanLayer({
  visible = true,
}: OfflineKalimantanLayerProps) {
  const map = useMap();
  const [dataLoaded, setDataLoaded] = useState(false);
  const dataLayerRef = useRef<google.maps.Data | null>(null);

  useEffect(() => {
    if (!map) return;

    // Initialize the data layer if it doesn't exist
    if (!dataLayerRef.current) {
      dataLayerRef.current = new google.maps.Data({ map });
      
      // Load the GeoJSON data once
      dataLayerRef.current.loadGeoJson('/data/kalimantan_admin_simplified.geojson', null, () => {
        setDataLoaded(true);
      });

      // Style the polygons
      dataLayerRef.current.setStyle({
        fillColor: '#1e293b', // slate-800
        fillOpacity: 0.1,
        strokeColor: '#3b82f6', // blue-500
        strokeWeight: 1.5,
        strokeOpacity: 0.6,
        clickable: false
      });
    }

    // Toggle visibility
    if (dataLayerRef.current) {
      dataLayerRef.current.setMap(visible ? map : null);
    }

    return () => {
      // Cleanup happens when component unmounts
    };
  }, [map, visible]);

  // Clean up layer completely on unmount
  useEffect(() => {
    return () => {
      if (dataLayerRef.current) {
        dataLayerRef.current.setMap(null);
        dataLayerRef.current = null;
      }
    };
  }, []);

  return null;
}
