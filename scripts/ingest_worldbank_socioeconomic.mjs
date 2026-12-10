// Ingest World Bank socio-economic indicators (CC BY 4.0 — commercial-safe, attribution only)
// into src/lib/database/socioeconomic.json. Real measured data; no fabrication. Honest gaps
// where the World Bank has no value for a country.
//
// Adds audience-depth signals the strategy can use (science/STEM receptivity, message framing):
//   - Tertiary & secondary school enrolment (gross %)
//   - Gini index (income inequality)
//
// Run: node scripts/ingest_worldbank_socioeconomic.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const INDICATORS = {
    tertiary_enrolment_pct:  'SE.TER.ENRR',         // School enrolment, tertiary (% gross)
    secondary_enrolment_pct: 'SE.SEC.ENRR',         // School enrolment, secondary (% gross)
    gini_index:              'SI.POV.GINI',          // Gini index (income inequality)
    rd_pct_gdp:              'GB.XPD.RSDV.GD.ZS',     // R&D expenditure (% of GDP)
    researchers_per_million: 'SP.POP.SCIE.RD.P6',    // Researchers in R&D (per million people)
    female_labor_force_pct:  'SL.TLF.CACT.FE.ZS',    // Female labour force participation (% female 15+)
    secondary_gpi:           'SE.ENR.SECO.FM.ZS',    // Gender parity index, secondary enrolment (~1 = parity)
    women_in_parliament_pct: 'SG.GEN.PARL.ZS',       // Seats held by women in national parliament (%)
};
const DATE_RANGE = '2014:2023';

const dump = JSON.parse(readFileSync(join(ROOT, 'src/lib/database/audited_dump.json'), 'utf8'));
const KNOWN = new Set(Object.keys(dump).filter(k => !k.startsWith('_') && /^[A-Z]{3}$/.test(k)));

async function fetchIndicator(code) {
    const url = `https://api.worldbank.org/v2/country/all/indicator/${code}?format=json&date=${DATE_RANGE}&per_page=20000`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`WB ${code} -> HTTP ${res.status}`);
    const json = await res.json();
    const rows = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];
    const latest = {};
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
    note: 'Most recent available year per country in range. Measured values; absent where the World Bank has no observation (honest gap). Gross enrolment can exceed 100% (repeaters/over-age).',
};

const stamps = [];
for (const [field, code] of Object.entries(INDICATORS)) {
    process.stdout.write(`Fetching ${code} (${field})... `);
    const { latest, lastUpdated } = await fetchIndicator(code);
    if (lastUpdated) stamps.push(lastUpdated);
    let n = 0;
    for (const [iso3, { value, year }] of Object.entries(latest)) {
        out[iso3] ??= {};
        out[iso3][field] = Math.round(value * 10) / 10;
        out[iso3][`${field}_year`] = year;
        n++;
    }
    console.log(`${n} countries`);
}
meta.source_last_updated = stamps.sort().pop() || null;

const result = { _meta: meta, ...Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b))) };
const outPath = join(ROOT, 'src/lib/database/socioeconomic.json');
writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n');
console.log(`\nWrote ${outPath}`);
console.log(`Coverage: ${Object.keys(out).length}/${KNOWN.size} known countries have >=1 indicator.`);
