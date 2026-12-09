'use client';

export async function fetchFormattedAddress(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `/api/reverse-geocode?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.displayName && String(data.displayName).trim() !== '') {
      return String(data.displayName).trim();
    }
    const parts = [
      data?.desa && data.desa !== '-' ? `Desa ${data.desa}` : '',
      data?.kecamatan && data.kecamatan !== '-' ? `Kec. ${data.kecamatan}` : '',
      data?.kabupaten && data.kabupaten !== '-' ? data.kabupaten : '',
      data?.provinsi && data.provinsi !== '-' ? data.provinsi : '',
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
  } catch {
    return null;
  }
}
