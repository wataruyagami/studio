'use client';

import React, { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import type LType from 'leaflet';
import { Button } from './ui/button';
import { Layers, LocateFixed, Lock, Hand, Plus, Minus, Moon, Sun, Map as MapIcon, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useCookieState } from '@/lib/cookie-utils';
import {
  computeCollectionBounds,
  computeFeatureBbox,
  getFeatureSymbologyColor,
  intersectsBbox,
  normalizeGeoJsonFeatureCollection,
  type FeatureBbox,
  type NormalizedFeatureCollection,
} from '@/lib/iup-geojson';

export type LeafletMarkerData = {
  id: string;
  lat: number | null;
  lng: number | null;
  name?: string;
  subType?: string;
  location?: string;
  [key: string]: any;
};

export interface HguFilterState {
  provinsi: string;
  kabupaten: string;
  skema: string;
  kategori: string;
  search: string;
}

interface LeafletGisMapProps {
  markers?: LeafletMarkerData[];
  selectedMarkerId?: string | null;
  onMarkerClick?: (id: string) => void;
  center?: { lat: number; lng: number };
  zoom?: number;
  showProtectedArea?: boolean;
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
}

export type OsmMapStyle = 'dark' | 'light';

const OSM_MAP_STYLES: Array<{
  id: OsmMapStyle;
  label: string;
  description: string;
  icon: 'moon' | 'sun';
}> = [
  { id: 'dark', label: 'OSM Gelap', description: 'Basemap OSM Tema Gelap (CARTO Dark)', icon: 'moon' },
  { id: 'light', label: 'OSM Terang', description: 'Basemap OSM Tema Terang (CARTO Voyager)', icon: 'sun' },
];

function normalizeOsmStyle(val: string): OsmMapStyle {
  if (val === 'light' || val === 'voyager' || val === 'osm') return 'light';
  return 'dark';
}

const DIRECT_RENDER_THRESHOLD = 3000;
const KUKAR_CENTER: [number, number] = [-0.444, 116.992];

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

function createIupPopupElement(
  props: Record<string, any> | null,
  lat: number,
  lng: number,
  onCopySuccess: (label: string) => void
): HTMLElement {
  const namaUsaha = getRawPropValue(props, [
    'nama_usaha',
    'NAMA_USAHA',
    'NAMA_PERUSAHAAN',
    'nama_perusahaan',
    'PERUSAHAAN',
    'nama_iup',
    'NAMA_IUP',
    'Name',
    'name',
  ]);
  const badanUsaha = getRawPropValue(props, ['badan_usah', 'badan_usaha', 'BADAN_USAHA', 'BADAN_USAH'], '');
  const komoditas = getRawPropValue(props, ['komoditas', 'KOMODITAS']);
  const lokasi = getRawPropValue(props, ['lokasi', 'LOKASI', 'LOKASI_IZIN', 'kecamatan', 'KECAMATAN']);
  const jenisIzin = getRawPropValue(props, ['jenis_izin', 'JENIS_IZIN', 'IZIN', 'izin']);
  const skIup = getRawPropValue(props, ['sk_iup', 'SK_IUP', 'NO_SK', 'NOMOR_SK']);
  const pejabat = getRawPropValue(props, ['pejabat', 'PEJABAT', 'PEMBERI_IZIN']);
  const prov = getRawPropValue(props, ['nama_prov', 'NAMA_PROV', 'provinsi', 'PROVINSI', 'PROV']);
  const kab = getRawPropValue(props, ['nama_kab', 'NAMA_KAB', 'kabupaten', 'KABUPATEN', 'KAB']);
  const kegiatan = getRawPropValue(props, ['kegiatan', 'KEGIATAN', 'tahapan', 'TAHAPAN']);
  const luas = getRawPropValue(props, ['luas_sk', 'LUAS_SK', 'luas', 'LUAS']);
  const tglBerlaku = getRawPropValue(props, ['tgl_berlak', 'TGL_BERLAK', 'tanggal_berlaku', 'TANGGAL_BERLAKU']).split(' ')[0];
  const tglBerakhir = getRawPropValue(props, ['tgl_akhir', 'TGL_AKHIR', 'tanggal_berakhir', 'TANGGAL_BERAKHIR']).split(' ')[0];

  const companyTitle = `${badanUsaha} ${namaUsaha !== '-' ? namaUsaha : 'Izin Usaha Pertambangan'}`.trim();
  const coordStr = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div style="
      font-family: system-ui, -apple-system, sans-serif;
      width: 320px;
      max-width: 82vw;
      padding: 14px 16px;
      background: #0f172a;
      color: #ffffff;
      border-radius: 12px;
      box-shadow: 0 20px 25px -5px rgba(0,0,0,0.6), 0 8px 10px -6px rgba(0,0,0,0.5);
      border: 1px solid #334155;
      line-height: 1.4;
      text-align: left;
    ">
      <div style="border-bottom: 1px solid #334155; padding-bottom: 10px; margin-bottom: 10px; padding-right: 22px;">
        <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 6px;">
          <span style="background: #2563eb; color: #ffffff; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.4px;">
            ${escapeHtml(jenisIzin)}
          </span>
          <span style="background: #059669; color: #ffffff; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.4px;">
            ${escapeHtml(komoditas)}
          </span>
        </div>
        <h3 style="margin: 0; font-size: 14px; font-weight: 700; color: #ffffff; word-break: break-word;">
          ${escapeHtml(companyTitle)}
        </h3>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; font-size: 11px; color: #ffffff; max-height: 220px; overflow-y: auto; padding-right: 2px;">
        <div>
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">No. SK IUP</span>
          <span style="font-weight: 500; word-break: break-all;">${escapeHtml(skIup)}</span>
        </div>
        <div>
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Pejabat / Pemberi Izin</span>
          <span style="font-weight: 500;">${escapeHtml(pejabat)}</span>
        </div>
        <div>
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Provinsi</span>
          <span style="font-weight: 500;">${escapeHtml(prov)}</span>
        </div>
        <div>
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Kabupaten</span>
          <span style="font-weight: 500;">${escapeHtml(kab)}</span>
        </div>
        <div>
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Masa Berlaku</span>
          <span style="font-weight: 500;">${escapeHtml(tglBerlaku)} s/d ${escapeHtml(tglBerakhir)}</span>
        </div>
        <div>
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Luas Wilayah</span>
          <span style="font-weight: 500;">${luas !== '-' ? `${escapeHtml(luas)} Ha` : '-'}</span>
        </div>
        <div style="grid-column: span 2;">
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Kegiatan</span>
          <span style="font-weight: 500;">${escapeHtml(kegiatan)}</span>
        </div>
        <div style="grid-column: span 2;">
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Koordinat (Lat, Lng)</span>
          <span style="font-family: ui-monospace, monospace; font-weight: 500; color: #38bdf8;">${escapeHtml(coordStr)}</span>
        </div>
        <div style="grid-column: span 2; border-top: 1px solid #334155; padding-top: 6px;">
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-bottom: 2px;">Lokasi Detil</span>
          <span style="font-weight: 500; word-break: break-word;">${escapeHtml(lokasi)}</span>
        </div>
      </div>

      <div style="display: flex; gap: 6px; margin-top: 10px; padding-top: 8px; border-top: 1px solid #334155;">
        <button data-action="copy-coord" type="button" style="flex: 1; padding: 6px 8px; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #e2e8f0; font-size: 11px; font-weight: 600; cursor: pointer;">
          Salin Koordinat
        </button>
        <button data-action="copy-info" type="button" style="flex: 1; padding: 6px 8px; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #34d399; font-size: 11px; font-weight: 600; cursor: pointer;">
          Salin Info IUP
        </button>
        <button data-action="route" type="button" style="padding: 6px 10px; border-radius: 6px; border: 1px solid #0284c7; background: #0c4a6e; color: #7dd3fc; font-size: 11px; font-weight: 600; cursor: pointer;">
          Rute
        </button>
      </div>
    </div>
  `;

  const copyCoordBtn = wrapper.querySelector('[data-action="copy-coord"]');
  const copyInfoBtn = wrapper.querySelector('[data-action="copy-info"]');
  const routeBtn = wrapper.querySelector('[data-action="route"]');

  copyCoordBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(coordStr);
    onCopySuccess(`Koordinat ${coordStr} disalin ke clipboard.`);
  });

  copyInfoBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const summary = [
      `DATA IUP PERTAMBANGAN`,
      `Perusahaan: ${companyTitle}`,
      `Jenis Izin: ${jenisIzin} | Komoditas: ${komoditas}`,
      `No. SK IUP: ${skIup}`,
      `Pejabat: ${pejabat}`,
      `Wilayah: ${kab}, ${prov}`,
      `Masa Berlaku: ${tglBerlaku} s/d ${tglBerakhir}`,
      `Luas: ${luas !== '-' ? `${luas} Ha` : '-'}`,
      `Kegiatan: ${kegiatan}`,
      `Lokasi: ${lokasi}`,
      `Koordinat: ${coordStr}`,
    ].join('\n');
    navigator.clipboard?.writeText(summary);
    onCopySuccess(`Detail IUP "${companyTitle}" disalin ke clipboard.`);
  });

  routeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    window.open(`https://www.openstreetmap.org/directions?to=${lat},${lng}`, '_blank');
  });

  return wrapper;
}

function createMarkerPopupElement(
  m: LeafletMarkerData,
  onCopySuccess: (label: string) => void
): HTMLElement {
  const lat = m.lat ?? 0;
  const lng = m.lng ?? 0;
  const coordStr = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  const title = m.name || 'Objek';
  const subType = m.subType || '-';
  const location = m.location || '-';

  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div style="
      font-family: system-ui, -apple-system, sans-serif;
      width: 290px;
      max-width: 80vw;
      padding: 14px;
      background: #0f172a;
      color: #ffffff;
      border-radius: 12px;
      box-shadow: 0 20px 25px -5px rgba(0,0,0,0.6), 0 8px 10px -6px rgba(0,0,0,0.5);
      border: 1px solid #334155;
      line-height: 1.4;
      text-align: left;
    ">
      <div style="border-bottom: 1px solid #334155; padding-bottom: 8px; margin-bottom: 8px; padding-right: 22px;">
        <h4 style="margin: 0; font-size: 14px; font-weight: 700; color: #ffffff; word-break: break-word;">
          ${escapeHtml(title)}
        </h4>
        <span style="display: inline-block; margin-top: 5px; padding: 2px 8px; border-radius: 5px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; background: rgba(245, 158, 11, 0.2); color: #fcd34d; border: 1px solid rgba(245, 158, 11, 0.35);">
          ${escapeHtml(subType)}
        </span>
      </div>
      <div style="font-size: 11px; background: rgba(30, 41, 59, 0.9); padding: 10px; border-radius: 8px; border: 1px solid #334155; color: #ffffff; display: flex; flex-direction: column; gap: 5px;">
        ${location !== '-' ? `<div><strong style="color: #94a3b8;">Lokasi Detil:</strong> ${escapeHtml(location)}</div>` : ''}
        <div><strong style="color: #94a3b8;">Koordinat:</strong> <span style="font-family: ui-monospace, monospace; color: #38bdf8;">${escapeHtml(coordStr)}</span></div>
      </div>
      <div style="display: flex; gap: 6px; margin-top: 10px;">
        <button data-action="route" type="button" style="flex: 1; padding: 6px 8px; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #38bdf8; font-size: 11px; font-weight: 600; cursor: pointer;">
          Rute
        </button>
        <button data-action="copy" type="button" style="flex: 1; padding: 6px 8px; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #34d399; font-size: 11px; font-weight: 600; cursor: pointer;">
          Salin Info
        </button>
      </div>
    </div>
  `;

  wrapper.querySelector('[data-action="route"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    window.open(`https://www.openstreetmap.org/directions?to=${lat},${lng}`, '_blank');
  });

  wrapper.querySelector('[data-action="copy"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const text = `INFORMASI ${subType.toUpperCase()}\nNama: ${title}\nKategori: ${subType}\nLokasi: ${location}\nKoordinat: ${coordStr}`;
    navigator.clipboard?.writeText(text);
    onCopySuccess(`Informasi "${title}" disalin ke clipboard.`);
  });

  return wrapper;
}

function getHguColor(kategori: string, skema: string): string {
  const kat = (kategori || '').toUpperCase();
  const sk = (skema || '').toUpperCase();
  if (kat.includes('NON HGU')) return '#f59e0b';
  if (kat.includes('NON KELAPA SAWIT')) return '#0ea5e9';
  if (kat.includes('HGU') || sk.includes('HGU')) return '#10b981';
  return '#8b5cf6';
}

function createHguPopupElement(
  props: Record<string, any> | null,
  lat: number,
  lng: number,
  onCopySuccess: (label: string) => void
): HTMLElement {
  const objectid = getRawPropValue(props, ['objectid', 'OBJECTID', 'id']);
  const prov = getRawPropValue(props, ['wadmpr', 'provinsi']);
  const kab = getRawPropValue(props, ['wadmkk', 'kabupaten']);
  const skema = getRawPropValue(props, ['skema']);
  const tipologi = getRawPropValue(props, ['tipologi']);
  const kategori = getRawPropValue(props, ['ktgr_ktdsn', 'kategori']);
  const keterangan = getRawPropValue(props, ['keterangan']);
  const luas = props?.luas_pitti != null ? Number(props.luas_pitti).toFixed(2) : getRawPropValue(props, ['luas']);
  const dasarHukum = getRawPropValue(props, ['dsr_hukum', 'dasar_hukum']);
  const coordStr = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div style="
      font-family: system-ui, -apple-system, sans-serif;
      width: 320px;
      max-width: 82vw;
      padding: 14px 16px;
      background: #0f172a;
      color: #ffffff;
      border-radius: 12px;
      box-shadow: 0 20px 25px -5px rgba(0,0,0,0.6), 0 8px 10px -6px rgba(0,0,0,0.5);
      border: 1px solid #334155;
      line-height: 1.4;
      text-align: left;
    ">
      <div style="border-bottom: 1px solid #334155; padding-bottom: 10px; margin-bottom: 10px; padding-right: 22px;">
        <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 6px;">
          <span style="background: #059669; color: #ffffff; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 6px; text-transform: uppercase;">
            ${escapeHtml(skema)}
          </span>
          <span style="background: #1e293b; color: #cbd5e1; border: 1px solid #475569; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 6px;">
            ID: ${escapeHtml(objectid)}
          </span>
        </div>
        <h3 style="margin: 0; font-size: 13px; font-weight: 700; color: #ffffff; word-break: break-word;">
          ${escapeHtml(kategori)}
        </h3>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; font-size: 11px; color: #ffffff; max-height: 220px; overflow-y: auto; padding-right: 2px;">
        <div>
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Provinsi</span>
          <span style="font-weight: 500;">${escapeHtml(prov)}</span>
        </div>
        <div>
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Kabupaten</span>
          <span style="font-weight: 500;">${escapeHtml(kab)}</span>
        </div>
        <div>
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Luas Wilayah</span>
          <span style="font-weight: 500;">${luas !== '-' ? `${escapeHtml(luas)} Ha` : '-'}</span>
        </div>
        <div>
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Dasar Hukum</span>
          <span style="font-weight: 500;">${escapeHtml(dasarHukum)}</span>
        </div>
        <div style="grid-column: span 2;">
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Tipologi</span>
          <span style="font-weight: 500; word-break: break-word;">${escapeHtml(tipologi)}</span>
        </div>
        <div style="grid-column: span 2;">
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Koordinat (Lat, Lng)</span>
          <span style="font-family: ui-monospace, monospace; color: #38bdf8;">${escapeHtml(coordStr)}</span>
        </div>
        <div style="grid-column: span 2; border-top: 1px solid #334155; padding-top: 6px;">
          <span style="display: block; font-size: 9px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Keterangan</span>
          <span style="font-weight: 500; word-break: break-word;">${escapeHtml(keterangan)}</span>
        </div>
      </div>

      <div style="display: flex; gap: 6px; margin-top: 10px; padding-top: 8px; border-top: 1px solid #334155;">
        <button data-action="copy-coord" type="button" style="flex: 1; padding: 6px 8px; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #e2e8f0; font-size: 11px; font-weight: 600; cursor: pointer;">
          Salin Koordinat
        </button>
        <button data-action="copy-info" type="button" style="flex: 1; padding: 6px 8px; border-radius: 6px; border: 1px solid #475569; background: #1e293b; color: #34d399; font-size: 11px; font-weight: 600; cursor: pointer;">
          Salin Info HGU
        </button>
        <button data-action="route" type="button" style="padding: 6px 10px; border-radius: 6px; border: 1px solid #0284c7; background: #0c4a6e; color: #7dd3fc; font-size: 11px; font-weight: 600; cursor: pointer;">
          Rute
        </button>
      </div>
    </div>
  `;

  wrapper.querySelector('[data-action="copy-coord"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(coordStr);
    onCopySuccess(`Koordinat ${coordStr} disalin ke clipboard.`);
  });

  wrapper.querySelector('[data-action="copy-info"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const summary = [
      `DATA HGU KALIMANTAN`,
      `ID: ${objectid}`,
      `Skema: ${skema}`,
      `Kategori: ${kategori}`,
      `Wilayah: ${kab}, ${prov}`,
      `Luas: ${luas !== '-' ? `${luas} Ha` : '-'}`,
      `Dasar Hukum: ${dasarHukum}`,
      `Tipologi: ${tipologi}`,
      `Keterangan: ${keterangan}`,
      `Koordinat: ${coordStr}`,
    ].join('\n');
    navigator.clipboard?.writeText(summary);
    onCopySuccess(`Detail HGU ID ${objectid} disalin ke clipboard.`);
  });

  wrapper.querySelector('[data-action="route"]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    window.open(`https://www.openstreetmap.org/directions?to=${lat},${lng}`, '_blank');
  });

  return wrapper;
}

function getMarkerColor(subType?: string): string {
  const st = (subType || '').toLowerCase();
  if (st.includes('jetty')) return '#d97706';
  if (st.includes('pit')) return '#e11d48';
  if (st.includes('stockpile')) return '#b45309';
  if (st.includes('spbu')) return '#06b6d4';
  if (st.includes('pks')) return '#059669';
  if (st.includes('lahan')) return '#16a34a';
  if (st.includes('pabrik')) return '#4f46e5';
  if (st.includes('gudang')) return '#9333ea';
  if (st.includes('kantor')) return '#0284c7';
  if (st.includes('workshop')) return '#2563eb';
  return '#334155';
}

export function LeafletGisMap({
  markers = [],
  selectedMarkerId,
  onMarkerClick,
  center,
  zoom = 8,
  showProtectedArea = false,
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
  showForestHatch: controlledForestHatch,
  onForestHatchChange,
}: LeafletGisMapProps) {
  const { toast } = useToast();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const baseLayerRef = useRef<LType.Layer | null>(null);
  const labelLayerRef = useRef<LType.TileLayer | null>(null);
  const protectedLayerRef = useRef<LType.TileLayer | null>(null);
  const provincesLayerRef = useRef<LType.GeoJSON | null>(null);
  const forestHatchLayerRef = useRef<LType.GeoJSON | null>(null);
  const hatchedRendererRef = useRef<LType.Canvas | null>(null);
  const kehutananLayerRef = useRef<LType.GridLayer | null>(null);
  const sdaLayerRef = useRef<LType.GridLayer | null>(null);
  const satelliteOverlayRef = useRef<LType.TileLayer | null>(null);
  const geoJsonLayerRef = useRef<LType.GeoJSON | null>(null);
  const hguLayerRef = useRef<LType.GeoJSON | null>(null);
  const hguFeaturesRef = useRef<any[]>([]);
  const selectedHguFeatureRef = useRef<any | null>(null);
  const lastOpenedHguIdRef = useRef<string | null>(null);
  const onHguSelectRef = useRef(onHguSelect);
  onHguSelectRef.current = onHguSelect;
  const selectedHguIdRef = useRef(selectedHguId);
  selectedHguIdRef.current = selectedHguId;
  const hguFiltersRef = useRef(hguFilters);
  hguFiltersRef.current = hguFilters;
  const markersLayerRef = useRef<LType.LayerGroup | null>(null);
  const activePopupRef = useRef<LType.Popup | null>(null);
  const activeCollectionRef = useRef<NormalizedFeatureCollection | null>(null);
  const precomputedBboxesRef = useRef<FeatureBbox[]>([]);
  const featureBboxMapRef = useRef<WeakMap<object, FeatureBbox>>(new WeakMap());
  const lastFitBoundsKeyRef = useRef<number>(0);
  const lastViewportKeyRef = useRef<string>('');
  const lastOpenedFeatureIdRef = useRef<string | null>(null);

  const [showProvinces, setShowProvinces] = useCookieState<boolean>('app_show_osm_provinces', true);
  const [focusedProvinceId, setFocusedProvinceId] = useState<string | null>(null);
  const [internalForestHatch, setInternalForestHatch] = useCookieState<boolean>('app_show_forest_hatch', false);
  const showForestHatch = controlledForestHatch !== undefined ? controlledForestHatch : internalForestHatch;
  const setShowForestHatch = React.useCallback(
    (val: boolean) => {
      setInternalForestHatch(val);
      onForestHatchChange?.(val);
    },
    [setInternalForestHatch, onForestHatchChange]
  );

  useEffect(() => {
    if (initialForestHatch) {
      setShowForestHatch(true);
    }
  }, [initialForestHatch, setShowForestHatch]);
  const [showKehutanan, setShowKehutanan] = useCookieState<boolean>('app_show_big_kehutanan', false);
  const [showSdaLingkungan, setShowSdaLingkungan] = useCookieState<boolean>('app_show_big_sda', false);
  const [showSatelliteOverlay, setShowSatelliteOverlay] = useCookieState<boolean>('app_show_sat_overlay', false);
  const [showOpnaviClickInfo, setShowOpnaviClickInfo] = useCookieState<boolean>('app_show_opnavi_click', true);
  const [overlayMenuOpen, setOverlayMenuOpen] = useState(false);
  const [isPanLocked, setIsPanLocked] = useState(false);
  const [rawMapStyle, setMapStyle] = useCookieState<string>('app_map_type_id', 'dark');
  const mapStyle = normalizeOsmStyle(rawMapStyle);
  const [mapReady, setMapReady] = useState(false);
  const [wiupLoadedTick, setWiupLoadedTick] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<Array<{ id: string; name: string; address: string; lat: number; lng: number }>>([]);
  const [isSearchingPlace, setIsSearchingPlace] = useState(false);

  useEffect(() => {
    const q = placeQuery.trim();
    if (!searchOpen || q.length < 2) {
      setPlaceResults([]);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setIsSearchingPlace(true);
      try {
        const res = await fetch(`/api/opnavi-search?q=${encodeURIComponent(q)}`);
        if (res.ok && active) {
          const data = await res.json();
          setPlaceResults(Array.isArray(data?.results) ? data.results : []);
        }
      } catch {
        if (active) setPlaceResults([]);
      } finally {
        if (active) setIsSearchingPlace(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [placeQuery, searchOpen]);

  const onFeatureSelectRef = useRef(onFeatureSelect);
  onFeatureSelectRef.current = onFeatureSelect;
  const onMarkerClickRef = useRef(onMarkerClick);
  onMarkerClickRef.current = onMarkerClick;
  const selectedFeatureIdRef = useRef(selectedFeatureId);
  selectedFeatureIdRef.current = selectedFeatureId;

  const toastRef = useRef(toast);
  toastRef.current = toast;

  const filtersRef = useRef({
    filterProvinsi,
    filterKabupaten,
    filterJenisIzin,
    filterKomoditas,
    filteredWiupIds,
  });
  filtersRef.current = {
    filterProvinsi,
    filterKabupaten,
    filterJenisIzin,
    filterKomoditas,
    filteredWiupIds,
  };

  const notifyCopy = (description: string) => {
    toastRef.current({
      title: 'Tersalin',
      description,
    });
  };

  const isMapAlive = (m: LType.Map | null): m is LType.Map =>
    Boolean(m && (m as any)._mapPane && (m as any)._loaded && (m as any)._container);

  const openStandalonePopup = (lat: number, lng: number, content: HTMLElement) => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !isMapAlive(map)) return;

    if (activePopupRef.current) {
      map.closePopup(activePopupRef.current);
      activePopupRef.current = null;
    }

    const popup = L.popup({
      maxWidth: 360,
      minWidth: 260,
      className: 'sentinel-leaflet-popup',
      autoPan: true,
      autoPanPadding: [40, 40],
      closeButton: true,
      closeOnClick: false,
    })
      .setLatLng([lat, lng])
      .setContent(content)
      .openOn(map);

    activePopupRef.current = popup;
  };

  const matchesFilters = (f: NormalizedFeatureCollection['features'][number]): boolean => {
    const {
      filterProvinsi: fProv,
      filterKabupaten: fKab,
      filterJenisIzin: fIzin,
      filterKomoditas: fKom,
      filteredWiupIds: fIds,
    } = filtersRef.current;

    const featId = String(f.id ?? '');
    if (fIds && featId && !fIds.has(featId)) return false;

    const props = f.properties;
    const prov = getRawPropValue(props, ['nama_prov', 'NAMA_PROV', 'provinsi', 'PROVINSI', 'PROV']);
    const kab = getRawPropValue(props, ['nama_kab', 'NAMA_KAB', 'kabupaten', 'KABUPATEN', 'KAB']);
    const izin = getRawPropValue(props, ['jenis_izin', 'JENIS_IZIN', 'IZIN', 'izin']);
    const kom = getRawPropValue(props, ['komoditas', 'KOMODITAS']);

    return (
      (!fProv || fProv === 'ALL' || prov === fProv) &&
      (!fKab || fKab === 'ALL' || kab === fKab) &&
      (!fIzin || fIzin === 'ALL' || izin === fIzin) &&
      (!fKom || fKom === 'ALL' || kom === fKom)
    );
  };

  // 1. Initialize Leaflet Map
  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      const L = (await import('leaflet')).default;
      try {
        await import('@maplibre/maplibre-gl-leaflet');
        const proto = (L as any).MaplibreGL?.prototype;
        if (proto && !proto.__sentinelSafePatched) {
          const guardedMethods = ['_update', '_animateZoom', '_zoomEnd', '_transitionEnd', '_pinchZoom', '_resize'];
          for (const method of guardedMethods) {
            const orig = proto[method];
            if (typeof orig === 'function') {
              proto[method] = function (...args: any[]) {
                if (!this._map || !this._map._mapPane || !this._glMap) return;
                try {
                  return orig.apply(this, args);
                } catch {
                  // Ignore transient Leaflet pane teardown races
                }
              };
            }
          }
          const origOnRemove = proto.onRemove;
          if (typeof origOnRemove === 'function') {
            proto.onRemove = function (m: any) {
              try {
                if (this._map && this._map._proxy && this._map.options?.zoomAnimation) {
                  L.DomEvent.off(this._map._proxy, L.DomUtil.TRANSITION_END, this._transitionEnd, this);
                }
                const paneName = this.getPaneName?.();
                const pane = paneName && m?.getPane?.(paneName);
                if (pane && this._container && this._container.parentNode === pane) {
                  pane.removeChild(this._container);
                }
              } catch {
                // Ignore DOM cleanup errors
              }
              try {
                this._glMap?.remove?.();
              } catch {
                // Ignore WebGL cleanup errors
              }
              this._glMap = null;
            };
          }
          proto.__sentinelSafePatched = true;
        }
      } catch (err) {
        console.warn('MapLibre GL Leaflet plugin failed to load, will use raster fallback:', err);
      }
      if (!isMounted || !containerRef.current || mapRef.current) return;

      leafletRef.current = L;
      const initCenter: [number, number] = center ? [center.lat, center.lng] : KUKAR_CENTER;

      const map = L.map(containerRef.current, {
        center: initCenter,
        zoom: zoom || 8,
        zoomControl: false,
        attributionControl: true,
        preferCanvas: true,
        zoomAnimation: false,
        fadeAnimation: false,
        markerZoomAnimation: false,
      });

      mapRef.current = map;
      markersLayerRef.current = L.layerGroup().addTo(map);
      setMapReady(true);
    }

    initMap();

    return () => {
      isMounted = false;
      const map = mapRef.current;
      mapRef.current = null;
      if (map) {
        try {
          map.stop();
        } catch {
          // Ignore
        }
        try {
          if (baseLayerRef.current) {
            map.removeLayer(baseLayerRef.current);
            baseLayerRef.current = null;
          }
        } catch {
          baseLayerRef.current = null;
        }
        try {
          map.remove();
        } catch {
          // Ignore teardown errors
        }
      }
      hatchedRendererRef.current = null;
      forestHatchLayerRef.current = null;
      geoJsonLayerRef.current = null;
      hguLayerRef.current = null;
      setMapReady(false);
    };
  }, []);

  // 2. Sync external center & zoom
  useEffect(() => {
    if (!mapReady || !isMapAlive(mapRef.current) || !center) return;
    try {
      mapRef.current.setView([center.lat, center.lng], zoom || mapRef.current.getZoom(), {
        animate: false,
      });
    } catch {
      // Ignore transient setView errors during unmount
    }
  }, [mapReady, center?.lat, center?.lng, zoom]);

  // 3. Sync Base Tile Layer (OSM & CARTO style variations)
  useEffect(() => {
    if (!mapReady || !isMapAlive(mapRef.current) || !leafletRef.current) return;
    const L = leafletRef.current;
    const map = mapRef.current;

    if (baseLayerRef.current) {
      try {
        map.removeLayer(baseLayerRef.current);
      } catch {
        // Ignore
      }
      baseLayerRef.current = null;
    }
    if (labelLayerRef.current) {
      try {
        map.removeLayer(labelLayerRef.current);
      } catch {
        // Ignore
      }
      labelLayerRef.current = null;
    }

    const cartoApiKey =
      process.env.NEXT_PUBLIC_CARTO_API_KEY ||
      'cb1_4vje_1_38134094622d590a765690b3';
    const cartoKeyQuery = `?key=${encodeURIComponent(cartoApiKey)}`;

    const addCartoVectorOrRaster = (glStyleName: string, rasterPath: string) => {
      const maplibreFactory = (L as any).maplibreGL;
      if (typeof maplibreFactory === 'function') {
        try {
          baseLayerRef.current = maplibreFactory({
            style: `https://basemaps.cartocdn.com/gl/${glStyleName}/style.json${cartoKeyQuery}`,
          }).addTo(map);
          return;
        } catch (err) {
          console.warn(`MapLibre GL init failed for ${glStyleName}, falling back to raster tiles:`, err);
        }
      }
      baseLayerRef.current = L.tileLayer(
        `https://{s}.basemaps.cartocdn.com/${rasterPath}/{z}/{x}/{y}{r}.png${cartoKeyQuery}`,
        {
          subdomains: 'abcd',
          maxZoom: 20,
          attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        }
      ).addTo(map);
    };

    if (mapStyle === 'light') {
      addCartoVectorOrRaster('voyager-gl-style', 'rastertiles/voyager');
    } else {
      addCartoVectorOrRaster('dark-matter-gl-style', 'dark_all');
    }
  }, [mapReady, mapStyle]);

  // 4. Sync Protected Area Layer (WDPA)
  useEffect(() => {
    if (!mapReady || !mapRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const map = mapRef.current;

    if (protectedLayerRef.current) {
      map.removeLayer(protectedLayerRef.current);
      protectedLayerRef.current = null;
    }

    if (showProtectedArea) {
      protectedLayerRef.current = L.tileLayer
        .wms(
          'https://data-gis.unep-wcmc.org/server/rest/services/ProtectedSites/The_World_Database_of_Protected_Areas/MapServer/export',
          {
            layers: 'show:0,1',
            format: 'png32',
            transparent: true,
            opacity: 0.6,
          } as any
        )
        .addTo(map);
    }
  }, [mapReady, showProtectedArea]);

  // 4b. Sync OSM Province Boundaries Layer (Kalimantan Timur, Selatan, Tengah)
  useEffect(() => {
    if (!mapReady || !mapRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const map = mapRef.current;
    let isMounted = true;

    if (provincesLayerRef.current) {
      map.removeLayer(provincesLayerRef.current);
      provincesLayerRef.current = null;
    }

    if (!showProvinces) return;

    (async () => {
      try {
        let fc = (globalThis as any).__KALIMANTAN_PROVINCES_CACHE__;
        if (!fc) {
          const res = await fetch('/data/kalimantan-provinces.geojson');
          if (!res.ok) return;
          fc = await res.json();
          (globalThis as any).__KALIMANTAN_PROVINCES_CACHE__ = fc;
        }
        if (!isMounted || !mapRef.current) return;
        const layer = L.geoJSON(fc, {
          interactive: false,
          style: (feature: any) => {
            const featId = String(feature?.id ?? feature?.properties?.id ?? '');
            const isFocused = focusedProvinceId !== null && featId === focusedProvinceId;
            const hasAnyFocus = focusedProvinceId !== null;
            return {
              color: feature?.properties?.color || '#38bdf8',
              weight: isFocused ? 3.5 : 2,
              opacity: isFocused ? 0.98 : hasAnyFocus ? 0.32 : 0.78,
              dashArray: isFocused ? undefined : '6, 4',
              fillColor: feature?.properties?.color || '#38bdf8',
              fillOpacity: isFocused ? 0.08 : hasAnyFocus ? 0.01 : 0.03,
            };
          },
        }).addTo(map);
        provincesLayerRef.current = layer;

        if (focusedProvinceId) {
          layer.eachLayer((subLayer: any) => {
            const fid = String(subLayer?.feature?.id ?? subLayer?.feature?.properties?.id ?? '');
            if (fid === focusedProvinceId && typeof subLayer.getBounds === 'function') {
              const b = subLayer.getBounds();
              if (b?.isValid() && isMapAlive(map)) {
                map.fitBounds(b, { padding: [24, 24], animate: false });
              }
            }
          });
        }
      } catch {
        // Ignore province overlay load failure
      }
    })();

    return () => {
      isMounted = false;
      if (provincesLayerRef.current && mapRef.current) {
        mapRef.current.removeLayer(provincesLayerRef.current);
        provincesLayerRef.current = null;
      }
    };
  }, [mapReady, showProvinces, focusedProvinceId]);

  // 4b-2. Sync Hatched Forest Area Overlay (Model Arsir Kawasan Hutan)
  useEffect(() => {
    if (!mapReady || !mapRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const map = mapRef.current;
    let isMounted = true;

    if (forestHatchLayerRef.current) {
      map.removeLayer(forestHatchLayerRef.current);
      forestHatchLayerRef.current = null;
    }

    if (!showForestHatch) return;

    if (!hatchedRendererRef.current) {
      const HatchedCanvas = (L.Canvas as any).extend({
        _fillStroke: function (ctx: CanvasRenderingContext2D, layer: any) {
          (L.Canvas.prototype as any)._fillStroke.call(this, ctx, layer);
          if (!ctx || !layer?.options?.hatchColor) return;
          const isEmpty = typeof layer._empty === 'function' ? layer._empty() : false;
          if (isEmpty) return;
          try {
            if (!this._hatchPatterns) this._hatchPatterns = new Map();
            const hatchKey = layer.options.hatchColor;
            let pattern = this._hatchPatterns.get(hatchKey);
            if (!pattern) {
              const pCanvas = document.createElement('canvas');
              pCanvas.width = 10;
              pCanvas.height = 10;
              const pCtx = pCanvas.getContext('2d');
              if (pCtx) {
                pCtx.strokeStyle = hatchKey;
                pCtx.lineWidth = 2;
                pCtx.beginPath();
                pCtx.moveTo(-2, 10);
                pCtx.lineTo(10, -2);
                pCtx.moveTo(0, 12);
                pCtx.lineTo(12, 0);
                pCtx.stroke();
                pattern = ctx.createPattern(pCanvas, 'repeat');
                if (pattern) this._hatchPatterns.set(hatchKey, pattern);
              }
            }
            if (pattern) {
              ctx.save();
              ctx.fillStyle = pattern;
              ctx.fill(layer.options.fillRule || 'evenodd');
              ctx.restore();
            }
          } catch {
            // Ignore transient canvas hatch redraw errors
          }
        },
      });
      hatchedRendererRef.current = new HatchedCanvas({ padding: 0.5 });
    }

    (async () => {
      try {
        let fc = (globalThis as any).__KAWASAN_HUTAN_ARSIR_CACHE__;
        if (!fc) {
          const res = await fetch('/data/kawasan-hutan-arsir.geojson');
          if (!res.ok) return;
          fc = await res.json();
          (globalThis as any).__KAWASAN_HUTAN_ARSIR_CACHE__ = fc;
        }
        if (!isMounted || !mapRef.current) return;

        const layer = L.geoJSON(fc, {
          renderer: hatchedRendererRef.current as any,
          style: (feature: any) => {
            const skema = String(feature?.properties?.skema || '').toUpperCase();
            const isHL = /\b(HL|HSA|HK|CA|SM|TN|TWA|TAHURA)\b/.test(skema);
            const isHPK = /\bHPK\b/.test(skema);
            const hatchColor = isHL
              ? 'rgba(34, 197, 94, 0.85)'
              : isHPK
              ? 'rgba(245, 158, 11, 0.85)'
              : 'rgba(16, 185, 129, 0.8)';
            const strokeColor = isHL ? '#22c55e' : isHPK ? '#f59e0b' : '#10b981';
            return {
              color: strokeColor,
              weight: 1.5,
              opacity: 0.9,
              fillColor: strokeColor,
              fillOpacity: 0.14,
              hatchColor,
            } as any;
          },
          onEachFeature: (feature: any, featureLayer: LType.Layer) => {
            const p = feature?.properties || {};
            const title = p.skema || 'Kawasan Hutan';
            const sub = [p.kabupaten || p.kab_kota, p.provinsi].filter(Boolean).join(', ');
            featureLayer.bindTooltip(
              `<div style="font-size:11px;font-weight:600;">🌿 ${escapeHtml(String(title))}</div>` +
                (sub ? `<div style="font-size:10px;opacity:0.85;">${escapeHtml(String(sub))}</div>` : ''),
              { sticky: true }
            );
          },
        } as any).addTo(map);
        forestHatchLayerRef.current = layer;
      } catch {
        // Ignore forest hatch load failure
      }
    })();

    return () => {
      isMounted = false;
      if (forestHatchLayerRef.current && mapRef.current) {
        mapRef.current.removeLayer(forestHatchLayerRef.current);
        forestHatchLayerRef.current = null;
      }
    };
  }, [mapReady, showForestHatch]);

  // 4c. Sync BIG Satu Peta ArcGIS MapServer Layers (Kehutanan & SDA Lingkungan)
  useEffect(() => {
    if (!mapReady || !mapRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const map = mapRef.current;

    const buildArcGisExportLayer = (exportBaseUrl: string) => {
      const GridLayerClass = L.GridLayer.extend({
        createTile: function (coords: LType.Coords) {
          const img = document.createElement('img');
          const size = this.getTileSize();
          const nwPoint = coords.scaleBy(size);
          const sePoint = nwPoint.add(size);
          const nw = map.unproject(nwPoint, coords.z);
          const se = map.unproject(sePoint, coords.z);
          const bbox = `${nw.lng},${se.lat},${se.lng},${nw.lat}`;
          img.alt = '';
          img.setAttribute('role', 'presentation');
          img.width = size.x;
          img.height = size.y;
          img.style.opacity = '0.7';
          img.src = `${exportBaseUrl}?f=image&bboxSR=4326&imageSR=4326&format=png32&transparent=true&size=${size.x},${size.y}&bbox=${bbox}`;
          return img;
        },
      });
      return new (GridLayerClass as any)({ pane: 'overlayPane', tileSize: 256 });
    };

    if (kehutananLayerRef.current) {
      map.removeLayer(kehutananLayerRef.current);
      kehutananLayerRef.current = null;
    }
    if (showKehutanan || showForestHatch) {
      kehutananLayerRef.current = buildArcGisExportLayer(
        'https://kspservices.big.go.id/satupeta/rest/services/PUBLIK/KEHUTANAN/MapServer/export'
      ).addTo(map);
    }

    if (sdaLayerRef.current) {
      map.removeLayer(sdaLayerRef.current);
      sdaLayerRef.current = null;
    }
    if (showSdaLingkungan) {
      sdaLayerRef.current = buildArcGisExportLayer(
        'https://kspservices.big.go.id/satupeta/rest/services/PUBLIK/SUMBER_DAYA_ALAM_DAN_LINGKUNGAN/MapServer/export'
      ).addTo(map);
    }

    if (satelliteOverlayRef.current) {
      map.removeLayer(satelliteOverlayRef.current);
      satelliteOverlayRef.current = null;
    }
    if (showSatelliteOverlay) {
      satelliteOverlayRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19,
          opacity: 0.55,
          pane: 'overlayPane',
          attribution: 'Tiles &copy; Esri',
        }
      ).addTo(map);
    }
  }, [mapReady, showKehutanan, showForestHatch, showSdaLingkungan, showSatelliteOverlay]);

  // 4d. Opnavi Click Reverse-Geocode Info Helper on OSM Map
  useEffect(() => {
    if (!mapReady || !mapRef.current || !showOpnaviClickInfo) return;
    const map = mapRef.current;

    const handleMapClick = async (e: LType.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      try {
        const res = await fetch(`/api/reverse-geocode?lat=${lat}&lng=${lng}`);
        if (!res.ok) return;
        const data = await res.json();
        const container = document.createElement('div');
        container.className = 'p-3 w-64 text-white bg-slate-900 rounded-xl border border-slate-700 shadow-2xl space-y-1 text-xs';
        const parts = [data?.desa, data?.kecamatan, data?.kabupaten, data?.provinsi].filter(
          (v) => v && v !== '-'
        );
        container.innerHTML = `
          <div style="font-weight:700;color:#38bdf8;font-size:11px;text-transform:uppercase;letter-spacing:0.04em;">Info Lokasi (Opnavi / OSM)</div>
          <div style="color:#f1f5f9;font-weight:600;">${escapeHtml(data?.displayName || parts.join(', ') || `${lat.toFixed(5)}, ${lng.toFixed(5)}`)}</div>
          <div style="color:#94a3b8;font-size:10px;">Desa: ${escapeHtml(data?.desa || '-')} • Kec: ${escapeHtml(data?.kecamatan || '-')}</div>
          <div style="color:#94a3b8;font-size:10px;">Kab/Kota: ${escapeHtml(data?.kabupaten || '-')} • Prov: ${escapeHtml(data?.provinsi || '-')}</div>
          <div style="color:#fbbf24;font-size:10px;font-family:monospace;">${lat.toFixed(5)}, ${lng.toFixed(5)}</div>
        `;
        openStandalonePopup(lat, lng, container);
      } catch {
        // Ignore reverse-geocode click error
      }
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [mapReady, showOpnaviClickInfo]);

  // 5. Sync Pan Lock
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;
    if (isPanLocked) {
      map.dragging.disable();
      map.scrollWheelZoom.disable();
      map.doubleClickZoom.disable();
    } else {
      map.dragging.enable();
      map.scrollWheelZoom.enable();
      map.doubleClickZoom.enable();
    }
  }, [mapReady, isPanLocked]);

  // Helper to render WIUP GeoJSON slice into Leaflet (without touching open standalone popup)
  const renderWiupFeatures = (forceRedraw = false) => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const collection = activeCollectionRef.current;
    if (!L || !isMapAlive(map) || !collection || !showWiup) return;

    const matching = collection.features.filter(matchesFilters);
    let featuresToRender = matching;

    if (matching.length > DIRECT_RENDER_THRESHOLD) {
      const bounds = map.getBounds();
      const sw = bounds.getSouthWest();
      const ne = bounds.getNorthEast();
      const latMargin = (ne.lat - sw.lat) * 0.2;
      const lngMargin = (ne.lng - sw.lng) * 0.2;
      const swLng = sw.lng - lngMargin;
      const swLat = sw.lat - latMargin;
      const neLng = ne.lng + lngMargin;
      const neLat = ne.lat + latMargin;

      const vpKey = `${swLng.toFixed(2)},${swLat.toFixed(2)},${neLng.toFixed(2)},${neLat.toFixed(2)}_${selectedFeatureIdRef.current || ''}`;
      if (!forceRedraw && vpKey === lastViewportKeyRef.current) {
        return;
      }
      lastViewportKeyRef.current = vpKey;

      const selectedId = selectedFeatureIdRef.current ? String(selectedFeatureIdRef.current) : null;
      featuresToRender = matching.filter((f) => {
        if (selectedId && String(f.id) === selectedId) return true;
        const b = featureBboxMapRef.current.get(f) ?? computeFeatureBbox(f);
        if (!b || b.minLng === Infinity) return true;
        return intersectsBbox(b, swLng, swLat, neLng, neLat);
      });
    }

    if (geoJsonLayerRef.current) {
      map.removeLayer(geoJsonLayerRef.current);
      geoJsonLayerRef.current = null;
    }

    const layer = L.geoJSON(
      {
        type: 'FeatureCollection',
        features: featuresToRender,
      } as any,
      {
        style: (feature: any) => {
          const props = feature?.properties || {};
          const izin = getRawPropValue(props, ['jenis_izin', 'JENIS_IZIN', 'IZIN', 'izin']);
          const kom = getRawPropValue(props, ['komoditas', 'KOMODITAS']);
          const featId = String(feature?.id ?? '');
          const isSelected = Boolean(
            selectedFeatureIdRef.current && featId === String(selectedFeatureIdRef.current)
          );
          return {
            fillColor: getFeatureSymbologyColor(izin, kom),
            fillOpacity: isSelected ? 0.9 : 0.7,
            color: isSelected ? '#00ffff' : '#ffffff',
            weight: isSelected ? 3.5 : 1.5,
          };
        },
        onEachFeature: (feature: any, featureLayer: LType.Layer) => {
          const featId = String(feature?.id ?? '');
          featureLayer.on('click', (e: LType.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(e);
            const clickLat = e.latlng.lat;
            const clickLng = e.latlng.lng;
            lastOpenedFeatureIdRef.current = featId;
            if (onFeatureSelectRef.current && featId) {
              onFeatureSelectRef.current(featId, feature);
            }
            const content = createIupPopupElement(feature?.properties || null, clickLat, clickLng, notifyCopy);
            openStandalonePopup(clickLat, clickLng, content);
          });
          featureLayer.on('mouseover', () => {
            if ('setStyle' in featureLayer && typeof (featureLayer as any).setStyle === 'function') {
              (featureLayer as any).setStyle({ fillOpacity: 0.92, weight: 3 });
            }
          });
          featureLayer.on('mouseout', () => {
            layer.resetStyle(featureLayer as any);
          });
        },
      }
    ).addTo(map);

    geoJsonLayerRef.current = layer;
  };

  // 6. Load WIUP GeoJSON & bind moveend viewport refresh
  useEffect(() => {
    if (!mapReady || !mapRef.current || !showWiup) return;
    const map = mapRef.current;
    let isMounted = true;

    let moveEndTimer: any = null;
    const handleMoveEnd = () => {
      if (!activeCollectionRef.current) return;
      if (activeCollectionRef.current.features.length > DIRECT_RENDER_THRESHOLD) {
        if (moveEndTimer) clearTimeout(moveEndTimer);
        moveEndTimer = setTimeout(() => {
          if (isMounted) renderWiupFeatures(false);
        }, 100);
      }
    };

    map.on('moveend', handleMoveEnd);

    async function loadData() {
      let collection: NormalizedFeatureCollection | null = wiupGeoJson || null;

      if (!collection) {
        if ((globalThis as any).__WIUP_MAP_GEOJSON_CACHE__) {
          collection = (globalThis as any).__WIUP_MAP_GEOJSON_CACHE__;
        } else {
          for (const url of ['/api/wiup', '/data/WIUP_Indonesia.geojson']) {
            try {
              const res = await fetch(url);
              if (res.ok) {
                const raw = await res.json();
                collection =
                  raw?.source && Array.isArray(raw?.features)
                    ? raw
                    : normalizeGeoJsonFeatureCollection(raw);
                (globalThis as any).__WIUP_MAP_GEOJSON_CACHE__ = collection;
                break;
              }
            } catch {
              // Try next fallback
            }
          }
        }
      }

      if (!isMounted || !collection) return;
      activeCollectionRef.current = collection;
      const bboxMap = new WeakMap<object, FeatureBbox>();
      const bboxes = collection.features.map((f) => {
        const b = computeFeatureBbox(f);
        bboxMap.set(f, b);
        return b;
      });
      precomputedBboxesRef.current = bboxes;
      featureBboxMapRef.current = bboxMap;
      lastViewportKeyRef.current = '';

      renderWiupFeatures(true);
      setWiupLoadedTick((t) => t + 1);

      if (wiupFitBoundsKey > 0 && wiupFitBoundsKey !== lastFitBoundsKeyRef.current) {
        lastFitBoundsKeyRef.current = wiupFitBoundsKey;
        const b = computeCollectionBounds(collection.features);
        if (b) {
          map.fitBounds([
            [b.minLat, b.minLng],
            [b.maxLat, b.maxLng],
          ]);
        }
      }
    }

    loadData();

    return () => {
      isMounted = false;
      if (moveEndTimer) clearTimeout(moveEndTimer);
      map.off('moveend', handleMoveEnd);
      if (geoJsonLayerRef.current && mapRef.current) {
        mapRef.current.removeLayer(geoJsonLayerRef.current);
        geoJsonLayerRef.current = null;
      }
    };
  }, [mapReady, showWiup, wiupGeoJson, wiupFitBoundsKey]);

  // 7. Refresh WIUP polygons when filters change
  useEffect(() => {
    if (!mapReady || !showWiup || !activeCollectionRef.current) return;
    lastViewportKeyRef.current = '';
    renderWiupFeatures(true);

    const collection = activeCollectionRef.current;
    if (
      (filterProvinsi !== 'ALL' || filterKabupaten !== 'ALL') &&
      !selectedFeatureIdRef.current &&
      mapRef.current
    ) {
      const matching = collection.features.filter(matchesFilters);
      if (matching.length > 0 && matching.length <= DIRECT_RENDER_THRESHOLD) {
        const b = computeCollectionBounds(matching);
        if (b) {
          mapRef.current.fitBounds([
            [b.minLat, b.minLng],
            [b.maxLat, b.maxLng],
          ]);
        }
      }
    }
  }, [mapReady, showWiup, filterProvinsi, filterKabupaten, filterJenisIzin, filterKomoditas, filteredWiupIds]);

  // 8. Zoom & highlight when table row is selected (standalone popup survives moveend)
  useEffect(() => {
    if (!mapReady || !mapRef.current || !showWiup) return;
    const map = mapRef.current;

    if (!selectedFeatureId) {
      lastOpenedFeatureIdRef.current = null;
      if (activePopupRef.current) {
        map.closePopup(activePopupRef.current);
        activePopupRef.current = null;
      }
      if (activeCollectionRef.current) renderWiupFeatures(true);
      return;
    }

    const collection = activeCollectionRef.current;
    const rawFeat = collection?.features.find((f) => String(f.id) === String(selectedFeatureId));

    if (rawFeat) {
      const b = computeFeatureBbox(rawFeat);
      const centerLat = b.minLat !== Infinity ? (b.minLat + b.maxLat) / 2 : KUKAR_CENTER[0];
      const centerLng = b.minLng !== Infinity ? (b.minLng + b.maxLng) / 2 : KUKAR_CENTER[1];

      // Only fitBounds & re-open popup at center when selected from table (not already clicked on map)
      const triggeredFromMapClick = lastOpenedFeatureIdRef.current === String(selectedFeatureId);
      lastOpenedFeatureIdRef.current = String(selectedFeatureId);

      renderWiupFeatures(true);

      if (!triggeredFromMapClick) {
        if (b.minLng !== Infinity && isMapAlive(map)) {
          map.fitBounds(
            [
              [b.minLat, b.minLng],
              [b.maxLat, b.maxLng],
            ],
            { maxZoom: 13, padding: [40, 40], animate: false }
          );
        }
        const content = createIupPopupElement(rawFeat.properties || null, centerLat, centerLng, notifyCopy);
        openStandalonePopup(centerLat, centerLng, content);
      }
    }
  }, [mapReady, showWiup, selectedFeatureId, wiupLoadedTick]);

  // 8b. HGU Viewport Layer & Click/Filter Sync
  const renderHguLayer = (features: any[]) => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !isMapAlive(map) || !showHgu) return;

    hguFeaturesRef.current = features;
    if (hguLayerRef.current) {
      map.removeLayer(hguLayerRef.current);
      hguLayerRef.current = null;
    }

    const layer = L.geoJSON(
      {
        type: 'FeatureCollection',
        features,
      } as any,
      {
        style: (feature: any) => {
          const props = feature?.properties || {};
          const featId = String(feature?.id ?? props.objectid ?? '');
          const isSelected = Boolean(
            selectedHguIdRef.current && featId === String(selectedHguIdRef.current)
          );
          return {
            fillColor: getHguColor(props.ktgr_ktdsn || '', props.skema || ''),
            fillOpacity: isSelected ? 0.88 : 0.62,
            color: isSelected ? '#00ffff' : '#ffffff',
            weight: isSelected ? 3.5 : 1.2,
          };
        },
        onEachFeature: (feature: any, featureLayer: LType.Layer) => {
          const featId = String(feature?.id ?? feature?.properties?.objectid ?? '');
          featureLayer.on('click', (e: LType.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(e);
            lastOpenedHguIdRef.current = featId;
            if (onHguSelectRef.current && featId) {
              onHguSelectRef.current(featId, feature);
            }
            const content = createHguPopupElement(
              feature?.properties || null,
              e.latlng.lat,
              e.latlng.lng,
              notifyCopy
            );
            openStandalonePopup(e.latlng.lat, e.latlng.lng, content);
          });
          featureLayer.on('mouseover', () => {
            if ('setStyle' in featureLayer && typeof (featureLayer as any).setStyle === 'function') {
              (featureLayer as any).setStyle({ fillOpacity: 0.9, weight: 3 });
            }
          });
          featureLayer.on('mouseout', () => {
            layer.resetStyle(featureLayer as any);
          });
        },
      }
    ).addTo(map);

    hguLayerRef.current = layer;
  };

  useEffect(() => {
    if (!mapReady || !mapRef.current || !showHgu) return;
    const map = mapRef.current;
    let isMounted = true;
    let debounceTimer: any = null;
    let activeAbort: AbortController | null = null;

    async function fetchHguViewport() {
      if (!isMounted || !mapRef.current) return;
      const b = mapRef.current.getBounds();
      const sw = b.getSouthWest();
      const ne = b.getNorthEast();
      const bboxStr = `${sw.lng.toFixed(4)},${sw.lat.toFixed(4)},${ne.lng.toFixed(4)},${ne.lat.toFixed(4)}`;
      const f = hguFiltersRef.current;
      const qs = new URLSearchParams({
        bbox: bboxStr,
        provinsi: f?.provinsi || 'ALL',
        kabupaten: f?.kabupaten || 'ALL',
        skema: f?.skema || 'ALL',
        kategori: f?.kategori || 'ALL',
        search: f?.search || '',
      });

      if (activeAbort) activeAbort.abort();
      activeAbort = new AbortController();

      try {
        const res = await fetch(`/api/hgu?${qs.toString()}`, { signal: activeAbort.signal });
        if (!res.ok || !isMounted) return;
        const fc = await res.json();
        if (!isMounted) return;
        const feats = Array.isArray(fc?.features) ? fc.features : [];
        const selFeat = selectedHguFeatureRef.current;
        const mergedFeats =
          selFeat &&
          selectedHguIdRef.current &&
          String(selFeat.id ?? selFeat.properties?.objectid ?? '') === String(selectedHguIdRef.current) &&
          !feats.some((f: any) => String(f.id ?? f.properties?.objectid ?? '') === String(selectedHguIdRef.current))
            ? [...feats, selFeat]
            : feats;
        renderHguLayer(mergedFeats);
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.warn('HGU viewport fetch failed:', err);
        }
      }
    }

    const scheduleFetch = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(fetchHguViewport, 220);
    };

    map.on('moveend', scheduleFetch);
    fetchHguViewport();

    return () => {
      isMounted = false;
      if (debounceTimer) clearTimeout(debounceTimer);
      if (activeAbort) activeAbort.abort();
      map.off('moveend', scheduleFetch);
      if (hguLayerRef.current && mapRef.current) {
        mapRef.current.removeLayer(hguLayerRef.current);
        hguLayerRef.current = null;
      }
    };
  }, [
    mapReady,
    showHgu,
    hguFilters?.provinsi,
    hguFilters?.kabupaten,
    hguFilters?.skema,
    hguFilters?.kategori,
    hguFilters?.search,
  ]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !showHgu) return;
    const map = mapRef.current;

    if (!selectedHguId) {
      lastOpenedHguIdRef.current = null;
      selectedHguFeatureRef.current = null;
      if (activePopupRef.current) {
        map.closePopup(activePopupRef.current);
        activePopupRef.current = null;
      }
      if (hguFeaturesRef.current.length > 0) {
        renderHguLayer(hguFeaturesRef.current);
      }
      return;
    }

    const triggeredFromMapClick = lastOpenedHguIdRef.current === String(selectedHguId);
    lastOpenedHguIdRef.current = String(selectedHguId);
    if (triggeredFromMapClick) {
      if (hguFeaturesRef.current.length > 0) renderHguLayer(hguFeaturesRef.current);
      return;
    }

    let isMounted = true;
    async function focusHguFeature() {
      let target = hguFeaturesRef.current.find((f) => String(f.id) === String(selectedHguId));
      if (!target) {
        try {
          const res = await fetch(`/api/hgu?id=${encodeURIComponent(String(selectedHguId))}`);
          if (res.ok) {
            const fc = await res.json();
            target = fc?.features?.[0];
          }
        } catch {
          // Ignore lookup error
        }
      }
      if (!isMounted || !target || !mapRef.current) return;

      selectedHguFeatureRef.current = target;
      const merged = hguFeaturesRef.current.some((f) => String(f.id) === String(target.id))
        ? hguFeaturesRef.current
        : [...hguFeaturesRef.current, target];
      renderHguLayer(merged);

      const b = computeFeatureBbox(target);
      const centerLat = b.minLat !== Infinity ? (b.minLat + b.maxLat) / 2 : KUKAR_CENTER[0];
      const centerLng = b.minLng !== Infinity ? (b.minLng + b.maxLng) / 2 : KUKAR_CENTER[1];

      if (b.minLng !== Infinity && isMapAlive(mapRef.current)) {
        mapRef.current.fitBounds(
          [
            [b.minLat, b.minLng],
            [b.maxLat, b.maxLng],
          ],
          { maxZoom: 13, padding: [40, 40], animate: false }
        );
      }
      const content = createHguPopupElement(target.properties || null, centerLat, centerLng, notifyCopy);
      openStandalonePopup(centerLat, centerLng, content);
    }

    focusHguFeature();
    return () => {
      isMounted = false;
    };
  }, [mapReady, showHgu, selectedHguId]);

  // 9. Render Regular Sector Markers (Pertambangan, Perkebunan, Lainnya)
  useEffect(() => {
    if (!mapReady || !mapRef.current || !leafletRef.current || !markersLayerRef.current) return;
    const L = leafletRef.current;
    const group = markersLayerRef.current;
    group.clearLayers();

    for (const m of markers) {
      if (m.lat == null || m.lng == null) continue;
      if ((m as any).isHotspot || (m as any).isWfs) continue;
      const isSelected = selectedMarkerId === m.id;
      const bg = getMarkerColor(m.subType);

      const icon = L.divIcon({
        className: 'sentinel-div-marker',
        html: `<div style="width:${isSelected ? 22 : 16}px;height:${isSelected ? 22 : 16}px;border-radius:9999px;background:${bg};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.45);${isSelected ? 'outline:3px solid #f59e0b;' : ''}"></div>`,
        iconSize: [isSelected ? 22 : 16, isSelected ? 22 : 16],
        iconAnchor: [isSelected ? 11 : 8, isSelected ? 11 : 8],
      });

      const marker = L.marker([m.lat, m.lng], { icon });
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (onMarkerClickRef.current) onMarkerClickRef.current(m.id);
        const content = createMarkerPopupElement(m, notifyCopy);
        openStandalonePopup(m.lat!, m.lng!, content);
      });
      marker.addTo(group);

      if (isSelected) {
        mapRef.current.panTo([m.lat, m.lng]);
        const content = createMarkerPopupElement(m, notifyCopy);
        openStandalonePopup(m.lat, m.lng, content);
      }
    }
  }, [mapReady, markers, selectedMarkerId]);

  const handleGoToLocation = () => {
    if (!mapRef.current || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current?.setView([pos.coords.latitude, pos.coords.longitude], 14);
        toast({
          title: 'Lokasi Ditemukan',
          description: 'Peta telah dipusatkan ke lokasi Anda saat ini.',
        });
      },
      (err) => {
        toast({
          variant: 'destructive',
          title: 'Gagal Mendapatkan Lokasi',
          description: err.message,
        });
      }
    );
  };

  return (
    <div className="relative w-full h-full">
      <style dangerouslySetInnerHTML={{
        __html: `
          .sentinel-leaflet-popup .leaflet-popup-content-wrapper {
            background: transparent;
            box-shadow: none;
            padding: 0;
            border-radius: 12px;
          }
          .sentinel-leaflet-popup .leaflet-popup-content {
            margin: 0;
            width: auto !important;
          }
          .sentinel-leaflet-popup .leaflet-popup-tip {
            background: #0f172a;
            border: 1px solid #334155;
          }
          .sentinel-leaflet-popup a.leaflet-popup-close-button {
            top: 8px;
            right: 8px;
            width: 24px;
            height: 24px;
            line-height: 22px;
            text-align: center;
            border-radius: 9999px;
            background: rgba(30, 41, 59, 0.9);
            color: #cbd5e1;
            font-size: 16px;
            font-weight: 700;
            border: 1px solid #475569;
            padding: 0;
            z-index: 10;
          }
          .sentinel-leaflet-popup a.leaflet-popup-close-button:hover {
            background: #334155;
            color: #ffffff;
          }
          .leaflet-container {
            background: #0f172a;
            z-index: 1;
          }
        `
      }} />
      <div ref={containerRef} className="w-full h-full min-h-[250px]" />

      {/* Top-right OSM Theme Switcher (Dark/Light) & Opnavi Place Search */}
      <div className="absolute top-3 right-3 z-[400] pointer-events-auto flex flex-col items-end gap-1.5 max-w-[calc(100%-1.5rem)]">
        <div className="flex items-center gap-1 bg-background/85 backdrop-blur-md border border-border/60 rounded-lg p-1 shadow-md max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            title="Cari Lokasi / Alamat (Opnavi API)"
            className={cn(
              'flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap',
              searchOpen
                ? 'bg-sky-500 text-white font-semibold shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
            )}
          >
            <Search className="h-3 w-3 flex-shrink-0" />
            <span className="hidden sm:inline">Cari</span>
          </button>
          <span className="h-4 w-px bg-border/60 mx-0.5 flex-shrink-0" />
          {OSM_MAP_STYLES.map((style) => {
            const isActive = mapStyle === style.id;
            const IconComponent = style.icon === 'moon' ? Moon : Sun;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => setMapStyle(style.id)}
                title={style.description}
                className={cn(
                  'flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap',
                  isActive
                    ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                )}
              >
                <IconComponent className="h-3 w-3 flex-shrink-0" />
                <span>{style.label}</span>
              </button>
            );
          })}
        </div>

        {searchOpen && (
          <div className="w-64 sm:w-72 bg-background/95 backdrop-blur-md border border-border/70 rounded-lg shadow-xl p-2 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              <input
                type="text"
                value={placeQuery}
                onChange={(e) => setPlaceQuery(e.target.value)}
                placeholder="Cari lokasi, desa, kecamatan..."
                className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                autoFocus
              />
              {placeQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setPlaceQuery('');
                    setPlaceResults([]);
                  }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {isSearchingPlace && (
              <div className="text-[11px] text-muted-foreground px-1 py-1">Mencari lokasi...</div>
            )}
            {placeResults.length > 0 && (
              <div className="max-h-48 overflow-y-auto divide-y divide-border/40 border-t border-border/40 pt-1">
                {placeResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      mapRef.current?.setView([item.lat, item.lng], 14, { animate: true });
                      setSearchOpen(false);
                      toastRef.current({
                        title: item.name,
                        description: item.address,
                      });
                    }}
                    className="w-full text-left px-1.5 py-1.5 hover:bg-muted/70 rounded transition-colors"
                  >
                    <div className="text-xs font-medium text-foreground truncate">{item.name}</div>
                    <div className="text-[10px] text-muted-foreground truncate">{item.address}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom-right Controls */}
      <div className="absolute bottom-4 right-3 z-[400] flex flex-col items-end gap-1.5 pointer-events-auto">
        {overlayMenuOpen && (
          <div className="mb-1 w-64 bg-background/95 backdrop-blur-md border border-border/70 rounded-lg shadow-xl p-2.5 space-y-2.5 text-xs">
            <div className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-1">
              Fokus Perbatasan Wilayah (OSM XML)
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { id: null, label: 'Semua' },
                { id: '5449459', label: 'Kaltim' },
                { id: '2388615', label: 'Kalsel' },
                { id: '2388613', label: 'Kalteng' },
              ].map((prov) => {
                const active = focusedProvinceId === prov.id;
                return (
                  <button
                    key={prov.label}
                    type="button"
                    onClick={() => {
                      if (!showProvinces) setShowProvinces(true);
                      setFocusedProvinceId(prov.id);
                      if (prov.id === null && provincesLayerRef.current && mapRef.current) {
                        const b = provincesLayerRef.current.getBounds();
                        if (b?.isValid()) {
                          mapRef.current.fitBounds(b, { padding: [20, 20], animate: true });
                        }
                      }
                    }}
                    className={cn(
                      'px-1.5 py-1 rounded text-[10px] font-medium border transition-colors',
                      active
                        ? 'bg-sky-500 text-white border-sky-400 font-semibold'
                        : 'bg-muted/50 text-foreground border-border/60 hover:bg-muted'
                    )}
                  >
                    {prov.label}
                  </button>
                );
              })}
            </div>

            <div className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-1 pt-0.5">
              Layer Spasial Tambahan
            </div>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-foreground">Batas Provinsi (OSM)</span>
              <input
                type="checkbox"
                checked={showProvinces}
                onChange={(e) => {
                  setShowProvinces(e.target.checked);
                  if (!e.target.checked) setFocusedProvinceId(null);
                }}
                className="accent-amber-500 h-3.5 w-3.5"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="flex items-center gap-1.5 text-foreground">
                <span
                  className="inline-block w-3 h-3 rounded-sm border border-emerald-400"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(135deg, rgba(16,185,129,0.75) 0 2px, transparent 2px 5px)',
                  }}
                />
                Arsir Kawasan Hutan
              </span>
              <input
                type="checkbox"
                checked={showForestHatch}
                onChange={(e) => setShowForestHatch(e.target.checked)}
                className="accent-emerald-500 h-3.5 w-3.5"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-foreground">Kehutanan (BIG)</span>
              <input
                type="checkbox"
                checked={showKehutanan}
                onChange={(e) => setShowKehutanan(e.target.checked)}
                className="accent-emerald-500 h-3.5 w-3.5"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-foreground">SDA &amp; Lingkungan (BIG)</span>
              <input
                type="checkbox"
                checked={showSdaLingkungan}
                onChange={(e) => setShowSdaLingkungan(e.target.checked)}
                className="accent-sky-500 h-3.5 w-3.5"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-foreground">Citra Satelit (Overlay)</span>
              <input
                type="checkbox"
                checked={showSatelliteOverlay}
                onChange={(e) => setShowSatelliteOverlay(e.target.checked)}
                className="accent-indigo-500 h-3.5 w-3.5"
              />
            </label>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-foreground">Info Alamat Klik (Opnavi)</span>
              <input
                type="checkbox"
                checked={showOpnaviClickInfo}
                onChange={(e) => setShowOpnaviClickInfo(e.target.checked)}
                className="accent-cyan-500 h-3.5 w-3.5"
              />
            </label>
          </div>
        )}
        <div className="flex flex-col gap-1.5 shadow-lg">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={cn(
            'w-9 h-9 bg-background/90 backdrop-blur border-border/50',
            (overlayMenuOpen || showForestHatch || showKehutanan || showSdaLingkungan || showSatelliteOverlay || focusedProvinceId !== null) &&
              'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
          )}
          onClick={() => setOverlayMenuOpen((o) => !o)}
          title="Fokus Wilayah, Arsir Kawasan Hutan, & Layer Spasial"
        >
          <MapIcon className="w-4 h-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={cn(
            'w-9 h-9 bg-background/90 backdrop-blur border-border/50',
            isPanLocked ? 'text-red-500 bg-red-500/10' : 'text-foreground'
          )}
          onClick={() => setIsPanLocked((p) => !p)}
          title={isPanLocked ? 'Buka Kunci Geser Peta' : 'Kunci Geser Peta'}
        >
          {isPanLocked ? <Lock className="w-4 h-4" /> : <Hand className="w-4 h-4" />}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={handleGoToLocation}
          className="h-9 w-9 bg-background/80 hover:bg-background backdrop-blur-md border-border/60 shadow-md text-foreground"
          title="Lokasi Saya Saat Ini"
        >
          <LocateFixed className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setMapStyle(mapStyle === 'dark' ? 'light' : 'dark')}
          className={cn(
            'h-9 w-9 bg-background/80 hover:bg-background backdrop-blur-md border-border/60 shadow-md',
            mapStyle === 'light' && 'bg-amber-500/20 border-amber-500/50 text-amber-500'
          )}
          title="Ganti Tema OSM Gelap / Terang"
        >
          <Layers className="h-4 w-4" />
        </Button>
        <div className="flex flex-col rounded-md border border-border/60 bg-background/80 backdrop-blur-md shadow-md divide-y divide-border/50 overflow-hidden">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => mapRef.current?.zoomIn()}
            className="h-9 w-9 rounded-none hover:bg-muted/80 text-foreground"
            title="Perbesar"
          >
            <Plus className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => mapRef.current?.zoomOut()}
            className="h-9 w-9 rounded-none hover:bg-muted/80 text-foreground"
            title="Perkecil"
          >
            <Minus className="h-4 w-4" />
          </Button>
        </div>
        </div>
      </div>
    </div>
  );
}
