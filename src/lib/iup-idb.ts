'use client';

import type { NormalizedFeatureCollection } from './iup-geojson';

const DB_NAME = 'sentinel_iup_geojson_db';
const DB_VERSION = 1;
const STORE_NAME = 'geojson_store';
const ACTIVE_KEY = 'custom_iup_geojson';

export interface StoredIupGeoJson {
  geojson: NormalizedFeatureCollection;
  fileName: string;
  importedAt: string;
  featureCount: number;
}

function openIupDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB.'));
  });
}

export async function saveCustomIupGeoJson(payload: StoredIupGeoJson): Promise<void> {
  const db = await openIupDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(payload, ACTIVE_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Gagal menyimpan GeoJSON ke IndexedDB.'));
    };
  });
}

export async function loadCustomIupGeoJson(): Promise<StoredIupGeoJson | null> {
  try {
    const db = await openIupDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(ACTIVE_KEY);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredIupGeoJson) || null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error || new Error('Gagal membaca GeoJSON dari IndexedDB.'));
      };
    });
  } catch {
    return null;
  }
}

export async function clearCustomIupGeoJson(): Promise<void> {
  try {
    const db = await openIupDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(ACTIVE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore cleanup errors when IndexedDB is unavailable
  }
}
