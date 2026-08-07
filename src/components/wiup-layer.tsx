'use client';

import { useEffect, useRef } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import { useFirebase } from '@/firebase/provider';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';

interface WiupLayerProps {
  visible?: boolean;
  selectedFeatureId?: string | null;
  onFeatureSelect?: (id: string | null) => void;
  filterProvinsi?: string;
  filterKabupaten?: string;
  filterJenisIzin?: string;
  filterKomoditas?: string;
}

declare global {
  var __WIUP_MAP_GEOJSON_CACHE__: any;
}

const DEFAULT_WIUP_URL =
  'https://firebasestorage.googleapis.com/v0/b/studio-7050084680-2c4aa.firebasestorage.app/o/WIUP_Indonesia.geojson?alt=media';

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

  if (izinUpper.includes('IPR') || izinUpper.includes('RAKYAT')) {
    return '#f59e0b';
  }

  if (izinUpper.includes('SIPB') || izinUpper.includes('BATUAN')) {
    return '#06b6d4';
  }

  if (izinUpper.includes('PKP2B')) {
    return '#7c3aed';
  }

  if (izinUpper.includes('KK') || izinUpper.includes('KONTRAK KARYA')) {
    return '#d946ef';
  }

  if (izinUpper.includes('IUPK') || izinUpper.includes('KHUSUS')) {
    return '#059669';
  }

  if (izinUpper.includes('IUJP') || izinUpper.includes('JASA')) {
    return '#4338ca';
  }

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
  const getProp = (key: string) => {
    const val = feature.getProperty(key);
    return val != null && String(val).trim() !== '' && String(val).trim() !== '-' ? String(val) : '-';
  };

  const namaUsaha = getProp('nama_usaha') !== '-' ? getProp('nama_usaha') : getProp('NAMA_USAHA');
  const badanUsaha = getProp('badan_usah') !== '-' ? getProp('badan_usah') : (getProp('badan_usaha') !== '-' ? getProp('badan_usaha') : getProp('BADAN_USAHA'));
  const komoditas = getProp('komoditas') !== '-' ? getProp('komoditas') : getProp('KOMODITAS');
  const lokasi = getProp('lokasi') !== '-' ? getProp('lokasi') : getProp('LOKASI');
  const jenisIzin = getProp('jenis_izin') !== '-' ? getProp('jenis_izin') : getProp('JENIS_IZIN');
  const skIup = getProp('sk_iup') !== '-' ? getProp('sk_iup') : getProp('SK_IUP');
  const pejabat = getProp('pejabat') !== '-' ? getProp('pejabat') : getProp('PEJABAT');
  const prov = getProp('nama_prov') !== '-' ? getProp('nama_prov') : getProp('provinsi');
  const kab = getProp('nama_kab') !== '-' ? getProp('nama_kab') : getProp('kabupaten');
  const kegiatan = getProp('kegiatan') !== '-' ? getProp('kegiatan') : getProp('KEGIATAN');
  const luas = getProp('luas_sk') !== '-' ? getProp('luas_sk') : getProp('luas');
  const tglBerlaku = getProp('tgl_berlak') !== '-' ? getProp('tgl_berlak') : getProp('tanggal_berlaku');
  const tglBerakhir = getProp('tgl_akhir') !== '-' ? getProp('tgl_akhir') : getProp('tanggal_berakhir');

  const companyTitle = `${badanUsaha !== '-' ? badanUsaha : ''} ${namaUsaha !== '-' ? namaUsaha : 'Izin Usaha Pertambangan'}`.trim();

  return `
    <div style="
      font-family: system-ui, -apple-system, sans-serif;
      min-width: 320px;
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
      <!-- Header Badges & Title -->
      <div style="border-bottom: 1px solid #334155; padding-bottom: 10px; margin-bottom: 12px;">
        <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 6px;">
          <span style="background: #2563eb; color: #ffffff; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
            ${jenisIzin}
          </span>
          <span style="background: #059669; color: #ffffff; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
            ${komoditas}
          </span>
        </div>
        <h3 style="margin: 0; font-size: 15px; font-weight: 700; color: #ffffff; word-break: break-word;">
          ${companyTitle}
        </h3>
      </div>

      <!-- Detail Grid (Putih & Rapi) -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; font-size: 12px; color: #ffffff;">
        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">No. SK IUP</span>
          <span style="font-weight: 500; color: #ffffff; word-break: break-all;">${skIup}</span>
        </div>

        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Pejabat / Pemberi Izin</span>
          <span style="font-weight: 500; color: #ffffff;">${pejabat}</span>
        </div>

        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Provinsi</span>
          <span style="font-weight: 500; color: #ffffff;">${prov}</span>
        </div>

        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Kabupaten</span>
          <span style="font-weight: 500; color: #ffffff;">${kab}</span>
        </div>

        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Tgl Berlaku - Berakhir</span>
          <span style="font-weight: 500; color: #ffffff;">${tglBerlaku} s/d ${tglBerakhir}</span>
        </div>

        <div>
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Luas Wilayah</span>
          <span style="font-weight: 500; color: #ffffff;">${luas !== '-' ? `${luas} Ha` : '-'}</span>
        </div>

        <div style="grid-column: span 2;">
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Kegiatan</span>
          <span style="font-weight: 500; color: #ffffff;">${kegiatan}</span>
        </div>

        <div style="grid-column: span 2; border-top: 1px solid #334155; padding-top: 8px; margin-top: 2px;">
          <span style="display: block; font-size: 10px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Lokasi Detil</span>
          <span style="font-weight: 500; color: #ffffff; word-break: break-word;">${lokasi}</span>
        </div>
      </div>
    </div>
  `;
}

export function WiupLayer({
  visible = true,
  selectedFeatureId,
  onFeatureSelect,
  filterProvinsi = 'ALL',
  filterKabupaten = 'ALL',
  filterJenisIzin = 'ALL',
  filterKomoditas = 'ALL',
}: WiupLayerProps) {
  const map = useMap();
  const { firebaseApp } = useFirebase();
  const dataLayerRef = useRef<google.maps.Data | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);

  const onFeatureSelectRef = useRef(onFeatureSelect);
  useEffect(() => {
    onFeatureSelectRef.current = onFeatureSelect;
  }, [onFeatureSelect]);

  const getStyleForFeature = (feature: google.maps.Data.Feature): google.maps.Data.StyleOptions => {
    const prov = String(feature.getProperty('nama_prov') || feature.getProperty('provinsi') || feature.getProperty('PROVINSI') || '');
    const kab = String(feature.getProperty('nama_kab') || feature.getProperty('kabupaten') || feature.getProperty('KABUPATEN') || '');
    const izin = String(feature.getProperty('jenis_izin') || feature.getProperty('JENIS_IZIN') || '');
    const kom = String(feature.getProperty('komoditas') || feature.getProperty('KOMODITAS') || '');

    const matchProv = !filterProvinsi || filterProvinsi === 'ALL' || prov === filterProvinsi;
    const matchKab = !filterKabupaten || filterKabupaten === 'ALL' || kab === filterKabupaten;
    const matchIzin = !filterJenisIzin || filterJenisIzin === 'ALL' || izin === filterJenisIzin;
    const matchKom = !filterKomoditas || filterKomoditas === 'ALL' || kom === filterKomoditas;

    if (!matchProv || !matchKab || !matchIzin || !matchKom) {
      return { visible: false };
    }

    const warnaPoligon = getFeatureSymbologyColor(izin, kom);

    return {
      visible: true,
      fillColor: warnaPoligon,
      fillOpacity: 0.75,
      strokeColor: '#ffffff',
      strokeWeight: 1.5,
      clickable: true,
    };
  };

  useEffect(() => {
    if (!map || !visible) return;

    const currentMap = map;
    const dataLayer = new google.maps.Data();
    const infoWindow = new google.maps.InfoWindow();
    dataLayerRef.current = dataLayer;
    infoWindowRef.current = infoWindow;

    // Data-Driven Dynamic Symbology & Visibility Filtering
    dataLayer.setStyle(getStyleForFeature);

    // Labeling Interaktif (InfoWindow) & Selection Trigger saat poligon diklik
    const clickListener = dataLayer.addListener('click', (event: google.maps.Data.MouseEvent) => {
      const feat = event.feature;
      const featId = String(
        feat.getId() ||
          feat.getProperty('objectid') ||
          feat.getProperty('OBJECTID') ||
          feat.getProperty('id') ||
          ''
      );

      if (onFeatureSelectRef.current && featId) {
        onFeatureSelectRef.current(featId);
      }

      const contentString = createWiupInfoWindowHtml(feat);
      infoWindow.setContent(contentString);
      infoWindow.setPosition(event.latLng);
      infoWindow.open(currentMap);
    });

    // Efek hover
    const mouseOverListener = dataLayer.addListener('mouseover', (event: google.maps.Data.MouseEvent) => {
      dataLayer.overrideStyle(event.feature, { fillOpacity: 0.95, strokeWeight: 3 });
    });

    const mouseOutListener = dataLayer.addListener('mouseout', (event: google.maps.Data.MouseEvent) => {
      dataLayer.revertStyle(event.feature);
    });

    let isMounted = true;
    let lastBboxStr = '';

    async function fetchViewportGeoJson(bboxStr: string) {
      try {
        const res = await fetch(`/api/wiup?bbox=${encodeURIComponent(bboxStr)}`);
        if (res.ok) {
          const geojson = await res.json();
          if (!isMounted) return;

          // Clear previous features to keep memory usage minimal
          dataLayer.forEach((f) => {
            dataLayer.remove(f);
          });

          const addedFeatures = dataLayer.addGeoJson(geojson);
          console.log(`Viewport Spatial Filter [${bboxStr}]: Rendered ${addedFeatures?.length || 0} features.`);
          dataLayer.setMap(currentMap);
        }
      } catch (e) {
        console.warn('Failed to load Viewport Bbox GeoJSON:', e);
      }
    }

    // Google Maps 'idle' event listener to detect current Viewport Bounding Box
    const idleListener = currentMap.addListener('idle', () => {
      if (!isMounted) return;
      const bounds = currentMap.getBounds();
      if (!bounds) return;

      const sw = bounds.getSouthWest();
      const ne = bounds.getNorthEast();

      // Add a 15% margin padding to bbox so adjacent polygons render seamlessly
      const latMargin = (ne.lat() - sw.lat()) * 0.15;
      const lngMargin = (ne.lng() - sw.lng()) * 0.15;

      const swLat = sw.lat() - latMargin;
      const swLng = sw.lng() - lngMargin;
      const neLat = ne.lat() + latMargin;
      const neLng = ne.lng() + lngMargin;

      const bboxStr = `${swLng.toFixed(4)},${swLat.toFixed(4)},${neLng.toFixed(4)},${neLat.toFixed(4)}`;
      if (bboxStr === lastBboxStr) return;
      lastBboxStr = bboxStr;

      fetchViewportGeoJson(bboxStr);
    });

    async function loadInitialGeoJson() {
      // Trigger initial bbox fetch if bounds are already available
      const initialBounds = currentMap.getBounds();
      if (initialBounds) {
        const sw = initialBounds.getSouthWest();
        const ne = initialBounds.getNorthEast();
        const bboxStr = `${sw.lng().toFixed(4)},${sw.lat().toFixed(4)},${ne.lng().toFixed(4)},${ne.lat().toFixed(4)}`;
        fetchViewportGeoJson(bboxStr);
        return;
      }

      // Fallback: Instant zero-latency rendering from in-memory GeoJSON cache if bounds not ready
      if (globalThis.__WIUP_MAP_GEOJSON_CACHE__) {
        try {
          const features = dataLayer.addGeoJson(globalThis.__WIUP_MAP_GEOJSON_CACHE__);
          console.log(`Instantly loaded ${features?.length || 0} WIUP features from memory cache.`);
          dataLayer.setMap(currentMap);
          return;
        } catch (cacheErr) {
          console.warn('Failed to load from memory cache, re-fetching:', cacheErr);
        }
      }

      try {
        if (!isMounted) return;
        const res = await fetch('/api/wiup', {
          headers: { 'Cache-Control': 'max-age=86400' },
        });
        if (res.ok) {
          const geojson = await res.json();
          if (!isMounted) return;
          globalThis.__WIUP_MAP_GEOJSON_CACHE__ = geojson;
          const features = dataLayer.addGeoJson(geojson);
          console.log(`Loaded ${features?.length || 0} WIUP GeoJSON features via /api/wiup.`);
          dataLayer.setMap(currentMap);
          return;
        }
      } catch (e) {
        console.warn('API route /api/wiup failed, falling back to direct URL load:', e);
      }

      try {
        let downloadUrl = DEFAULT_WIUP_URL;
        if (firebaseApp) {
          try {
            const storage = getStorage(firebaseApp);
            const storageRef = ref(storage, 'WIUP_Indonesia.geojson');
            downloadUrl = await getDownloadURL(storageRef);
          } catch (storageErr) {
            console.warn('Fallback to default HTTP URL for WIUP GeoJSON:', storageErr);
          }
        }

        if (!isMounted) return;

        dataLayer.loadGeoJson(downloadUrl, undefined, (features) => {
          if (!isMounted) return;
          console.log(`Loaded ${features?.length || 0} WIUP GeoJSON features with combined symbology.`);
        });

        dataLayer.setMap(currentMap);
      } catch (err) {
        console.error('Error loading WIUP GeoJSON layer:', err);
      }
    }

    loadInitialGeoJson();

    return () => {
      isMounted = false;
      try {
        google.maps.event.removeListener(idleListener);
        google.maps.event.removeListener(mouseOverListener);
        google.maps.event.removeListener(mouseOutListener);
        google.maps.event.removeListener(clickListener);
        infoWindow.close();
        dataLayer.setMap(null);
        dataLayerRef.current = null;
        infoWindowRef.current = null;
      } catch (err) {
        // Suppress cleanup error
      }
    };
  }, [map, visible, firebaseApp]);

  // Dynamic filter effect for map polygon features
  useEffect(() => {
    if (!dataLayerRef.current) return;
    dataLayerRef.current.setStyle(getStyleForFeature);
  }, [filterProvinsi, filterKabupaten, filterJenisIzin, filterKomoditas]);

  // Effect to Zoom & Highlight polygon when a row is selected in the table
  useEffect(() => {
    if (!map || !dataLayerRef.current || !selectedFeatureId) return;

    let targetFeature: google.maps.Data.Feature | null = null;

    dataLayerRef.current.forEach((feature) => {
      const objId = String(
        feature.getId() ||
          feature.getProperty('objectid') ||
          feature.getProperty('OBJECTID') ||
          feature.getProperty('id') ||
          ''
      );
      if (objId === String(selectedFeatureId)) {
        targetFeature = feature;
      }
    });

    // If target feature isn't in current viewport dataLayer, check memory cache
    if (!targetFeature && globalThis.__WIUP_MAP_GEOJSON_CACHE__) {
      const rawFeat = globalThis.__WIUP_MAP_GEOJSON_CACHE__.features?.find(
        (f: any) =>
          String(f.id || f.properties?.objectid || f.properties?.OBJECTID || f.properties?.id) ===
          String(selectedFeatureId)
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

      dataLayerRef.current.revertStyle();
      dataLayerRef.current.overrideStyle(feat, { fillOpacity: 0.95, strokeWeight: 3.5, strokeColor: '#00ffff' });

      if (infoWindowRef.current) {
        const center = bounds.getCenter();
        const contentString = createWiupInfoWindowHtml(feat);

        infoWindowRef.current.setContent(contentString);
        infoWindowRef.current.setPosition(center);
        infoWindowRef.current.open(map);
      }
    }
  }, [map, selectedFeatureId]);

  return null;
}
