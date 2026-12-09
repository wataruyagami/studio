'use client';

import { getStorage, ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';

/**
 * Compresses a data URL on canvas so it fits safely inside a Firestore document
 * when Firebase Storage is unavailable (e.g., local portable mode or disabled billing).
 */
async function compressDataUrlForFirestore(dataUrl: string, maxDim = 900, quality = 0.72): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function uploadObjectPhotoWithFallback(
  storagePath: string,
  dataUrl: string
): Promise<{
  imageUrl: string;
  storedInStorage: boolean;
  storageRefPath?: string;
}> {
  try {
    const storage = getStorage();
    const refObj = storageRef(storage, storagePath);
    await uploadString(refObj, dataUrl, 'data_url');
    const downloadUrl = await getDownloadURL(refObj);
    return {
      imageUrl: downloadUrl,
      storedInStorage: true,
      storageRefPath: storagePath,
    };
  } catch (storageErr) {
    console.warn('Firebase Storage tidak tersedia, menyimpan foto terkompresi langsung ke Firestore:', storageErr);
    let compressed = await compressDataUrlForFirestore(dataUrl, 900, 0.72);
    if (compressed.length > 450_000) {
      compressed = await compressDataUrlForFirestore(dataUrl, 640, 0.58);
    }
    return {
      imageUrl: compressed,
      storedInStorage: false,
    };
  }
}
