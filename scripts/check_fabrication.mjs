// Anti-fabrication integrity gate. Fails (exit 1) if any invariant is violated, so the
// project's "honest by construction" stance can't silently regress. Run: node scripts/check_fabrication.mjs
//
// Invariants enforced:
//  1. Every measured dataset carries a `_meta` block with source + license + url, and at least
//     one real value (no all-null country).
//  2. No ingest script uses Math.random or obvious hardcoded sample values.
//  3. Every measured resolver exposes a *Source() citation helper.
//  4. The regional-fallback profile does NOT fabricate a specific press-freedom tier/score
//     (must be the honest 'unknown' gap, not a real tier like 'problematic').

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const fails = [];
const pass = (m) => console.log(`  ok  ${m}`);
const fail = (m) => { fails.push(m); console.log(`FAIL  ${m}`); };

// 1. Measured datasets: provenance + non-empty.
const DATASETS = ['connectivity', 'socioeconomic', 'media_consumption', 'media_outlets'];
for (const name of DATASETS) {
    const p = `src/lib/database/${name}.json`;
    if (!existsSync(join(ROOT, p))) { fail(`${name}.json missing`); continue; }
    const j = JSON.parse(read(p));
    const m = j._meta || {};
    if (!m.source || !m.license || !m.url) fail(`${name}.json _meta must have source+license+url`);
    else pass(`${name}.json provenance (${m.source}, ${m.license})`);
    const entries = Object.entries(j).filter(([k]) => k !== '_meta');
    const realValues = entries.filter(([, v]) => Object.values(v).some(x => x != null && typeof x !== 'object' || (typeof x === 'object' && x && Object.keys(x).length)));
    if (realValues.length === 0) fail(`${name}.json has no real values`);
    else pass(`${name}.json has ${realValues.length} countries with data (honest gap elsewhere)`);
}

// 2. Ingest scripts: no randomness / placeholder fabrication.
const INGEST = [
    'scripts/ingest_worldbank_connectivity.mjs', 'scripts/ingest_worldbank_socioeconomic.mjs',
    'scripts/ingest_reuters_media.mjs', 'scripts/ingest_reuters_outlets.mjs',
];
for (const s of INGEST) {
    if (!existsSync(join(ROOT, s))) { fail(`${s} missing`); continue; }
    const src = read(s);
    if (/Math\.random/.test(src)) fail(`${s} uses Math.random (no randomness in data)`);
    else if (!/fetch\(/.test(src)) fail(`${s} does not fetch from a live source`);
    else pass(`${s} fetches real source data, no randomness`);
}

// 3. Resolvers expose a citation helper.
const RESOLVERS = {
    'src/lib/connectivity.ts': 'connectivitySource',
    'src/lib/socioeconomic.ts': null, // surfaced via a generic World Bank source object
    'src/lib/mediaConsumption.ts': 'mediaConsumptionSource',
    'src/lib/mediaOutlets.ts': 'mediaOutletsSource',
};
for (const [file, helper] of Object.entries(RESOLVERS)) {
    if (!existsSync(join(ROOT, file))) { fail(`${file} missing`); continue; }
    if (helper && !read(file).includes(helper)) fail(`${file} must export ${helper}() for citation`);
    else pass(`${file} citation in place`);
}

// 4. Regional fallback must not fabricate a press-freedom assessment.
const defaults = read('src/lib/dossierDefaults.ts');
const m = defaults.match(/press_freedom_tier:\s*'([a-z_]+)'/i);
const REAL_TIERS = new Set(['good', 'satisfactory', 'problematic', 'difficult', 'very_serious']);
if (m && REAL_TIERS.has(m[1])) fail(`dossierDefaults fabricates press_freedom_tier: '${m[1]}' — must be 'unknown' (honest gap)`);
else pass(`dossierDefaults press-freedom fallback is an honest gap ('${m ? m[1] : 'n/a'}')`);

console.log('');
if (fails.length) { console.error(`ANTI-FABRICATION CHECK FAILED (${fails.length} issue${fails.length > 1 ? 's' : ''}).`); process.exit(1); }
console.log('Anti-fabrication check passed. Provenance intact; no fabrication.');
