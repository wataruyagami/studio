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

function processHotspots(rawHotspots: any[]) {
  const DISTANCE_THRESHOLD_KM = 1.1; // ~0.01 degrees

  const clusters: any[][] = [];

  // Group hotspots into clusters
  for (const hotspot of rawHotspots) {
    if (hotspot.latitude == null || hotspot.longitude == null) continue;

    let addedToCluster = false;
    for (const cluster of clusters) {
      const first = cluster[0];
      const dist = getDistanceFromLatLonInKm(
        hotspot.latitude, hotspot.longitude,
        first.latitude, first.longitude
      );
      if (dist <= DISTANCE_THRESHOLD_KM) {
        cluster.push(hotspot);
        addedToCluster = true;
        break;
      }
    }

    if (!addedToCluster) {
      clusters.push([hotspot]);
    }
  }

  // Process each cluster into a single scored record
  return clusters.map((cluster, index) => {
    // 1. Calculate Centroid
    const sumLat = cluster.reduce((sum, h) => sum + h.latitude, 0);
    const sumLng = cluster.reduce((sum, h) => sum + h.longitude, 0);
    const centroid_latitude = sumLat / cluster.length;
    const centroid_longitude = sumLng / cluster.length;

    // 2. Parse sensors & detect unique satellites
    const detected_by_satellites = cluster.map(h => ({
      sensor: h.satellite || 'Unknown',
      instrument: h.instrument || 'Unknown',
      acq_date: h.acq_date,
      acq_time: h.acq_time,
      confidence: h.confidence || 'Medium',
      brightness: h.brightness != null ? parseFloat(h.brightness) : null,
      frp: h.frp != null ? parseFloat(h.frp) : null,
      raw_coordinates: [h.latitude, h.longitude]
    }));

    // For unique tracking, normalize instrument/satellite names slightly to avoid duplicate counts for same instrument
    const uniqueInstruments = new Set(
      cluster.map(h => {
        const inst = String(h.instrument || h.satellite || '').toLowerCase();
        if (inst.includes('viirs')) return 'viirs';
        if (inst.includes('modis')) return 'modis';
        if (inst.includes('landsat')) return 'landsat';
        return inst;
      })
    );

    // 3. Base Weight
    let baseWeight = 10; // default low
    const hasHighConf = cluster.some(h => (String(h.confidence) || '').toLowerCase().includes('high') || (String(h.confidence) || '').toLowerCase() === 'h');
    const hasMedConf = cluster.some(h => (String(h.confidence) || '').toLowerCase().includes('medium') || (String(h.confidence) || '').toLowerCase().includes('nominal') || (String(h.confidence) || '').toLowerCase() === 'm' || (String(h.confidence) || '').toLowerCase() === 'n');

    if (hasHighConf) baseWeight = 40;
    else if (hasMedConf) baseWeight = 20;

    // 4. Multi-Satellite Bonus
    const multiSatelliteBonus = uniqueInstruments.size > 1 ? 40 : 0;

    // 5. Radiance Bonus
    const total_frp = cluster.reduce((sum, h) => sum + (parseFloat(h.frp) || 0), 0);
    const max_brightness = Math.max(...cluster.map(h => parseFloat(h.brightness) || 0));

    let radianceBonus = 0;
    if (total_frp > 100 || max_brightness > 330) {
      radianceBonus = 10;
    } else if (total_frp > 50 || max_brightness > 310) {
      radianceBonus = 5;
    }

    // Total score
    let score = baseWeight + multiSatelliteBonus + radianceBonus;
    score = Math.min(Math.max(score, 30), 100); // clamp between 30 and 100
    // Guarantee high confidence if multi-satellite confirmed
    if (uniqueInstruments.size > 1 && score < 90) score = Math.max(score, 90);

    // Validation status
    let validation_status = 'Unverified / Low Confidence';
    if (score >= 90) validation_status = 'VERIFIED HOTSPOT / HIGH CONFIDENCE';
    else if (score >= 70) validation_status = 'Moderate Confidence';

    // Dates
    const allDates = cluster
      .map(h => {
        if (h.createdAt) {
          const t = new Date(h.createdAt).getTime();
          if (!isNaN(t)) return t;
        }
        if (h.acq_date) {
          const paddedTime = String(h.acq_time || '0000').padStart(4, '0');
          const timeStr = `${paddedTime.slice(0, 2)}:${paddedTime.slice(2, 4)}:00Z`;
          const t = new Date(`${h.acq_date}T${timeStr}`).getTime();
          if (!isNaN(t)) return t;
        }
        return 0;
      })
      .filter(t => !isNaN(t) && t > 0)
      .sort((a, b) => a - b);

    const first_detected = allDates.length > 0 ? new Date(allDates[0]).toISOString() : new Date().toISOString();
    const last_detected = allDates.length > 0 ? new Date(allDates[allDates.length - 1]).toISOString() : new Date().toISOString();
    const dateStr = first_detected.split('T')[0].replace(/-/g, '');

    return {
      cluster_id: `cl_${centroid_latitude.toFixed(4)}_${centroid_longitude.toFixed(4)}_${dateStr}_${index}`,
      centroid_latitude,
      centroid_longitude,
      system_confidence_score: score,
      validation_status,
      detected_by_satellites,
      first_detected,
      last_detected,
      total_frp,
      // UI Helpers to maintain frontend compatibility
      id: `cl_${centroid_latitude.toFixed(4)}_${centroid_longitude.toFixed(4)}_${dateStr}_${index}`,
      latitude: centroid_latitude,
      longitude: centroid_longitude,
      name: `Titik Panas Karhutla (Score: ${score})`,
      isHotspot: true,
      category: 'Hotspot',
      createdAt: last_detected,
      acq_date: last_detected.split('T')[0],
      acq_time: last_detected.split('T')[1].slice(0,5).replace(':', ''),
      subType: validation_status, // This is mapped to validation_status for UI
      confidence: score >= 90 ? 'High' : score >= 70 ? 'Medium' : 'Low', // Fallback for filtering
      location: `Lat: ${centroid_latitude.toFixed(4)}, Lng: ${centroid_longitude.toFixed(4)}`
    };
  });
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const area = (searchParams.get('area') || 'kukar').toLowerCase();
    const days = searchParams.get('days') || '24hrs';

    let rawHotspots: any[] = [];

    try {
      const snapshot = await firestore.collection('validated_hotspots').get();
      rawHotspots = snapshot.docs.map(doc => {
        const data = doc.data();
        if (data.createdAt && typeof data.createdAt.toDate === 'function') {
          data.createdAt = data.createdAt.toDate().toISOString();
        }
        if (data.expiresAt && typeof data.expiresAt.toDate === 'function') {
          data.expiresAt = data.expiresAt.toDate().toISOString();
        }
        return {
          ...data,
          isHotspot: true,
        };
      });
    } catch (dbErr) {
      console.warn("Firestore validated_hotspots fetch error:", dbErr);
    }

    // Fallback: If Firestore has no validated hotspots, fetch live WFS FIRMS NASA hotspots directly
    if (rawHotspots.length === 0) {
      try {
        const wfsUrl = new URL('/api/wfs-hotspots', request.url);
        wfsUrl.searchParams.set('area', area);
        wfsUrl.searchParams.set('days', days);
        const wfsRes = await fetch(wfsUrl.toString(), { cache: 'no-store' });
        if (wfsRes.ok) {
          const wfsData = await wfsRes.json();
          if (wfsData && Array.isArray(wfsData.hotspots)) {
            rawHotspots = wfsData.hotspots;
          }
        }
      } catch (wfsErr) {
        console.error("WFS fallback error in /api/hotspots:", wfsErr);
      }
    }

    // Process raw hotspots into consolidated clusters with scores
    const processedHotspots = processHotspots(rawHotspots);

    const responsePayload = JSON.stringify({ hotspots: processedHotspots });
    const etag = `W/"${Buffer.from(responsePayload).length}_${processedHotspots.length}"`;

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
