// Ingest World Bank connectivity indicators (CC BY 4.0 — commercial-safe, attribution only)
// into src/lib/database/connectivity.json. Real measured data; no fabrication. Honest gaps
// where the World Bank has no value for a country.
//
// Policy check (sourcing-policy-check): World Bank Open Data = CC BY 4.0. Attribution required,
// commercial use permitted, no ShareAlike. Approved 2026-06-15.
//
// Run: node scripts/ingest_worldbank_connectivity.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const INDICATORS = {
    mobile_subs_per_100:   'IT.CEL.SETS.P2',   // Mobile cellular subscriptions (per 100 people)
    fixed_bb_per_100:      'IT.NET.BBND.P2',   // Fixed broadband subscriptions (per 100 people)
    internet_users_pct:    'IT.NET.USER.ZS',   // Individuals using the Internet (% of population)
    electricity_access_pct:'EG.ELC.ACCS.ZS',   // Access to electricity (% of population)
};
const DATE_RANGE = '2017:2023';

// Only enrich countries the project already knows (ignore World Bank regional aggregates).
const dump = JSON.parse(readFileSync(join(ROOT, 'src/lib/database/audited_dump.json'), 'utf8'));
const KNOWN = new Set(Object.keys(dump).filter(k => !k.startsWith('_') && /^[A-Z]{3}$/.test(k)));

async function fetchIndicator(code) {
    const url = `https://api.worldbank.org/v2/country/all/indicator/${code}?format=json&date=${DATE_RANGE}&per_page=20000`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`WB ${code} -> HTTP ${res.status}`);
    const json = await res.json();
    const rows = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];
    // Keep latest non-null value per country.
    const latest = {}; // iso3 -> { value, year }
    for (const r of rows) {
        const iso3 = r.countryiso3code;
        if (!iso3 || !KNOWN.has(iso3) || r.value == null) continue;
        const year = Number(r.date);
        if (!latest[iso3] || year > latest[iso3].year) latest[iso3] = { value: r.value, year };
    }
    return { latest, lastUpdated: json[0]?.lastupdated || null };
}

const out = {};
const meta = {
    source: 'World Bank Open Data',
    license: 'CC BY 4.0',
    url: 'https://data.worldbank.org',
    citation: 'World Bank Open Data, https://data.worldbank.org',
    indicators: INDICATORS,
    date_range: DATE_RANGE,
    note: 'Most recent available year per country in range. Measured values; absent where the World Bank has no observation (honest gap).',
};

const updatedStamps = [];
for (const [field, code] of Object.entries(INDICATORS)) {
    process.stdout.write(`Fetching ${code} (${field})... `);
    const { latest, lastUpdated } = await fetchIndicator(code);
    if (lastUpdated) updatedStamps.push(lastUpdated);
    let n = 0;
    for (const [iso3, { value, year }] of Object.entries(latest)) {
        out[iso3] ??= {};
        out[iso3][field] = Math.round(value * 10) / 10;
        out[iso3][`${field}_year`] = year;
        n++;
    }
    console.log(`${n} countries`);
}
meta.source_last_updated = updatedStamps.sort().pop() || null;

const result = { _meta: meta, ...Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b))) };
const outPath = join(ROOT, 'src/lib/database/connectivity.json');
writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n');

const covered = Object.keys(out).length;
console.log(`\nWrote ${outPath}`);
console.log(`Coverage: ${covered}/${KNOWN.size} known countries have >=1 indicator.`);
const full = Object.values(out).filter(v => v.mobile_subs_per_100 != null && v.fixed_bb_per_100 != null && v.internet_users_pct != null).length;
console.log(`Full (all 3 indicators): ${full} countries.`);
