// Ingest NAMED local news outlets per country from the Reuters Institute Digital News Report 2025
// (CC BY 4.0). The country pages embed Datawrapper charts for brand trust and brand weekly-use;
// we read those datasets to produce real, cited candidate messengers — never invented names.
//
// Output: src/lib/database/media_outlets.json
//   { [iso3]: { trusted: [{name, trust, net}], most_used: [{name, weekly}], year } }
//
// Run: node scripts/ingest_reuters_outlets.mjs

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
const num = (s) => { const m = String(s).match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : null; };

async function getText(url) {
    const r = await fetch(url, UA);
    if (!r.ok) throw new Error(`${url} -> ${r.status}`);
    return r.text();
}

function parseTrust(csv) {
    const lines = csv.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 4) return null;
    const h = splitCsv(lines[0]).map(s => s.toLowerCase().trim());
    const brandIdx = h.findIndex(x => x === 'brand' || x === '');
    const dontIdx = h.findIndex(x => /don.?t trust/.test(x));
    const trustIdx = h.findIndex((x, i) => i !== dontIdx && /^trust/.test(x));
    if (brandIdx < 0 || trustIdx < 0 || dontIdx < 0) return null;
    const rows = [];
    for (const line of lines.slice(1)) {
        const c = splitCsv(line);
        const name = c[brandIdx];
        const t = num(c[trustIdx]); const dt = num(c[dontIdx]);
        if (!name || t == null || dt == null) continue;
        rows.push({ name, trust: t, net: t - dt });
    }
    return rows.length >= 4 ? rows : null;
}

function parseUsage(csv) {
    const lines = csv.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 4) return null;
    const h = splitCsv(lines[0]).map(s => s.toLowerCase().trim());
    const brandIdx = h.findIndex(x => x === 'brand' || x === '');
    const weeklyIdx = h.findIndex(x => /weekly use/.test(x));
    if (brandIdx < 0 || weeklyIdx < 0) return null;
    const rows = [];
    for (const line of lines.slice(1)) {
        const c = splitCsv(line);
        const name = c[brandIdx]; const w = num(c[weeklyIdx]);
        if (!name || w == null) continue;
        rows.push({ name, weekly: w });
    }
    return rows.length >= 4 ? rows : null;
}

const out = {};
const slugs = Object.keys(SLUG_ISO3);
let ok = 0;
for (const slug of slugs) {
    const iso3 = SLUG_ISO3[slug];
    try {
        const html = await getText(`${BASE}/${slug}`);
        const charts = [...new Set([...html.matchAll(/datawrapper\.dwcdn\.net\/([A-Za-z0-9]+)\/(\d+)\//g)].map(m => `${m[1]}/${m[2]}`))];
        let trusted = null;
        const usageRows = [];
        for (const c of charts) {
            let csv;
            try { csv = await getText(`https://datawrapper.dwcdn.net/${c}/dataset.csv`); } catch { continue; }
            if (!trusted) { const t = parseTrust(csv); if (t) { trusted = t; continue; } }
            const u = parseUsage(csv); if (u) usageRows.push(...u);
        }
        // Merge usage across charts (TV + online), keep highest weekly per outlet.
        const byName = new Map();
        for (const r of usageRows) { const k = r.name.toLowerCase(); if (!byName.has(k) || byName.get(k).weekly < r.weekly) byName.set(k, r); }
        const most_used = [...byName.values()].sort((a, b) => b.weekly - a.weekly).slice(0, 8);
        const trustedTop = trusted ? trusted.slice().sort((a, b) => b.net - a.net).slice(0, 8) : [];
        if (most_used.length || trustedTop.length) {
            out[iso3] = { ...(trustedTop.length ? { trusted: trustedTop } : {}), ...(most_used.length ? { most_used } : {}), year: YEAR };
            ok++;
            console.log(`${iso3} ${slug}: ${trustedTop.length} trusted, ${most_used.length} used`);
        } else {
            console.log(`${iso3} ${slug}: none`);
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
    note: 'Named news outlets per market. `trusted`: net trust = trust% − distrust%. `most_used`: weekly reach %. Real cited candidates for trusted messengers; 48 markets, honest gap elsewhere.',
};
const result = { _meta: meta, ...Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b))) };
const outPath = join(ROOT, 'src/lib/database/media_outlets.json');
writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n');
console.log(`\nWrote ${outPath}`);
console.log(`Coverage: ${ok}/${slugs.length} markets with named outlets.`);
