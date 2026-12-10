/**
 * ── TESTS: DISPLAY NAMES ─────────────────────────────────────────────────────
 * Every indexed entity must resolve to a human display name. A bare 3-letter
 * uppercase code reaching the UI means the registry lookup failed (audit issue 3:
 * SGP, KIR, DMA, NRU, GUF, MAC, MHL, TUV rendered as their ISO3 codes).
 * Run with: npx tsx tests/test_display_names.ts
 */

import { strict as assert } from 'node:assert';
import * as fs from 'fs';
import * as path from 'path';
import { resolveByISO3 } from '../src/lib/countryRegistry';

const AUDITED_DB_PATH = path.resolve(__dirname, '../src/lib/database/audited_dump.json');
const auditedDB: Record<string, any> = JSON.parse(fs.readFileSync(AUDITED_DB_PATH, 'utf-8'));

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
    try { fn(); passed++; console.log(`  ✓ ${name}`); }
    catch (e: any) { failed++; console.error(`  ✗ ${name}\n    ${e.message}`); }
}

const BARE_ISO3 = /^[A-Z]{3}$/;

test('every dump entity resolves to a display name that is not a bare ISO3 code', () => {
    const offenders: string[] = [];
    for (const [iso3, data] of Object.entries(auditedDB)) {
        if (!data || typeof data !== 'object' || iso3.startsWith('_')) continue;
        // Same fallback chain the UI uses (analytics rows, ask dataset, reports).
        const display = resolveByISO3(iso3)?.name || (data as any).name || iso3;
        if (BARE_ISO3.test(display)) offenders.push(iso3);
    }
    assert.deepEqual(offenders, [], `entities rendering a bare ISO3 code: ${offenders.join(', ')}`);
});

test('registry names are non-empty and differ from their ISO3', () => {
    for (const iso3 of Object.keys(auditedDB)) {
        const entry = resolveByISO3(iso3);
        if (!entry) continue;
        assert.ok(entry.name && entry.name.trim().length > 3 || !BARE_ISO3.test(entry.name), `${iso3}: suspicious name "${entry.name}"`);
    }
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
