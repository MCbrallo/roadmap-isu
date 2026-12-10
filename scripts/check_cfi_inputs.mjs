// Gate: every CFI input must be either null (an honest gap) or a valid value.
// This is the class fix for "a gap or a data defect silently becomes 0" — the
// Trinidad and Tobago case, where prose stored in internet.users_pct coerced to
// 0% and dragged the CFI into T3. Mirrors the validation in src/lib/cfiCalculator.ts.
// Run via `npm run verify` (and CI). Exits 1 listing every violation.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const db = JSON.parse(readFileSync(join(root, 'src', 'lib', 'database', 'audited_dump.json'), 'utf8'));

const PRESS = new Set(['good', 'satisfactory', 'problematic', 'difficult', 'very_serious']);
const TRUST = new Set(['high', 'moderate', 'low', 'unknown']);

const violations = [];
const numericInRange = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;

for (const [iso, d] of Object.entries(db)) {
    if (!d || typeof d !== 'object' || iso.startsWith('_')) continue;

    const net = d.internet?.users_pct;
    if (net !== null && net !== undefined && !numericInRange(net)) {
        violations.push(`${iso} internet.users_pct: not null and not a number in [0,100]: ${JSON.stringify(net).slice(0, 100)}`);
    }

    const youth = typeof d.population === 'object' && d.population ? d.population.youth_share_pct : undefined;
    if (youth !== null && youth !== undefined && !numericInRange(youth)) {
        violations.push(`${iso} population.youth_share_pct: not null and not a number in [0,100]: ${JSON.stringify(youth).slice(0, 100)}`);
    }

    const press = d.communication_environment?.press_freedom_tier;
    if (press !== null && press !== undefined && press !== '' && !PRESS.has(press)) {
        violations.push(`${iso} press_freedom_tier: unrecognized band: ${JSON.stringify(press).slice(0, 100)}`);
    }

    const trust = d.trust?.science_trust;
    if (trust !== null && trust !== undefined && trust !== '' && !TRUST.has(trust)) {
        violations.push(`${iso} trust.science_trust: unrecognized level: ${JSON.stringify(trust).slice(0, 100)}`);
    }
}

if (violations.length) {
    console.error(`CFI input gate: ${violations.length} violation(s)`);
    for (const v of violations) console.error('  ' + v);
    process.exit(1);
}
console.log('CFI input gate: all inputs are null-or-valid across ' + Object.keys(db).length + ' entities');
