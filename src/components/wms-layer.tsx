'use client';

import { useEffect } from 'react';
import { useMap } from '@vis.gl/react-google-maps';

interface FirmsWmsLayerProps {
  visible?: boolean;
  opacity?: number;
  layers?: string;
  date?: string; // Format: YYYY-MM-DD or empty for default/latest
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

const FIRMS_WMS_KEY = '26222161c7f9afa5917b34f92e2ffd4f';

export function FirmsWmsLayer({
  visible = true,
  opacity = 0.85,
  layers = 'fires_viirs_24,fires_modis_24',
  date,
}: FirmsWmsLayerProps) {
  const map = useMap();

  useEffect(() => {
    if (!map || !visible) return;

    let wmsTileLayer: google.maps.ImageMapType | null = null;

    try {
      wmsTileLayer = new google.maps.ImageMapType({
        getTileUrl: (coord, zoom) => {
          const bbox = tileToEPSG3857Bbox(coord.x, coord.y, zoom);
          let url = `https://firms.modaps.eosdis.nasa.gov/mapserver/wms/fires/${FIRMS_WMS_KEY}/?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${encodeURIComponent(
            layers
          )}&STYLES=&FORMAT=image/png&TRANSPARENT=true&HEIGHT=256&WIDTH=256&SRS=EPSG:3857&BBOX=${bbox}`;
          
          if (date) {
            url += `&TIME=${encodeURIComponent(date)}`;
          }
          return url;
        },
        tileSize: new google.maps.Size(256, 256),
        opacity: opacity,
        name: 'NASA FIRMS WMS',
      });

      map.overlayMapTypes.push(wmsTileLayer);
    } catch (e) {
      console.error('Error creating WMS layer:', e);
    }

    return () => {
      if (!map || !wmsTileLayer) return;
      try {
        const overlays = map.overlayMapTypes;
        if (overlays) {
          for (let i = overlays.getLength() - 1; i >= 0; i--) {
            if (overlays.getAt(i) === wmsTileLayer) {
              overlays.removeAt(i);
            }
          }
        }
      } catch (err) {
        // Suppress any cleanup errors during unmount or toggle
      }
    };
  }, [map, visible, opacity, layers, date]);

  return null;
}
