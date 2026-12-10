import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

interface OverlapItem {
  type: 'IUP' | 'HGU';
  id: string;
  name: string;
  badanUsaha?: string;
  alamat?: string;
  izin: string;
  komoditas: string;
  kabupaten: string;
  provinsi: string;
  forestSkema: string;
  luasTotalHa: number;
  luasIrisanHa: number;
  persentaseIrisan: number;
  center: [number, number];
}

interface OverlapSummaryFile {
  iupCount: number;
  hguCount: number;
  items: OverlapItem[];
}

interface NewsArticle {
  title: string;
  snippet: string;
  source?: string;
  publishedAt?: string;
  url?: string;
}

interface AiNewsResult {
  companyName: string;
  resolvedAddress: string;
  overlap: OverlapItem | null;
  aiSummary: string;
  legalNote: string;
  aiMode: 'gemini-grounded' | 'live-news-verified';
  news: NewsArticle[];
  sources: Array<{ title: string; url: string }>;
  generatedAt: string;
}

let cachedSummary: OverlapSummaryFile | null = null;
const aiCache = new Map<string, { data: AiNewsResult; expiresAt: number }>();

async function loadOverlapSummary(): Promise<OverlapSummaryFile | null> {
  if (cachedSummary) return cachedSummary;
  try {
    const filePath = /*turbopackIgnore: true*/ path.join(
      process.cwd(),
      'public',
      'data',
      'forest-overlap-summary.json'
    );
    const text = await fs.readFile(filePath, 'utf8');
    cachedSummary = JSON.parse(text) as OverlapSummaryFile;
    return cachedSummary;
  } catch {
    return null;
  }
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, '')
    .trim();
}

async function fetchLiveNewsRss(query: string, limit = 4): Promise<NewsArticle[]> {
  const cleanQ = query.trim();
  if (!cleanQ) return [];
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
      cleanQ
    )}&hl=id&gl=ID&ceid=ID:id`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SENTINEL-Reskukar/1.0' },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
    const articles: NewsArticle[] = [];

    for (const block of itemMatches.slice(0, limit)) {
      const rawTitle = (block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
      const rawLink = (block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '';
      const rawPubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || '';
      const rawSource = (block.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || '';

      const fullTitle = decodeXmlEntities(rawTitle);
      const source = decodeXmlEntities(rawSource);
      const cleanTitle = source && fullTitle.endsWith(` - ${source}`)
        ? fullTitle.slice(0, -(` - ${source}`).length).trim()
        : fullTitle;
      const link = decodeXmlEntities(rawLink);
      let publishedAt = '';
      if (rawPubDate) {
        const d = new Date(decodeXmlEntities(rawPubDate));
        if (!isNaN(d.getTime())) {
          publishedAt = new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }).format(d);
        }
      }

      if (cleanTitle && link) {
        articles.push({
          title: cleanTitle,
          snippet: source ? `Sumber media: ${source}${publishedAt ? ` (${publishedAt})` : ''}` : publishedAt,
          source: source || undefined,
          publishedAt: publishedAt || undefined,
          url: link,
        });
      }
    }

    return articles;
  } catch {
    return [];
  }
}

async function resolveOpnaviAddress(lat?: number, lng?: number): Promise<string | null> {
  if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const opnaviKey = process.env.OPNAVI_WEB_SERVICE_KEY || '02473889e262cbd4a895540d9b89a57c';
  try {
    const res = await fetch(
      `https://sg-restapi.opnavi.com/v3/geocode/regeo?key=${encodeURIComponent(
        opnaviKey
      )}&location=${encodeURIComponent(`${lng},${lat}`)}&extensions=all&output=json`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.status !== '1' || !data?.regeocode) return null;
    const c = data.regeocode.addressComponent || {};
    const s = (v: any) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : '');
    const parts = [
      s(c.streetNumber?.street),
      s(c.township),
      s(c.district) ? `Kec. ${s(c.district)}` : '',
      s(c.city),
      s(c.province),
    ].filter(Boolean);
    return parts.join(', ') || s(data.regeocode.formatted_address) || null;
  } catch {
    return null;
  }
}

async function queryGeminiWithSearch(prompt: string, apiKey: string) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const payloadWithSearch = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    tools: [{ google_search: {} }],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1024,
    },
  };

  let res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payloadWithSearch),
  });

  if (!res.ok) {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1024,
        },
      }),
    });
  }

  if (!res.ok) {
    throw new Error(`Gemini API HTTP ${res.status}`);
  }

  return res.json();
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const type = (sp.get('type') || 'IUP').toUpperCase() === 'HGU' ? 'HGU' : 'IUP';
  const id = (sp.get('id') || '').trim();
  const nameParam = (sp.get('name') || '').trim();
  const alamatParam = (sp.get('alamat') || '').trim();
  const kabupatenParam = (sp.get('kabupaten') || '').trim();
  const provinsiParam = (sp.get('provinsi') || '').trim();
  const komoditasParam = (sp.get('komoditas') || '').trim();
  const coordParam = (sp.get('koordinat') || '').trim();
  const refresh = sp.get('refresh') === '1';

  const summary = await loadOverlapSummary();
  const overlap =
    summary?.items.find((item) => item.type === type && item.id === id) || null;

  const rawName = overlap?.name || nameParam || `${type} #${id}`;
  const badanUsaha =
    overlap?.badanUsaha && overlap.badanUsaha !== '-' && !rawName.toUpperCase().startsWith(overlap.badanUsaha.toUpperCase())
      ? `${overlap.badanUsaha} `
      : '';
  const companyName = type === 'IUP' ? `${badanUsaha}${rawName}`.trim() : rawName;

  const kabupaten =
    overlap?.kabupaten && overlap.kabupaten !== '-' ? overlap.kabupaten : kabupatenParam || '-';
  const provinsi =
    overlap?.provinsi && overlap.provinsi !== '-' ? overlap.provinsi : provinsiParam || 'Kalimantan Timur';
  const komoditas =
    overlap?.komoditas && overlap.komoditas !== '-' ? overlap.komoditas : komoditasParam || '-';
  const forestSkema = overlap?.forestSkema || '-';

  const cacheKey = `${type}:${id}:${companyName}:${kabupaten}`;
  const cached = aiCache.get(cacheKey);
  if (!refresh && cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.data, { status: 200 });
  }

  // Parse coordinates for Opnavi reverse geocoding
  let lat: number | undefined = overlap?.center?.[0];
  let lng: number | undefined = overlap?.center?.[1];
  if ((lat == null || lng == null) && coordParam.includes(',')) {
    const [la, ln] = coordParam.split(',').map((v) => parseFloat(v.trim()));
    if (Number.isFinite(la) && Number.isFinite(ln)) {
      lat = la;
      lng = ln;
    }
  }

  // 1. Parallel live fact retrieval: Opnavi reverse geocode + live Indonesian news RSS
  const primaryNewsQuery =
    type === 'IUP' && rawName && rawName !== '-'
      ? `"${rawName}" ${kabupaten !== '-' ? kabupaten : provinsi}`
      : `${kabupaten !== '-' ? kabupaten : provinsi} "kawasan hutan" ${type === 'HGU' ? 'sawit HGU' : 'tambang IUP'}`;

  const regionalNewsQuery = `${kabupaten !== '-' ? kabupaten : provinsi} ${
    type === 'IUP' ? 'tambang IUP' : 'perkebunan HGU sawit'
  } kawasan hutan`;

  const [opnaviAddr, companyNews, regionalNews] = await Promise.all([
    resolveOpnaviAddress(lat, lng),
    fetchLiveNewsRss(primaryNewsQuery, 3),
    fetchLiveNewsRss(regionalNewsQuery, 4),
  ]);

  const mergedNewsMap = new Map<string, NewsArticle>();
  for (const n of [...companyNews, ...regionalNews]) {
    if (!mergedNewsMap.has(n.title)) {
      mergedNewsMap.set(n.title, n);
    }
    if (mergedNewsMap.size >= 4) break;
  }
  const liveNews = Array.from(mergedNewsMap.values());

  const fallbackAddrParts = [
    alamatParam && alamatParam !== '-' ? alamatParam : '',
    overlap?.alamat && overlap.alamat !== '-' && overlap.alamat !== alamatParam ? overlap.alamat : '',
    kabupaten !== '-' ? `Kab. ${kabupaten}` : '',
    provinsi !== '-' ? `Prov. ${provinsi}` : '',
  ].filter(Boolean);

  const resolvedAddress = opnaviAddr || fallbackAddrParts.join(', ') || '-';

  const defaultLegalNote = overlap
    ? `Teridentifikasi irisan/tindihan dengan kawasan hutan (${forestSkema}) seluas ± ${overlap.luasIrisanHa.toLocaleString(
        'id-ID'
      )} Ha (${overlap.persentaseIrisan}% dari total ${overlap.luasTotalHa.toLocaleString(
        'id-ID'
      )} Ha). Perlu verifikasi izin PPKH/IPPKH (UU Kehutanan & UU Cipta Kerja).`
    : 'Tidak terdeteksi irisan langsung dengan poligon arsir kawasan hutan pada indeks saat ini.';

  // 2. Enrich & verify facts with Gemini AI (with google_search grounding) if valid key is configured
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    const newsContext =
      liveNews.length > 0
        ? liveNews
            .map((n, i) => `${i + 1}. "${n.title}" (${n.source || 'Media'}, ${n.publishedAt || '-'})`)
            .join('\n')
        : 'Belum ada hasil RSS langsung.';

    const prompt = `Kamu adalah analis intelijen geospasial dan hukum kehutanan/pertambangan/perkebunan Indonesia.
Tugasmu adalah merangkum FAKTA VALID dari internet (Gunakan Google Search grounding dan berita terverifikasi berikut; JANGAN mengarang berita atau nama perusahaan yang tidak faktual).

Data Konsesi:
- Jenis: ${type}
- Nama Perusahaan / Entitas: ${companyName}
- Alamat Lokasi: ${resolvedAddress}
- Komoditas / Kategori: ${komoditas}
- Kabupaten/Kota: ${kabupaten}, Provinsi: ${provinsi}
- Status Irisan Kawasan Hutan: ${
      overlap
        ? `Beririsan dengan ${forestSkema}, luas irisan ± ${overlap.luasIrisanHa} Ha (${overlap.persentaseIrisan}% dari total ${overlap.luasTotalHa} Ha)`
        : 'Tidak terdeteksi irisan langsung pada indeks arsir'
    }

Berita Terverifikasi dari Internet (RSS):
${newsContext}

Berikan jawaban DALAM FORMAT JSON VALID (tanpa markdown fence) dengan struktur:
{
  "aiSummary": "Ringkasan faktual 2-3 kalimat mengenai perusahaan/konsesi, lokasi, indikasi irisan kawasan hutan, dan konteks berita terkini yang ditemukan.",
  "legalNote": "Catatan singkat 1-2 kalimat mengenai kepatuhan izin kawasan hutan (PPKH/IPPKH/UU Kehutanan/UU Minerba/Perkebunan).",
  "news": [
    {
      "title": "Judul berita faktual",
      "snippet": "Ringkasan faktual 1-2 kalimat",
      "source": "Nama media"
    }
  ]
}`;

    try {
      const geminiData = await queryGeminiWithSearch(prompt, apiKey);
      const candidate = geminiData?.candidates?.[0];
      const rawText: string =
        candidate?.content?.parts?.map((p: any) => p?.text || '').join('\n') || '';

      const groundingChunks: any[] =
        candidate?.groundingMetadata?.groundingChunks || [];
      const sources: Array<{ title: string; url: string }> = [];
      for (const chunk of groundingChunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (uri && !sources.some((s) => s.url === uri)) {
          sources.push({ title: title || uri, url: uri });
        }
      }

      let parsed: any = null;
      try {
        const cleaned = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
      } catch {
        parsed = null;
      }

      const geminiNews: NewsArticle[] = Array.isArray(parsed?.news)
        ? parsed.news.slice(0, 4).map((n: any, idx: number) => ({
            title: String(n?.title || liveNews[idx]?.title || `Berita #${idx + 1}`),
            snippet: String(n?.snippet || liveNews[idx]?.snippet || ''),
            source: n?.source ? String(n.source) : liveNews[idx]?.source,
            publishedAt: liveNews[idx]?.publishedAt,
            url: sources[idx]?.url || liveNews[idx]?.url,
          }))
        : liveNews;

      const result: AiNewsResult = {
        companyName,
        resolvedAddress,
        overlap,
        aiSummary:
          typeof parsed?.aiSummary === 'string' && parsed.aiSummary.trim()
            ? parsed.aiSummary.trim()
            : rawText.trim() ||
              `${companyName} berlokasi di ${resolvedAddress}. Ditemukan ${liveNews.length} berita terverifikasi terkait entitas/kawasan ini.`,
        legalNote:
          typeof parsed?.legalNote === 'string' && parsed.legalNote.trim()
            ? parsed.legalNote.trim()
            : defaultLegalNote,
        aiMode: 'gemini-grounded',
        news: geminiNews.length > 0 ? geminiNews : liveNews,
        sources:
          sources.length > 0
            ? sources.slice(0, 5)
            : liveNews
                .filter((n) => n.url)
                .map((n) => ({ title: n.source || n.title, url: n.url! })),
        generatedAt: new Date().toISOString(),
      };

      aiCache.set(cacheKey, { data: result, expiresAt: Date.now() + 60 * 60 * 1000 });
      return NextResponse.json(result, { status: 200 });
    } catch {
      // Fall through cleanly to verified live news + factual overlap synthesis
    }
  }

  // 3. Verified Live Internet News & Factual Overlap Synthesis (when Gemini key is inactive/unavailable)
  const verifiedSummary = overlap
    ? `${companyName} berada di ${resolvedAddress} dengan indikasi irisan kawasan hutan (${forestSkema}) seluas ± ${overlap.luasIrisanHa.toLocaleString(
        'id-ID'
      )} Ha (${overlap.persentaseIrisan}% dari total ${overlap.luasTotalHa.toLocaleString(
        'id-ID'
      )} Ha). Ditemukan ${liveNews.length} berita terkini terverifikasi dari internet terkait perusahaan/kawasan tersebut.`
    : `${companyName} berada di ${resolvedAddress}. Ditemukan ${liveNews.length} berita terkini terverifikasi dari internet terkait entitas/kawasan tersebut.`;

  const fallbackResult: AiNewsResult = {
    companyName,
    resolvedAddress,
    overlap,
    aiSummary: verifiedSummary,
    legalNote: defaultLegalNote,
    aiMode: 'live-news-verified',
    news: liveNews,
    sources: liveNews
      .filter((n) => n.url)
      .map((n) => ({ title: n.source || n.title, url: n.url! })),
    generatedAt: new Date().toISOString(),
  };

  aiCache.set(cacheKey, { data: fallbackResult, expiresAt: Date.now() + 30 * 60 * 1000 });
  return NextResponse.json(fallbackResult, { status: 200 });
}
