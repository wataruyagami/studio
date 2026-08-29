'use client';

import { useEffect } from 'react';
import { useMap } from '@vis.gl/react-google-maps';

interface ProtectedAreaLayerProps {
  visible?: boolean;
  opacity?: number;
}

/**
 * Converts Google Maps tile coordinates (x, y, z) into EPSG:3857 Bounding Box (minx, miny, maxx, maxy)
 */
function tileToEPSG3857Bbox(x: number, y: number, z: number): string {
  const worldSize = 20037508.34 * 2;
  const initialResolution = worldSize / 256;
  const res = initialResolution / Math.pow(2, z);
  const minx = x * 256 * res - 20037508.34;
  const maxy = 20037508.34 - y * 256 * res;
  const maxx = (x + 1) * 256 * res - 20037508.34;
  const miny = 20037508.34 - (y + 1) * 256 * res;
  return `${minx},${miny},${maxx},${maxy}`;
}

export function ProtectedAreaLayer({
  visible = true,
  opacity = 0.65,
}: ProtectedAreaLayerProps) {
  const map = useMap();

  useEffect(() => {
    if (!map || !visible) return;

    let tileLayer: google.maps.ImageMapType | null = null;

    try {
      tileLayer = new google.maps.ImageMapType({
        getTileUrl: (coord, zoom) => {
          const bbox = tileToEPSG3857Bbox(coord.x, coord.y, zoom);
          // UNEP-WCMC World Database on Protected Areas (WDPA) ArcGIS REST MapServer export
          return `https://data-gis.unep-wcmc.org/server/rest/services/ProtectedSites/The_World_Database_of_Protected_Areas/MapServer/export?bbox=${bbox}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&f=image`;
        },
        tileSize: new google.maps.Size(256, 256),
        opacity: opacity,
        name: 'Kawasan Lindung / Protected Area',
      });

      map.overlayMapTypes.push(tileLayer);
    } catch (e) {
      console.error('Error creating Protected Area layer:', e);
    }

    return () => {
      if (!map || !tileLayer) return;
      try {
        const overlays = map.overlayMapTypes;
        if (overlays) {
          for (let i = overlays.getLength() - 1; i >= 0; i--) {
            if (overlays.getAt(i) === tileLayer) {
              overlays.removeAt(i);
            }
          }
        }
      } catch (err) {
        // Suppress cleanup errors
      }
    };
  }, [map, visible, opacity]);

  return null;
}
