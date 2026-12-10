/**
 * ── TESTS: IMPORT PIPELINE ───────────────────────────────────────────────────
 * Tests import idempotency, deduplication, validation, and data integrity.
 * Run with: npx tsx tests/test_imports.ts
 */

import { strict as assert } from 'node:assert';
import * as fs from 'fs';
import * as path from 'path';
import {
    normalizeKey, stakeholderDedupKey, contactDedupKey,
    isValidCountry, JsonStore,
} from '../scripts/importEngine';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
    try { fn(); passed++; console.log(`  ✓ ${name}`); }
    catch (e: any) { failed++; console.error(`  ✗ ${name}: ${e.message}`); }
}

console.log('\n═══ Import Pipeline Tests ═══\n');

// ── NORMALIZATION ──
console.log('Key Normalization:');
test('normalizeKey lowercases', () => assert.equal(normalizeKey('NASA'), 'nasa'));
test('normalizeKey trims', () => assert.equal(normalizeKey('  NASA  '), 'nasa'));
test('normalizeKey collapses whitespace', () => assert.equal(normalizeKey('German  Aerospace   Center'), 'german aerospace center'));
test('stakeholderDedupKey format', () => {
    assert.equal(stakeholderDedupKey('USA', 'space_agency', 'NASA'), 'USA::space_agency::nasa');
});
test('contactDedupKey format', () => {
    assert.equal(contactDedupKey('uuid-1', 'website'), 'uuid-1::website');
});

// ── COUNTRY VALIDATION ──
console.log('\nCountry Validation:');
test('USA is valid', () => assert.ok(isValidCountry('USA')));
test('DEU is valid', () => assert.ok(isValidCountry('DEU')));
test('XXX is invalid', () => assert.ok(!isValidCountry('XXX')));
test('Case insensitive', () => assert.ok(isValidCountry('usa')));

// ── JSONSTORE ──
console.log('\nJsonStore:');
const testStorePath = path.resolve(__dirname, '../data/_test_store.json');
test('JsonStore saves and loads', () => {
    const store = new JsonStore<any>(testStorePath);
    store.set('key1', { name: 'Test', id: 'key1' });
    store.save();
    const store2 = new JsonStore<any>(testStorePath);
    assert.equal(store2.get('key1')?.name, 'Test');
    fs.unlinkSync(testStorePath); // Cleanup
});
test('JsonStore strips metadata keys', () => {
    fs.writeFileSync(testStorePath, JSON.stringify({ _schema: '1.0', _meta: 'x', real: { id: '1' } }));
    const store = new JsonStore<any>(testStorePath);
    assert.ok(!store.has('_schema'));
    assert.ok(!store.has('_meta'));
    assert.ok(store.has('real'));
    fs.unlinkSync(testStorePath);
});
test('JsonStore count works', () => {
    const store = new JsonStore<any>(testStorePath);
    store.set('a', { id: 'a' });
    store.set('b', { id: 'b' });
    assert.equal(store.count(), 2);
    if (fs.existsSync(testStorePath)) fs.unlinkSync(testStorePath);
});

// ── DATA STORE INTEGRITY ──
console.log('\nData Store Integrity:');
test('stakeholders.json has records (post-import)', () => {
    const p = path.resolve(__dirname, '../src/lib/database/stakeholders.json');
    const d = JSON.parse(fs.readFileSync(p, 'utf-8'));
    const count = Object.keys(d).filter(k => !k.startsWith('_')).length;
    assert.ok(count >= 10, `Expected ≥10 stakeholders, got ${count}`);
});
test('country_comm_profiles.json has 208 records', () => {
    const p = path.resolve(__dirname, '../src/lib/database/country_comm_profiles.json');
    const d = JSON.parse(fs.readFileSync(p, 'utf-8'));
    const count = Object.keys(d).filter(k => !k.startsWith('_')).length;
    assert.equal(count, 208);
});
test('audited_dump.json is UNTOUCHED (208 records, USA has NASA)', () => {
    const p = path.resolve(__dirname, '../src/lib/database/audited_dump.json');
    const d = JSON.parse(fs.readFileSync(p, 'utf-8'));
    assert.equal(Object.keys(d).length, 208);
    assert.equal(d.USA?.space_capability?.agency_name, 'NASA');
});

// ── IMPORT IDEMPOTENCY (structural check) ──
console.log('\nImport Idempotency:');
test('Duplicate dedup keys produce same value', () => {
    const k1 = stakeholderDedupKey('USA', 'space_agency', 'NASA');
    const k2 = stakeholderDedupKey('USA', 'space_agency', 'NASA');
    assert.equal(k1, k2);
});
test('Case/whitespace variations normalize to same key', () => {
    const k1 = stakeholderDedupKey('USA', 'space_agency', '  National Aeronautics and Space Administration  ');
    const k2 = stakeholderDedupKey('USA', 'space_agency', 'national aeronautics and space administration');
    assert.equal(k1, k2);
});

// ── SUMMARY ──
console.log(`\n═══ Results: ${passed} passed, ${failed} failed ═══\n`);
process.exit(failed > 0 ? 1 : 0);
