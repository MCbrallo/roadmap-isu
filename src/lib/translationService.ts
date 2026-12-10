'use server';

// ── Server-side translation cache ────────────────────────────────────────────
const cache = new Map<string, string>();

function cacheKey(text: string, lang: string): string {
  return `${lang}:${text.slice(0, 200)}`;
}

// ── DeepL API Free (500K chars/month) ────────────────────────────────────────
const DEEPL_KEY = process.env.DEEPL_API_KEY || '';
// Free keys use free-api endpoint; Pro keys use api.deepl.com
const DEEPL_BASE = DEEPL_KEY.endsWith(':fx')
  ? 'https://api-free.deepl.com/v2'
  : 'https://api.deepl.com/v2';

export async function translateText(
  text: string,
  targetLang: string
): Promise<string> {
  if (!text || targetLang === 'en') return text;
  if (text.length < 2) return text;

  const key = cacheKey(text, targetLang);
  const cached = cache.get(key);
  if (cached) return cached;

  if (!DEEPL_KEY) {
    console.warn('[Translation] No DEEPL_API_KEY set — returning original text.');
    return text;
  }

  // DeepL uses uppercase language codes; PT needs PT-BR or PT-PT
  const langMap: Record<string, string> = { es: 'ES', fr: 'FR', pt: 'PT-BR' };
  const target = langMap[targetLang] || targetLang.toUpperCase();

  try {
    const res = await fetch(`${DEEPL_BASE}/translate`, {
      method: 'POST',
      headers: {
        'Authorization': `DeepL-Auth-Key ${DEEPL_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: [text.slice(0, 5000)],
        source_lang: 'EN',
        target_lang: target,
      }),
      next: { revalidate: 86400 },
    });

    if (!res.ok) {
      console.error(`[Translation] DeepL error ${res.status}: ${res.statusText}`);
      return text;
    }

    const data = await res.json();
    const translated: string = data?.translations?.[0]?.text;
    if (!translated || translated === text) return text;

    cache.set(key, translated);
    return translated;
  } catch (e) {
    console.error('[Translation] Fetch failed:', e);
    return text;
  }
}

// ── Batch translation (single API call) ──────────────────────────────────────
export async function translateBatch(
  texts: string[],
  targetLang: string
): Promise<string[]> {
  if (targetLang === 'en') return texts;
  if (!DEEPL_KEY) return texts;

  const langMap: Record<string, string> = { es: 'ES', fr: 'FR', pt: 'PT-BR' };
  const target = langMap[targetLang] || targetLang.toUpperCase();

  // Separate cached vs uncached
  const results: string[] = new Array(texts.length);
  const uncachedIndices: number[] = [];
  const uncachedTexts: string[] = [];

  texts.forEach((text, i) => {
    if (!text || text.length < 2) {
      results[i] = text;
      return;
    }
    const cached = cache.get(cacheKey(text, targetLang));
    if (cached) {
      results[i] = cached;
    } else {
      uncachedIndices.push(i);
      uncachedTexts.push(text);
    }
  });

  if (uncachedTexts.length === 0) return results;

  try {
    const res = await fetch(`${DEEPL_BASE}/translate`, {
      method: 'POST',
      headers: {
        'Authorization': `DeepL-Auth-Key ${DEEPL_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: uncachedTexts.map(t => t.slice(0, 5000)),
        source_lang: 'EN',
        target_lang: target,
      }),
      next: { revalidate: 86400 },
    });

    if (!res.ok) return texts;

    const data = await res.json();
    data.translations.forEach((item: any, idx: number) => {
      const translated = item?.text;
      const originalIdx = uncachedIndices[idx];
      if (translated && translated !== texts[originalIdx]) {
        results[originalIdx] = translated;
        cache.set(cacheKey(texts[originalIdx], targetLang), translated);
      } else {
        results[originalIdx] = texts[originalIdx];
      }
    });

    return results;
  } catch {
    return texts;
  }
}
