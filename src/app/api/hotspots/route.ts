import { NextResponse } from 'next/server';
import { firestore } from '../../../firebase/server';

export const revalidate = 0; // Disable cache

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const area = (searchParams.get('area') || 'kukar').toLowerCase();
    const days = searchParams.get('days') || '24hrs';

    let hotspots: any[] = [];

    try {
      const snapshot = await firestore.collection('validated_hotspots').get();
      const now = new Date();
      const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
      
      hotspots = snapshot.docs
        .map(doc => {
          const data = doc.data();
          if (data.createdAt && typeof data.createdAt.toDate === 'function') {
            data.createdAt = data.createdAt.toDate().toISOString();
          }
          if (data.expiresAt && typeof data.expiresAt.toDate === 'function') {
            data.expiresAt = data.expiresAt.toDate().toISOString();
          }
          const systemScore = data.analysis?.system_confidence_score ?? data.confidenceScore ?? 0;
          const validationStatus = data.analysis?.status || data.statusLabel || '';
          return {
            ...data,
            latitude: data.centroid ? data.centroid.latitude : data.latitude,
            longitude: data.centroid ? data.centroid.longitude : data.longitude,
            name: data.source_detections ? `Hotspot (${data.analysis?.total_satellites_detected || 1} Sensor)` : (data.name || 'Titik Panas'),
            subType: `${validationStatus} - Skor: ${systemScore}%`,
            system_confidence_score: systemScore,
            validation_status: validationStatus,
            isHotspot: true,
          };
        })
        .filter((h: any) => {
          // Filter out documents that should have been deleted by the background job
          if (h.expiresAt) {
            const exp = new Date(h.expiresAt);
            if (exp <= now) return false;
          }
          if (h.analysis?.last_updated_at) {
            const lastUpdated = new Date(h.analysis.last_updated_at);
            if (lastUpdated < twoDaysAgo) return false;
          } else if (h.createdAt) {
            const created = new Date(h.createdAt);
            if (created < twoDaysAgo) return false;
          }
          return true;
        });
    } catch (dbErr) {
      console.warn("Firestore validated_hotspots fetch error:", dbErr);
    }

    // Fallback: If Firestore has no validated hotspots, fetch live WFS FIRMS NASA hotspots directly
    if (hotspots.length === 0) {
      try {
        const wfsUrl = new URL('/api/wfs-hotspots', request.url);
        wfsUrl.searchParams.set('area', area);
        wfsUrl.searchParams.set('days', days);
        const wfsRes = await fetch(wfsUrl.toString(), { cache: 'no-store' });
        if (wfsRes.ok) {
          const wfsData = await wfsRes.json();
          if (wfsData && Array.isArray(wfsData.hotspots)) {
            hotspots = wfsData.hotspots;
          }
        }
      } catch (wfsErr) {
        console.error("WFS fallback error in /api/hotspots:", wfsErr);
      }
    }

    // Hanya tampilkan data dengan confidence score >= 35
    // Jika dari validated_hotspots, fieldnya `confidenceScore`
    // Jika dari WFS fallback, bisa jadi confidence berupa string atau numerik, tapi WFS route sudah memfilternya
    const filteredHotspots = hotspots.filter(h => {
        if (h.confidenceScore !== undefined) {
             return h.confidenceScore >= 35;
        }
        return true; // WFS fallback sudah difilter di routenya
    });

    const responsePayload = JSON.stringify({ hotspots: filteredHotspots });
    const etag = `W/"${Buffer.from(responsePayload).length}_${filteredHotspots.length}"`;

    const clientEtag = request.headers.get('if-none-match');
    if (clientEtag === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          'ETag': etag,
          'Cache-Control': 'public, max-age=180, s-maxage=300, stale-while-revalidate=600',
        },
      });
    }

    return new NextResponse(responsePayload, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'ETag': etag,
        'Cache-Control': 'public, max-age=180, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
