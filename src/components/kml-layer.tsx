import { useEffect, useState } from 'react';
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';

interface KmlLayerProps {
  url: string;
  visible?: boolean;
}

export function KmlLayer({ url, visible = true }: KmlLayerProps) {
  const map = useMap();
  const maps = useMapsLibrary('maps');
  const [kmlLayer, setKmlLayer] = useState<google.maps.KmlLayer | null>(null);

  useEffect(() => {
    if (!map || !maps || !url) return;

    const layer = new maps.KmlLayer({
      url: url,
      map: visible ? map : null,
      preserveViewport: true, // Jangan otomatis zoom ke seluruh KML, pertahankan zoom user
    });

    setKmlLayer(layer);

    return () => {
      layer.setMap(null);
    };
  }, [map, maps, url, visible]);

  useEffect(() => {
    if (kmlLayer) {
      kmlLayer.setMap(visible ? map : null);
    }
  }, [visible, map, kmlLayer]);

  return null;
}
