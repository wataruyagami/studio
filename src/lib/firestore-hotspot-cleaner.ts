import { Firestore, collection, getDocs, writeBatch, doc } from 'firebase/firestore';

/**
 * Directly purges all documents in the `validated_hotspots` collection
 * that are dated before the specified cutoff date (default: 27 August 2026).
 * This runs directly against the live Firestore database using batch deletes.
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

    // 1. Check acq_date (YYYY-MM-DD)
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

  console.log(
    `[Firestore Cleanup] Berhasil menghapus ${deletedCount} dari ${snapshot.docs.length} dokumen di bawah ${beforeDateStr} langsung dari database Firestore.`
  );

  return { deletedCount, totalChecked: snapshot.docs.length };
}
