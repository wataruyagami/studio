import { NextResponse } from 'next/server';

const FIRMS_WFS_KEY = '26222161c7f9afa5917b34f92e2ffd4f';
const BASE_WFS_URL = `https://firms.modaps.eosdis.nasa.gov/mapserver/wfs/SouthEast_Asia/${FIRMS_WFS_KEY}/`;

const DEFAULT_LAYERS_24HRS = [
  'ms:fires_snpp_24hrs',
  'ms:fires_noaa20_24hrs',
  'ms:fires_noaa21_24hrs',
  'ms:fires_modis_24hrs'
];

const DEFAULT_LAYERS_7DAYS = [
  'ms:fires_snpp_7days',
  'ms:fires_noaa20_7days',
  'ms:fires_noaa21_7days',
  'ms:fires_modis_7days'
];

export const revalidate = 0; // Disable static cache

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const areaParam = (searchParams.get('area') || 'kukar').toLowerCase();
    const daysParam = searchParams.get('days') || '24hrs';
    
    // Choose layer set based on days parameter
    const targetLayers = daysParam === '7days' || daysParam === '7' ? DEFAULT_LAYERS_7DAYS : DEFAULT_LAYERS_24HRS;

    // Define BBOX bounds strictly for Kutai Kartanegara & surrounding Kaltim (minLat,minLng,maxLat,maxLng for WFS)
    let bboxStr = '-1.25,115.50,1.05,117.70'; // Kutai Kartanegara bounds
    let filterBounds: { minLng: number; minLat: number; maxLng: number; maxLat: number } = {
      minLng: 115.50, minLat: -1.25, maxLng: 117.70, maxLat: 1.05
    };

    if (areaParam === 'kaltim') {
      bboxStr = '-1.40,115.30,1.25,117.85'; // Kalimantan Timur vicinity bounds
      filterBounds = { minLng: 115.30, minLat: -1.40, maxLng: 117.85, maxLat: 1.25 };
    }

    const allFeatures: any[] = [];

    // Fetch features in parallel from requested WFS layers
    await Promise.all(
      targetLayers.map(async (layerName) => {
        try {
          let wfsUrl = `${BASE_WFS_URL}?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAME=${encodeURIComponent(layerName)}&OUTPUTFORMAT=application/json`;
          if (bboxStr) {
            wfsUrl += `&BBOX=${encodeURIComponent(bboxStr)}`;
          }

          const res = await fetch(wfsUrl, { cache: 'no-store' });
          if (!res.ok) return;

          const data = await res.json();
          if (data && Array.isArray(data.features)) {
            for (const feat of data.features) {
              const coords = feat.geometry?.coordinates;
              if (!coords || coords.length < 2) continue;
              const lng = coords[0];
              const lat = coords[1];

              if (filterBounds && (lng < filterBounds.minLng || lng > filterBounds.maxLng || lat < filterBounds.minLat || lat > filterBounds.maxLat)) {
                continue;
              }

              const props = feat.properties || {};
              const confRaw = props.confidence;
              let confLevel: 'High' | 'Medium' | 'Low' = 'Medium';
              if (confRaw != null) {
                const confStr = String(confRaw).toLowerCase();
                const confNum = Number(confStr);
                if (!isNaN(confNum)) {
                  if (confNum < 35) continue;
                  confLevel = confNum >= 80 ? 'High' : confNum >= 40 ? 'Medium' : 'Low';
                } else if (confStr === 'h' || confStr === 'high') {
                  confLevel = 'High';
                } else if (confStr === 'l' || confStr === 'low') {
                  confLevel = 'Low';
                }
              }

              const satName = layerName.includes('snpp') ? 'VIIRS SNPP (WFS)' :
                              layerName.includes('noaa20') ? 'VIIRS NOAA-20 (WFS)' :
                              layerName.includes('noaa21') ? 'VIIRS NOAA-21 (WFS)' :
                              layerName.includes('modis') ? 'MODIS (WFS)' : 'NASA FIRMS WFS';

              allFeatures.push({
                id: `wfs_${layerName}_${lat}_${lng}_${props.acq_date}_${props.acq_time}`.replace(/[\.\-\:]/g, '_'),
                name: `Titik Panas WFS (${satName})`,
                subType: `Confidence: ${confLevel}`,
                latitude: lat,
                longitude: lng,
                brightness: props.brightness != null ? parseFloat(props.brightness) : null,
                confidence: confLevel,
                acq_date: props.acq_date || new Date().toISOString().slice(0, 10),
                acq_time: props.acq_time ? String(props.acq_time) : '',
                satellite: satName,
                instrument: layerName.includes('modis') ? 'MODIS' : 'VIIRS',
                frp: props.frp != null ? parseFloat(props.frp) : null,
                daynight: props.daynight || 'D',
                location: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
                isHotspot: true,
                isWfs: true,
                category: 'Hotspot',
                createdAt: new Date().toISOString(),
              });
            }
          }
        } catch (err: any) {
          console.error(`Error fetching WFS layer ${layerName}:`, err.message);
        }
      })
    );

    const responsePayload = JSON.stringify({
      type: 'FeatureCollection',
      totalFeatures: allFeatures.length,
      hotspots: allFeatures,
    });

    const etag = `W/"wfs_${Buffer.from(responsePayload).length}_${allFeatures.length}"`;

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
