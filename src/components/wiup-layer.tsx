'use client';

import { useEffect, useRef } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import {
  computeCollectionBounds,
  computeFeatureBbox,
  intersectsBbox,
  normalizeGeoJsonFeatureCollection,
  type FeatureBbox,
  type NormalizedFeatureCollection,
} from '@/lib/iup-geojson';

interface WiupLayerProps {
  visible?: boolean;
  geojsonData?: NormalizedFeatureCollection | null;
  fitBoundsKey?: number;
  selectedFeatureId?: string | null;
  onFeatureSelect?: (id: string | null) => void;
  filterProvinsi?: string;
  filterKabupaten?: string;
  filterJenisIzin?: string;
  filterKomoditas?: string;
  filteredIds?: Set<string> | null;
}

declare global {
  var __WIUP_MAP_GEOJSON_CACHE__: NormalizedFeatureCollection | undefined;
}

const DIRECT_RENDER_THRESHOLD = 3000;
const DEFAULT_FALLBACK_BOUNDS = {
  swLng: 114.5,
  swLat: -3.0,
  neLng: 119.5,
  neLat: 2.0,
};

function escapeHtml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getRawPropValue(props: Record<string, any> | null, keys: string[], fallback = '-'): string {
  if (!props) return fallback;
  for (const key of keys) {
    const val = props[key];
    if (val != null && String(val).trim() !== '' && String(val).trim() !== '-') {
      return String(val).trim();
    }
  }
  return fallback;
}

function getFeatureId(feature: google.maps.Data.Feature): string {
  return String(
    feature.getId() ||
      feature.getProperty('objectid') ||
      feature.getProperty('OBJECTID') ||
      feature.getProperty('id') ||
      ''
  );
}

function getPropValue(feature: google.maps.Data.Feature, keys: string[], fallback = '-'): string {
  for (const key of keys) {
    const val = feature.getProperty(key);
    if (val != null && String(val).trim() !== '' && String(val).trim() !== '-') {
      return String(val).trim();
    }
  }
  return fallback;
}

/**
 * Generates distinct, high-contrast color symbology based on Jenis Izin and Komoditas
 */
export function getFeatureSymbologyColor(jenisIzin: string, komoditas: string): string {
  const izinUpper = (jenisIzin || '').trim().toUpperCase();
  const komUpper = (komoditas || '').trim().toUpperCase();

  if (izinUpper.includes('OPERASI PRODUKSI') || izinUpper.includes('IUP OP') || izinUpper === 'OP') {
    if (komUpper.includes('BATUBARA')) return '#1e293b';
    if (komUpper.includes('NIKEL')) return '#ea580c';
    if (komUpper.includes('EMAS')) return '#d97706';
    return '#2563eb';
  }

  if (izinUpper.includes('EKSPLORASI')) {
    if (komUpper.includes('BATUBARA')) return '#475569';
    if (komUpper.includes('NIKEL')) return '#b91c1c';
    return '#ef4444';
  }

  if (izinUpper.includes('IPR') || izinUpper.includes('RAKYAT')) return '#f59e0b';
  if (izinUpper.includes('SIPB') || izinUpper.includes('BATUAN')) return '#06b6d4';
  if (izinUpper.includes('PKP2B')) return '#7c3aed';
  if (izinUpper.includes('KK') || izinUpper.includes('KONTRAK KARYA')) return '#d946ef';
  if (izinUpper.includes('IUPK') || izinUpper.includes('KHUSUS')) return '#059669';
  if (izinUpper.includes('IUJP') || izinUpper.includes('JASA')) return '#4338ca';

  const keyStr = izinUpper || 'LAINNYA';
  let hash = 0;
  for (let i = 0; i < keyStr.length; i++) {
    hash = keyStr.charCodeAt(i) + ((hash << 5) - hash);
  }

  const hue = Math.abs(hash) % 360;
  const saturation = 75 + (Math.abs(hash >> 3) % 20);
  const lightness = 42 + (Math.abs(hash >> 5) % 15);

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * Creates enlarged, white-text detailed InfoWindow HTML popup for WIUP features
 */
function createWiupInfoWindowHtml(feature: google.maps.Data.Feature): string {
  const namaUsaha = getPropValue(feature, ['nama_usaha', 'NAMA_USAHA', 'NAMA_PERUSAHAAN', 'nama_perusahaan', 'PERUSAHAAN', 'nama_iup', 'NAMA_IUP', 'Name', 'name']);
  const badanUsaha = getPropValue(feature, ['badan_usah', 'badan_usaha', 'BADAN_USAHA', 'BADAN_USAH'], '');
  const komoditas = getPropValue(feature, ['komoditas', 'KOMODITAS']);
  const lokasi = getPropValue(feature, ['lokasi', 'LOKASI', 'LOKASI_IZIN', 'kecamatan', 'KECAMATAN']);
  const jenisIzin = getPropValue(feature, ['jenis_izin', 'JENIS_IZIN', 'IZIN', 'izin']);
  const skIup = getPropValue(feature, ['sk_iup', 'SK_IUP', 'NO_SK', 'NOMOR_SK']);
  const pejabat = getPropValue(feature, ['pejabat', 'PEJABAT', 'PEMBERI_IZIN']);
  const prov = getPropValue(feature, ['nama_prov', 'NAMA_PROV', 'provinsi', 'PROVINSI', 'PROV']);
  const kab = getPropValue(feature, ['nama_kab', 'NAMA_KAB', 'kabupaten', 'KABUPATEN', 'KAB']);
  const kegiatan = getPropValue(feature, ['kegiatan', 'KEGIATAN', 'tahapan', 'TAHAPAN']);
  const luas = getPropValue(feature, ['luas_sk', 'LUAS_SK', 'luas', 'LUAS']);
  const tglBerlaku = getPropValue(feature, ['tgl_berlak', 'TGL_BERLAK', 'tanggal_berlaku', 'TANGGAL_BERLAKU']).split(' ')[0];
  const tglBerakhir = getPropValue(feature, ['tgl_akhir', 'TGL_AKHIR', 'tanggal_berakhir', 'TANGGAL_BERAKHIR']).split(' ')[0];

  const companyTitle = escapeHtml(
    `${badanUsaha} ${namaUsaha !== '-' ? namaUsaha : 'Izin Usaha Pertambangan'}`.trim()
  );

  return `
    <div style="
      font-family: system-ui, -apple-system, sans-serif;
      min-width: 300px;
      max-width: 380px;
      padding: 16px;
      background: #0f172a;
      color: #ffffff;
      border-radius: 12px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4);
      border: 1px solid #334155;
      line-height: 1.4;
      text-align: left;
    ">
      <div style="border-bottom: 1px solid #334155; padding-bottom: 10px; margin-bottom: 12px;">
        <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 6px;">
          <span style="background: #2563eb; color: #ffffff; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
            ${escapeHtml(jenisIzin)}
          </span>
          <span style="background: #059669; color: #ffffff; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
            ${escapeHtml(komoditas)}
          </span>
        </div>
        <h3 style="margin: 0; font-size: 15px; font-weight: 700; color: #ffffff; word-break: break-word;">
          ${companyTitle}
        </h3>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; font-size: 12px; color: #ffffff;">
        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">No. SK IUP</span>
          <span style="font-weight: 500; color: #ffffff; word-break: break-all;">${escapeHtml(skIup)}</span>
        </div>

        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Pejabat / Pemberi Izin</span>
          <span style="font-weight: 500; color: #ffffff;">${escapeHtml(pejabat)}</span>
        </div>

        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Provinsi</span>
          <span style="font-weight: 500; color: #ffffff;">${escapeHtml(prov)}</span>
        </div>

        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Kabupaten</span>
          <span style="font-weight: 500; color: #ffffff;">${escapeHtml(kab)}</span>
        </div>

        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Tgl Berlaku - Berakhir</span>
          <span style="font-weight: 500; color: #ffffff;">${escapeHtml(tglBerlaku)} s/d ${escapeHtml(tglBerakhir)}</span>
        </div>

        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Luas Wilayah</span>
          <span style="font-weight: 500; color: #ffffff;">${luas !== '-' ? `${escapeHtml(luas)} Ha` : '-'}</span>
        </div>

        <div style="grid-column: span 2;">
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Kegiatan</span>
          <span style="font-weight: 500; color: #ffffff;">${escapeHtml(kegiatan)}</span>
        </div>

        <div style="grid-column: span 2; border-top: 1px solid #334155; padding-top: 8px; margin-top: 2px;">
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Lokasi Detil</span>
          <span style="font-weight: 500; color: #ffffff; word-break: break-word;">${escapeHtml(lokasi)}</span>
        </div>
      </div>
    </div>
  `;
}

export function WiupLayer({
  visible = true,
  geojsonData = null,
  fitBoundsKey = 0,
  selectedFeatureId,
  onFeatureSelect,
  filterProvinsi = 'ALL',
  filterKabupaten = 'ALL',
  filterJenisIzin = 'ALL',
  filterKomoditas = 'ALL',
  filteredIds = null,
}: WiupLayerProps) {
  const map = useMap();
  const dataLayerRef = useRef<google.maps.Data | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const activeCollectionRef = useRef<NormalizedFeatureCollection | null>(null);
  const precomputedBboxesRef = useRef<FeatureBbox[]>([]);
  const lastFitBoundsKeyRef = useRef<number>(0);
  const lastBboxKeyRef = useRef<string>('');

  const onFeatureSelectRef = useRef(onFeatureSelect);
  useEffect(() => {
    onFeatureSelectRef.current = onFeatureSelect;
  }, [onFeatureSelect]);

  const selectedFeatureIdRef = useRef(selectedFeatureId);
  useEffect(() => {
    selectedFeatureIdRef.current = selectedFeatureId;
  }, [selectedFeatureId]);

  const filtersRef = useRef({
    filterProvinsi,
    filterKabupaten,
    filterJenisIzin,
    filterKomoditas,
    filteredIds,
  });
  filtersRef.current = {
    filterProvinsi,
    filterKabupaten,
    filterJenisIzin,
    filterKomoditas,
    filteredIds,
  };

  const getStyleForFeature = (feature: google.maps.Data.Feature): google.maps.Data.StyleOptions => {
    const {
      filterProvinsi: fProv,
      filterKabupaten: fKab,
      filterJenisIzin: fIzin,
      filterKomoditas: fKom,
      filteredIds: fIds,
    } = filtersRef.current;

    const featId = getFeatureId(feature);
    if (fIds && featId && !fIds.has(featId)) {
      return { visible: false };
    }

    const prov = getPropValue(feature, ['nama_prov', 'NAMA_PROV', 'provinsi', 'PROVINSI', 'PROV']);
    const kab = getPropValue(feature, ['nama_kab', 'NAMA_KAB', 'kabupaten', 'KABUPATEN', 'KAB']);
    const izin = getPropValue(feature, ['jenis_izin', 'JENIS_IZIN', 'IZIN', 'izin']);
    const kom = getPropValue(feature, ['komoditas', 'KOMODITAS']);

    const matchProv = !fProv || fProv === 'ALL' || prov === fProv;
    const matchKab = !fKab || fKab === 'ALL' || kab === fKab;
    const matchIzin = !fIzin || fIzin === 'ALL' || izin === fIzin;
    const matchKom = !fKom || fKom === 'ALL' || kom === fKom;

    if (!matchProv || !matchKab || !matchIzin || !matchKom) {
      return { visible: false };
    }

    const isSelected = Boolean(selectedFeatureIdRef.current && featId === String(selectedFeatureIdRef.current));
    const warnaPoligon = getFeatureSymbologyColor(izin, kom);

    return {
      visible: true,
      fillColor: warnaPoligon,
      fillOpacity: isSelected ? 0.92 : 0.72,
      strokeColor: isSelected ? '#00ffff' : '#ffffff',
      strokeWeight: isSelected ? 3.5 : 1.5,
      zIndex: isSelected ? 50 : 10,
      clickable: true,
    };
  };

  // Initialize Data Layer and listeners once per map/visibility
  useEffect(() => {
    if (!map || !visible) return;

    const currentMap = map;
    const dataLayer = new google.maps.Data();
    const infoWindow = new google.maps.InfoWindow();
    dataLayerRef.current = dataLayer;
    infoWindowRef.current = infoWindow;

    dataLayer.setStyle(getStyleForFeature);
    dataLayer.setMap(currentMap);

    const clickListener = dataLayer.addListener('click', (event: google.maps.Data.MouseEvent) => {
      const feat = event.feature;
      const featId = getFeatureId(feat);

      if (onFeatureSelectRef.current && featId) {
        onFeatureSelectRef.current(featId);
      }

      infoWindow.setContent(createWiupInfoWindowHtml(feat));
      infoWindow.setPosition(event.latLng);
      infoWindow.open(currentMap);
    });

    const mouseOverListener = dataLayer.addListener('mouseover', (event: google.maps.Data.MouseEvent) => {
      dataLayer.overrideStyle(event.feature, { fillOpacity: 0.95, strokeWeight: 3 });
    });

    const mouseOutListener = dataLayer.addListener('mouseout', (event: google.maps.Data.MouseEvent) => {
      dataLayer.revertStyle(event.feature);
    });

    const matchesRawFilters = (f: NormalizedFeatureCollection['features'][number]) => {
      const {
        filterProvinsi: fProv,
        filterKabupaten: fKab,
        filterJenisIzin: fIzin,
        filterKomoditas: fKom,
        filteredIds: fIds,
      } = filtersRef.current;

      const featId = String(f.id ?? '');
      if (fIds && featId && !fIds.has(featId)) return false;

      const props = f.properties;
      const prov = getRawPropValue(props, ['nama_prov', 'NAMA_PROV', 'provinsi', 'PROVINSI', 'PROV']);
      const kab = getRawPropValue(props, ['nama_kab', 'NAMA_KAB', 'kabupaten', 'KABUPATEN', 'KAB']);
      const izin = getRawPropValue(props, ['jenis_izin', 'JENIS_IZIN', 'IZIN', 'izin']);
      const kom = getRawPropValue(props, ['komoditas', 'KOMODITAS']);

      const matchProv = !fProv || fProv === 'ALL' || prov === fProv;
      const matchKab = !fKab || fKab === 'ALL' || kab === fKab;
      const matchIzin = !fIzin || fIzin === 'ALL' || izin === fIzin;
      const matchKom = !fKom || fKom === 'ALL' || kom === fKom;
      return matchProv && matchKab && matchIzin && matchKom;
    };

    const idleListener = currentMap.addListener('idle', () => {
      const collection = activeCollectionRef.current;
      if (!collection || collection.features.length <= DIRECT_RENDER_THRESHOLD) return;

      const bounds = currentMap.getBounds();
      if (!bounds) return;

      const sw = bounds.getSouthWest();
      const ne = bounds.getNorthEast();
      const latMargin = (ne.lat() - sw.lat()) * 0.15;
      const lngMargin = (ne.lng() - sw.lng()) * 0.15;
      const swLng = sw.lng() - lngMargin;
      const swLat = sw.lat() - latMargin;
      const neLng = ne.lng() + lngMargin;
      const neLat = ne.lat() + latMargin;

      const bboxKey = `${swLng.toFixed(3)},${swLat.toFixed(3)},${neLng.toFixed(3)},${neLat.toFixed(3)}`;
      if (bboxKey === lastBboxKeyRef.current) return;
      lastBboxKeyRef.current = bboxKey;

      const bboxes = precomputedBboxesRef.current;
      const selectedId = selectedFeatureIdRef.current ? String(selectedFeatureIdRef.current) : null;

      const viewportFeatures = collection.features.filter((f, idx) => {
        if (selectedId && String(f.id) === selectedId) return true;
        if (!matchesRawFilters(f)) return false;
        const b = bboxes[idx];
        if (!b || b.minLng === Infinity) return true;
        return intersectsBbox(b, swLng, swLat, neLng, neLat);
      });

      dataLayer.forEach((f) => dataLayer.remove(f));
      dataLayer.addGeoJson({
        type: 'FeatureCollection',
        features: viewportFeatures,
      });
      dataLayer.setStyle(getStyleForFeature);
    });

    return () => {
      try {
        google.maps.event.removeListener(idleListener);
        google.maps.event.removeListener(mouseOverListener);
        google.maps.event.removeListener(mouseOutListener);
        google.maps.event.removeListener(clickListener);
        infoWindow.close();
        dataLayer.setMap(null);
        dataLayerRef.current = null;
        infoWindowRef.current = null;
      } catch {
        // Suppress cleanup error
      }
    };
  }, [map, visible]);

  // Populate Data Layer from passed geojsonData or fallback /api/wiup
  useEffect(() => {
    if (!map || !visible || !dataLayerRef.current) return;
    const dataLayer = dataLayerRef.current;
    let isMounted = true;

    function renderCollection(collection: NormalizedFeatureCollection) {
      if (!isMounted || !dataLayerRef.current) return;
      activeCollectionRef.current = collection;
      precomputedBboxesRef.current = collection.features.map((f) => computeFeatureBbox(f));
      globalThis.__WIUP_MAP_GEOJSON_CACHE__ = collection;
      lastBboxKeyRef.current = '';

      dataLayer.forEach((f) => dataLayer.remove(f));

      if (collection.features.length <= DIRECT_RENDER_THRESHOLD) {
        dataLayer.addGeoJson(collection);
      } else {
        const bounds = map?.getBounds();
        let swLng = DEFAULT_FALLBACK_BOUNDS.swLng;
        let swLat = DEFAULT_FALLBACK_BOUNDS.swLat;
        let neLng = DEFAULT_FALLBACK_BOUNDS.neLng;
        let neLat = DEFAULT_FALLBACK_BOUNDS.neLat;

        if (bounds) {
          const sw = bounds.getSouthWest();
          const ne = bounds.getNorthEast();
          const latMargin = (ne.lat() - sw.lat()) * 0.15;
          const lngMargin = (ne.lng() - sw.lng()) * 0.15;
          swLng = sw.lng() - lngMargin;
          swLat = sw.lat() - latMargin;
          neLng = ne.lng() + lngMargin;
          neLat = ne.lat() + latMargin;
        }

        lastBboxKeyRef.current = `${swLng.toFixed(3)},${swLat.toFixed(3)},${neLng.toFixed(3)},${neLat.toFixed(3)}`;
        const selectedId = selectedFeatureIdRef.current ? String(selectedFeatureIdRef.current) : null;
        const viewportFeatures = collection.features.filter((f, idx) => {
          if (selectedId && String(f.id) === selectedId) return true;
          const b = precomputedBboxesRef.current[idx];
          if (!b || b.minLng === Infinity) return true;
          return intersectsBbox(b, swLng, swLat, neLng, neLat);
        });
        dataLayer.addGeoJson({ type: 'FeatureCollection', features: viewportFeatures });
      }

      dataLayer.setStyle(getStyleForFeature);

      if (fitBoundsKey > 0 && fitBoundsKey !== lastFitBoundsKeyRef.current) {
        lastFitBoundsKeyRef.current = fitBoundsKey;
        const collBounds = computeCollectionBounds(collection.features);
        if (collBounds && map) {
          const gBounds = new google.maps.LatLngBounds(
            { lat: collBounds.minLat, lng: collBounds.minLng },
            { lat: collBounds.maxLat, lng: collBounds.maxLng }
          );
          map.fitBounds(gBounds);
        }
      }
    }

    if (geojsonData && Array.isArray(geojsonData.features)) {
      renderCollection(geojsonData);
      return () => {
        isMounted = false;
      };
    }

    // Standalone fallback when WiupLayer is used without geojsonData prop
    async function loadFallbackGeoJson() {
      if (globalThis.__WIUP_MAP_GEOJSON_CACHE__) {
        renderCollection(globalThis.__WIUP_MAP_GEOJSON_CACHE__);
        return;
      }

      for (const url of ['/api/wiup', '/data/WIUP_Indonesia.geojson']) {
        try {
          const res = await fetch(url);
          if (res.ok) {
            const raw = await res.json();
            if (!isMounted) return;
            const normalized = normalizeGeoJsonFeatureCollection(raw);
            renderCollection(normalized);
            return;
          }
        } catch (err) {
          console.warn(`Failed loading WIUP GeoJSON from ${url}:`, err);
        }
      }
    }

    loadFallbackGeoJson();

    return () => {
      isMounted = false;
    };
  }, [map, visible, geojsonData, fitBoundsKey]);

  // Dynamic filter & selection style refresh
  useEffect(() => {
    const dataLayer = dataLayerRef.current;
    if (!dataLayer) return;

    const collection = activeCollectionRef.current;
    if (collection && collection.features.length > DIRECT_RENDER_THRESHOLD) {
      const hasFilter =
        (filterProvinsi && filterProvinsi !== 'ALL') ||
        (filterKabupaten && filterKabupaten !== 'ALL') ||
        (filterJenisIzin && filterJenisIzin !== 'ALL') ||
        (filterKomoditas && filterKomoditas !== 'ALL') ||
        Boolean(filteredIds);

      if (hasFilter) {
        const matching = collection.features.filter((f) => {
          const featId = String(f.id ?? '');
          if (filteredIds && featId && !filteredIds.has(featId)) return false;
          const props = f.properties;
          const prov = getRawPropValue(props, ['nama_prov', 'NAMA_PROV', 'provinsi', 'PROVINSI', 'PROV']);
          const kab = getRawPropValue(props, ['nama_kab', 'NAMA_KAB', 'kabupaten', 'KABUPATEN', 'KAB']);
          const izin = getRawPropValue(props, ['jenis_izin', 'JENIS_IZIN', 'IZIN', 'izin']);
          const kom = getRawPropValue(props, ['komoditas', 'KOMODITAS']);
          return (
            (!filterProvinsi || filterProvinsi === 'ALL' || prov === filterProvinsi) &&
            (!filterKabupaten || filterKabupaten === 'ALL' || kab === filterKabupaten) &&
            (!filterJenisIzin || filterJenisIzin === 'ALL' || izin === filterJenisIzin) &&
            (!filterKomoditas || filterKomoditas === 'ALL' || kom === filterKomoditas)
          );
        });

        if (matching.length <= DIRECT_RENDER_THRESHOLD) {
          dataLayer.forEach((f) => dataLayer.remove(f));
          dataLayer.addGeoJson({ type: 'FeatureCollection', features: matching });
          if ((filterProvinsi !== 'ALL' || filterKabupaten !== 'ALL') && map && matching.length > 0 && !selectedFeatureIdRef.current) {
            const b = computeCollectionBounds(matching);
            if (b) {
              map.fitBounds(
                new google.maps.LatLngBounds(
                  { lat: b.minLat, lng: b.minLng },
                  { lat: b.maxLat, lng: b.maxLng }
                )
              );
            }
          }
        }
      } else {
        // Reset back to current viewport slice when filters are cleared
        lastBboxKeyRef.current = '';
        if (map) {
          google.maps.event.trigger(map, 'idle');
        }
      }
    }

    dataLayer.setStyle(getStyleForFeature);
  }, [map, filterProvinsi, filterKabupaten, filterJenisIzin, filterKomoditas, filteredIds, selectedFeatureId]);

  // Zoom & Highlight polygon when a row is selected in the table
  useEffect(() => {
    if (!map || !dataLayerRef.current) return;

    if (!selectedFeatureId) {
      infoWindowRef.current?.close();
      dataLayerRef.current.setStyle(getStyleForFeature);
      return;
    }

    let targetFeature: google.maps.Data.Feature | null = null;

    dataLayerRef.current.forEach((feature) => {
      if (getFeatureId(feature) === String(selectedFeatureId)) {
        targetFeature = feature;
      }
    });

    if (!targetFeature && activeCollectionRef.current) {
      const rawFeat = activeCollectionRef.current.features.find(
        (f) => String(f.id) === String(selectedFeatureId)
      );
      if (rawFeat) {
        try {
          const added = dataLayerRef.current.addGeoJson({
            type: 'FeatureCollection',
            features: [rawFeat],
          });
          if (added && added.length > 0) {
            targetFeature = added[0];
          }
        } catch (e) {
          console.warn('Error adding raw feature to dataLayer:', e);
        }
      }
    }

    if (targetFeature) {
      const bounds = new google.maps.LatLngBounds();
      const feat = targetFeature as google.maps.Data.Feature;
      feat.getGeometry()?.forEachLatLng((latLng) => {
        bounds.extend(latLng);
      });

      if (!bounds.isEmpty()) {
        map.fitBounds(bounds);
      }

      dataLayerRef.current.setStyle(getStyleForFeature);

      if (infoWindowRef.current) {
        const center = bounds.isEmpty() ? map.getCenter() : bounds.getCenter();
        if (center) {
          infoWindowRef.current.setContent(createWiupInfoWindowHtml(feat));
          infoWindowRef.current.setPosition(center);
          infoWindowRef.current.open(map);
        }
      }
    }
  }, [map, selectedFeatureId]);

  return null;
}
