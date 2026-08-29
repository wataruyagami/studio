'use client';

interface KmlLayerProps {
  url: string;
  visible?: boolean;
}

/**
 * KmlLayer legacy wrapper.
 * Note: google.maps.KmlLayer is deprecated in Google Maps API v3.65+.
 * KMZ / KML data is now parsed and merged server-side via /api/hotspots into native AdvancedMarkers.
 */
export function KmlLayer({ url, visible = true }: KmlLayerProps) {
  return null;
}
