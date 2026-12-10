// Ingest Reuters Institute Digital News Report 2025 — % using each social/messaging platform
// FOR NEWS, per country. Licence: CC BY 4.0 (approved 2026-06-15, see docs/DATA-GAPS.md).
//
// The DNR country pages embed Datawrapper charts; the underlying data is served at a stable
// URL (datawrapper.dwcdn.net/<id>/<version>/dataset.csv). We detect the platform chart by its
// CONTENT (a "For news" column whose Brand column lists social platforms), so we never guess.
// Real measured data; honest gap for the ~160 markets the DNR does not cover.
//
// Run: node scripts/ingest_reuters_media.mjs

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const YEAR = 2025;
const BASE = `https://reutersinstitute.politics.ox.ac.uk/digital-news-report/${YEAR}`;
const UA = { headers: { 'User-Agent': 'Mozilla/5.0 (ROADMAP research; CC-BY attribution)' } };

const SLUG_ISO3 = {
    argentina: 'ARG', australia: 'AUS', austria: 'AUT', belgium: 'BEL', brazil: 'BRA',
    bulgaria: 'BGR', canada: 'CAN', chile: 'CHL', colombia: 'COL', croatia: 'HRV',
    'czech-republic': 'CZE', denmark: 'DNK', finland: 'FIN', france: 'FRA', germany: 'DEU',
    greece: 'GRC', 'hong-kong': 'HKG', hungary: 'HUN', india: 'IND', indonesia: 'IDN',
    ireland: 'IRL', italy: 'ITA', japan: 'JPN', kenya: 'KEN', malaysia: 'MYS', mexico: 'MEX',
    morocco: 'MAR', netherlands: 'NLD', nigeria: 'NGA', norway: 'NOR', peru: 'PER',
    philippines: 'PHL', poland: 'POL', portugal: 'PRT', romania: 'ROU', serbia: 'SRB',
    singapore: 'SGP', slovakia: 'SVK', 'south-africa': 'ZAF', 'south-korea': 'KOR',
    spain: 'ESP', sweden: 'SWE', switzerland: 'CHE', taiwan: 'TWN', thailand: 'THA',
    turkey: 'TUR', 'united-kingdom': 'GBR', 'united-states': 'USA',
};

const PLATFORM_KEY = {
    whatsapp: 'whatsapp', facebook: 'facebook', 'facebook messenger': 'messenger',
    messenger: 'messenger', youtube: 'youtube', instagram: 'instagram', tiktok: 'tiktok',
    x: 'x', 'x (formerly twitter)': 'x', twitter: 'twitter', telegram: 'telegram',
    snapchat: 'snapchat', linkedin: 'linkedin', threads: 'threads', wechat: 'wechat',
    line: 'line', viber: 'viber', reddit: 'reddit', bluesky: 'bluesky', pinterest: 'pinterest',
    'truth social': 'truth_social', kakaotalk: 'kakaotalk', mastodon: 'mastodon',
};
const SOCIAL = new Set(Object.values(PLATFORM_KEY));

// Minimal CSV line splitter (handles simple quoted fields).
function splitCsv(line) {
    const out = []; let cur = ''; let q = false;
    for (const ch of line) {
        if (ch === '"') q = !q;
        else if (ch === ',' && !q) { out.push(cur); cur = ''; }
        else cur += ch;
    }
    out.push(cur);
    return out.map(s => s.trim());
}
const pctNum = (s) => { const m = String(s).match(/(\d+(?:\.\d+)?)/); return m ? Number(m[1]) : null; };

async function getText(url) {
    const r = await fetch(url, UA);
    if (!r.ok) throw new Error(`${url} -> ${r.status}`);
    return r.text();
}

// Parse a Datawrapper dataset that is the "social media for news" table.
// Returns { for_news: {key:pct}, for_all?: {key:pct} } or null if not that chart.
function parsePlatformCsv(csv) {
    const lines = csv.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 3) return null;
    const header = splitCsv(lines[0]).map(h => h.toLowerCase());
    const brandIdx = header.findIndex(h => h === 'brand' || h === '');
    const newsIdx = header.findIndex(h => /for news/.test(h));
    if (brandIdx < 0 || newsIdx < 0) return null;
    const allIdx = header.findIndex(h => /for all/.test(h));
    const forNews = {}, forAll = {};
    let hits = 0;
    for (const line of lines.slice(1)) {
        const cols = splitCsv(line);
        const brand = (cols[brandIdx] || '').toLowerCase().trim();
        const key = PLATFORM_KEY[brand];
        if (!key || !SOCIAL.has(key)) continue;
        const n = pctNum(cols[newsIdx]);
        if (n == null) continue;
        forNews[key] = n;
        if (allIdx >= 0) { const a = pctNum(cols[allIdx]); if (a != null) forAll[key] = a; }
        hits++;
    }
    return hits >= 3 ? { for_news: forNews, for_all: Object.keys(forAll).length ? forAll : undefined } : null;
}

const out = {};
const slugs = Object.keys(SLUG_ISO3);
let ok = 0;
for (const slug of slugs) {
    const iso3 = SLUG_ISO3[slug];
    try {
        const html = await getText(`${BASE}/${slug}`);
        // Collect unique chart id/version pairs.
        const charts = [...html.matchAll(/datawrapper\.dwcdn\.net\/([A-Za-z0-9]+)\/(\d+)\//g)]
            .map(m => `${m[1]}/${m[2]}`);
        const seen = new Set();
        let found = null;
        for (const c of charts) {
            if (seen.has(c)) continue; seen.add(c);
            try {
                const csv = await getText(`https://datawrapper.dwcdn.net/${c}/dataset.csv`);
                const parsed = parsePlatformCsv(csv);
                if (parsed) { found = parsed; break; }
            } catch { /* skip chart */ }
        }
        if (found) {
            out[iso3] = { platforms_for_news: found.for_news, ...(found.for_all ? { platforms_for_all: found.for_all } : {}), year: YEAR };
            ok++;
            console.log(`${iso3} ${slug}: ${Object.keys(found.for_news).length} platforms`);
        } else {
            console.log(`${iso3} ${slug}: no platform chart found`);
        }
    } catch (e) {
        console.log(`${iso3} ${slug}: ERROR ${e.message}`);
    }
}

const meta = {
    source: 'Reuters Institute Digital News Report 2025',
    publisher: 'Reuters Institute for the Study of Journalism, University of Oxford',
    license: 'CC BY 4.0',
    url: 'https://www.digitalnewsreport.org/',
    citation: 'Reuters Institute Digital News Report 2025 (CC BY 4.0)',
    note: 'Percentage of respondents who use each platform FOR NEWS (and, where available, for any purpose). 48 markets surveyed by YouGov; honest gap elsewhere.',
    fields: { platforms_for_news: '% using the platform for news', platforms_for_all: '% using the platform for any purpose' },
};
const result = { _meta: meta, ...Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b))) };
const outPath = join(ROOT, 'src/lib/database/media_consumption.json');
writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n');
console.log(`\nWrote ${outPath}`);
console.log(`Coverage: ${ok}/${slugs.length} DNR markets with platform-for-news data.`);
