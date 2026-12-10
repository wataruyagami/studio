import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

interface OverlapItem {
  type: 'IUP' | 'HGU';
  id: string;
  name: string;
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

interface AiNewsResult {
  overlap: OverlapItem | null;
  aiSummary: string;
  legalNote: string;
  news: Array<{
    title: string;
    snippet: string;
    source?: string;
    url?: string;
  }>;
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

async function queryGeminiWithSearch(prompt: string, apiKey: string) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const payloadWithSearch = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    tools: [{ google_search: {} }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 1024,
    },
  };

  let res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payloadWithSearch),
  });

  if (!res.ok) {
    // Fallback without google_search tool if search grounding is unavailable on key
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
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
  const kabupatenParam = (sp.get('kabupaten') || '').trim();
  const provinsiParam = (sp.get('provinsi') || '').trim();
  const komoditasParam = (sp.get('komoditas') || '').trim();
  const refresh = sp.get('refresh') === '1';

  const summary = await loadOverlapSummary();
  const overlap =
    summary?.items.find((item) => item.type === type && item.id === id) || null;

  const entityName = overlap?.name || nameParam || `${type} #${id}`;
  const kabupaten = overlap?.kabupaten && overlap.kabupaten !== '-' ? overlap.kabupaten : kabupatenParam || '-';
  const provinsi = overlap?.provinsi && overlap.provinsi !== '-' ? overlap.provinsi : provinsiParam || 'Kalimantan Timur';
  const komoditas = overlap?.komoditas && overlap.komoditas !== '-' ? overlap.komoditas : komoditasParam || '-';
  const forestSkema = overlap?.forestSkema || '-';

  const cacheKey = `${type}:${id}:${entityName}:${kabupaten}`;
  const cached = aiCache.get(cacheKey);
  if (!refresh && cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.data, { status: 200 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const fallback: AiNewsResult = {
      overlap,
      aiSummary: `Analisis otomatis untuk ${entityName} (${kabupaten}, ${provinsi}) belum aktif karena GEMINI_API_KEY belum dikonfigurasi.`,
      legalNote: overlap
        ? `Terdeteksi indikasi irisan dengan kawasan hutan (${forestSkema}) seluas ± ${overlap.luasIrisanHa.toLocaleString('id-ID')} Ha (${overlap.persentaseIrisan}%).`
        : 'Tidak terdeteksi irisan langsung dengan poligon kawasan hutan HGU arsir.',
      news: [],
      sources: [],
      generatedAt: new Date().toISOString(),
    };
    return NextResponse.json(fallback, { status: 200 });
  }

  const prompt = `Kamu adalah analis intelijen geospasial dan hukum kehutanan/pertambangan/perkebunan Indonesia.
Cari berita terbaru (recent news) dan informasi publik terkait entitas dan wilayah berikut:
- Jenis Konsesi: ${type}
- Nama Perusahaan / Skema: ${entityName}
- Komoditas / Kategori: ${komoditas}
- Kabupaten/Kota: ${kabupaten}
- Provinsi: ${provinsi}
- Status Irisan Kawasan Hutan: ${
    overlap
      ? `Beririsan dengan kawasan hutan (${forestSkema}), estimasi luas irisan ${overlap.luasIrisanHa} Ha (${overlap.persentaseIrisan}% dari total ${overlap.luasTotalHa} Ha)`
      : 'Tidak ada data irisan kawasan hutan langsung pada indeks arsir'
  }

Berikan jawaban DALAM FORMAT JSON VALID (tanpa markdown code fence) dengan struktur persis seperti ini:
{
  "aiSummary": "Ringkasan 2-3 kalimat mengenai profil perusahaan/konsesi serta kondisi kawasan dan isu kehutanan/lingkungan di wilayah tersebut.",
  "legalNote": "Catatan singkat 1-2 kalimat aspek kepatuhan izin (PPKH/IPPKH/UU Kehutanan/UU Minerba/Perkebunan).",
  "news": [
    {
      "title": "Judul berita atau laporan terkini terkait perusahaan atau kawasan tersebut",
      "snippet": "Ringkasan 1-2 kalimat isi berita",
      "source": "Nama media / sumber"
    }
  ]
}
Pastikan field "news" berisi 2-4 butir berita/informasi paling relevan yang ditemukan.`;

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
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      }
    } catch {
      parsed = null;
    }

    const result: AiNewsResult = {
      overlap,
      aiSummary:
        typeof parsed?.aiSummary === 'string' && parsed.aiSummary.trim()
          ? parsed.aiSummary.trim()
          : rawText.trim() || `Ringkasan AI untuk ${entityName} di ${kabupaten}, ${provinsi}.`,
      legalNote:
        typeof parsed?.legalNote === 'string' && parsed.legalNote.trim()
          ? parsed.legalNote.trim()
          : overlap
          ? `Perlu verifikasi PPKH/perizinan kawasan hutan (${forestSkema}) untuk irisan seluas ± ${overlap.luasIrisanHa.toLocaleString('id-ID')} Ha.`
          : 'Pantau kesesuaian batas konsesi dengan peta kehutanan resmi.',
      news: Array.isArray(parsed?.news)
        ? parsed.news.slice(0, 4).map((n: any, idx: number) => ({
            title: String(n?.title || `Informasi Terkait #${idx + 1}`),
            snippet: String(n?.snippet || ''),
            source: n?.source ? String(n.source) : undefined,
            url: sources[idx]?.url,
          }))
        : [],
      sources: sources.slice(0, 5),
      generatedAt: new Date().toISOString(),
    };

    aiCache.set(cacheKey, { data: result, expiresAt: Date.now() + 60 * 60 * 1000 });
    return NextResponse.json(result, { status: 200 });
  } catch (err: any) {
    const fallback: AiNewsResult = {
      overlap,
      aiSummary: `Gagal menghubungi Gemini AI (${err?.message || 'Error'}).`,
      legalNote: overlap
        ? `Irisan kawasan hutan (${forestSkema}) seluas ± ${overlap.luasIrisanHa.toLocaleString('id-ID')} Ha (${overlap.persentaseIrisan}%).`
        : 'Data irisan kawasan hutan tidak ditemukan.',
      news: [],
      sources: [],
      generatedAt: new Date().toISOString(),
    };
    return NextResponse.json(fallback, { status: 200 });
  }
}
