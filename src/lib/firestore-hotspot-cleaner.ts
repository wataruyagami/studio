import { Firestore, collection, getDocs, writeBatch } from 'firebase/firestore';

/**
 * Automatically purges any document in `validated_hotspots` that is older than 2x24 hours (48 hours).
 * Evaluates `createdAt`, `expiresAt`, `last_detected`, and `acq_date`.
 */
export async function autoCleanHotspotsBeyond48Hours(
  firestore: Firestore,
  maxAgeHours = 48
): Promise<{ deletedCount: number; totalChecked: number }> {
  if (!firestore) return { deletedCount: 0, totalChecked: 0 };

  const now = Date.now();
  const maxAgeMs = maxAgeHours * 60 * 60 * 1000;
  const cutoffTimestamp = now - maxAgeMs;

  const collectionRef = collection(firestore, 'validated_hotspots');
  const snapshot = await getDocs(collectionRef);

  let deletedCount = 0;
  let batch = writeBatch(firestore);
  let opCount = 0;

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data();
    let isExpired = false;

    // 1. Check explicit expiresAt
    if (data.expiresAt) {
      const exp =
        typeof data.expiresAt.toDate === 'function'
          ? data.expiresAt.toDate().getTime()
          : new Date(data.expiresAt).getTime();
      if (!isNaN(exp) && exp <= now) {
        isExpired = true;
      }
    }

    // 2. Check createdAt > 48 hours
    if (!isExpired && data.createdAt) {
      const created =
        typeof data.createdAt.toDate === 'function'
          ? data.createdAt.toDate().getTime()
          : new Date(data.createdAt).getTime();
      if (!isNaN(created) && created < cutoffTimestamp) {
        isExpired = true;
      }
    }

    // 3. Check last_detected > 48 hours
    if (!isExpired && data.last_detected) {
      const last =
        typeof data.last_detected.toDate === 'function'
          ? data.last_detected.toDate().getTime()
          : new Date(data.last_detected).getTime();
      if (!isNaN(last) && last < cutoffTimestamp) {
        isExpired = true;
      }
    }

    // 4. Check acq_date + acq_time > 48 hours
    if (!isExpired && data.acq_date) {
      const paddedTime = String(data.acq_time || '0000')
        .replace(/[^0-9]/g, '')
        .padStart(4, '0');
      const timeStr = `${paddedTime.slice(0, 2)}:${paddedTime.slice(2, 4)}:00Z`;
      const acqTime = new Date(`${data.acq_date}T${timeStr}`).getTime();
      if (!isNaN(acqTime) && acqTime < cutoffTimestamp) {
        isExpired = true;
      }
    }

    if (isExpired) {
      batch.delete(docSnap.ref);
      deletedCount++;
      opCount++;

      if (opCount >= 400) {
        await batch.commit();
        batch = writeBatch(firestore);
        opCount = 0;
      }
    }
  }

  if (opCount > 0) {
    await batch.commit();
  }

  if (deletedCount > 0) {
    console.log(
      `[Auto-Clean 2x24h] Berhasil menghapus ${deletedCount} dokumen kadaluarsa (> 48 jam) dari koleksi validated_hotspots.`
    );
  }

  return { deletedCount, totalChecked: snapshot.docs.length };
}

/**
 * Directly purges all documents in the `validated_hotspots` collection
 * that are dated before the specified cutoff date (default: 27 August 2026).
 */
export async function cleanupOldHotspotsDirectly(
  firestore: Firestore,
  beforeDateStr: string = '2026-08-27'
): Promise<{ deletedCount: number; totalChecked: number }> {
  if (!firestore) return { deletedCount: 0, totalChecked: 0 };

  const cutoffDate = new Date(`${beforeDateStr}T00:00:00.000Z`);
  const collectionRef = collection(firestore, 'validated_hotspots');
  const snapshot = await getDocs(collectionRef);

  let deletedCount = 0;
  let batch = writeBatch(firestore);
  let opCount = 0;

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data();
    let docDate: Date | null = null;

    if (data.acq_date) {
      docDate = new Date(`${data.acq_date}T00:00:00.000Z`);
    } else if (data.createdAt) {
      docDate =
        typeof data.createdAt.toDate === 'function'
          ? data.createdAt.toDate()
          : new Date(data.createdAt);
    } else if (data.last_detected) {
      docDate = new Date(data.last_detected);
    }

    if (docDate && !isNaN(docDate.getTime()) && docDate < cutoffDate) {
      batch.delete(docSnap.ref);
      deletedCount++;
      opCount++;

      if (opCount >= 400) {
        await batch.commit();
        batch = writeBatch(firestore);
        opCount = 0;
      }
    }
  }

  if (opCount > 0) {
    await batch.commit();
  }

  return { deletedCount, totalChecked: snapshot.docs.length };
}

/**
 * Purges any hotspot from `validated_hotspots` that is outside Kutai Kartanegara & immediate Kaltim region
 * or has been geocoded to other provinces (e.g. Kalimantan Tengah, Kalimantan Selatan, Kalimantan Barat, Kalimantan Utara).
 */
export async function purgeOutOfRegionHotspots(
  firestore: Firestore
): Promise<{ deletedCount: number; totalChecked: number }> {
  if (!firestore) return { deletedCount: 0, totalChecked: 0 };

  const collectionRef = collection(firestore, 'validated_hotspots');
  const snapshot = await getDocs(collectionRef);

  let deletedCount = 0;
  let batch = writeBatch(firestore);
  let opCount = 0;

  // Kutai Kartanegara & immediate Kaltim border bounds
  const MIN_LNG = 115.30;
  const MAX_LNG = 117.85;
  const MIN_LAT = -1.40;
  const MAX_LAT = 1.25;

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data();
    const lat = data.latitude ?? data.centroid?.latitude;
    const lng = data.longitude ?? data.centroid?.longitude;
    const prov = (data.provinsi || '').toLowerCase();
    
    let isOutOfRegion = false;

    // Check province name
    if (
      prov &&
      prov !== '-' &&
      !prov.includes('kalimantan timur') &&
      !prov.includes('kaltim')
    ) {
      isOutOfRegion = true;
    }

    // Check geographical coordinates
    if (lat != null && lng != null) {
      if (lat < MIN_LAT || lat > MAX_LAT || lng < MIN_LNG || lng > MAX_LNG) {
        isOutOfRegion = true;
      }
    }

    if (isOutOfRegion) {
      batch.delete(docSnap.ref);
      deletedCount++;
      opCount++;

      if (opCount >= 400) {
        await batch.commit();
        batch = writeBatch(firestore);
        opCount = 0;
      }
    }
  }

  if (opCount > 0) {
    await batch.commit();
  }

  if (deletedCount > 0) {
    console.log(
      `[Geographic Purge] Berhasil menghapus ${deletedCount} dokumen titik panas luar wilayah Kukar/Kaltim dari database.`
    );
  }

  return { deletedCount, totalChecked: snapshot.docs.length };
}

