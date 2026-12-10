/**
 * ── TESTS: COUNTRY SET DEFINITION ────────────────────────────────────────────
 * The canonical decomposition must hold: 208 indexed entities = 193 UN member
 * states + 15 non-sovereign entities (audit issue 4). If an entity is added or
 * removed, this fails until lib/countrySet.ts is updated deliberately.
 * Run with: npx tsx tests/test_country_set.ts
 */

import { strict as assert } from 'node:assert';
import * as fs from 'fs';
import * as path from 'path';
import { NON_SOVEREIGN, isSovereign } from '../src/lib/countrySet';

const AUDITED_DB_PATH = path.resolve(__dirname, '../src/lib/database/audited_dump.json');
const auditedDB: Record<string, any> = JSON.parse(fs.readFileSync(AUDITED_DB_PATH, 'utf-8'));

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
    try { fn(); passed++; console.log(`  ✓ ${name}`); }
    catch (e: any) { failed++; console.error(`  ✗ ${name}\n    ${e.message}`); }
}

const entityIsos = Object.keys(auditedDB).filter(k => !k.startsWith('_') && typeof auditedDB[k] === 'object');

test('dataset indexes exactly 208 entities', () => {
    assert.equal(entityIsos.length, 208);
});

test('every non-sovereign entity exists in the dataset', () => {
    const missing = Object.keys(NON_SOVEREIGN).filter(iso => !entityIsos.includes(iso));
    assert.deepEqual(missing, [], `NON_SOVEREIGN entries absent from the dump: ${missing.join(', ')}`);
});

test('sovereign set decomposes to 193 UN member states', () => {
    const sovereign = entityIsos.filter(isSovereign);
    assert.equal(sovereign.length, 193, `expected 193 sovereign states, got ${sovereign.length}`);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
