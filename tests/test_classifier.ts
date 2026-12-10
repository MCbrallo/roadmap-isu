/**
 * ── TESTS: CLASSIFIER SERVICE ────────────────────────────────────────────────
 * Tests the v2 multi-dimensional country classifier.
 * Run with: npx tsx tests/test_classifier.ts
 */

import { strict as assert } from 'node:assert';
import * as fs from 'fs';
import * as path from 'path';
import { classifyCountry, computeDimensions, type ClassificationResult } from '../src/lib/services/countryClassifier';
import { ARCHETYPES } from '../src/lib/services/classifierConfig';

const AUDITED_DB_PATH = path.resolve(__dirname, '../src/lib/database/audited_dump.json');
const auditedDB: Record<string, any> = JSON.parse(fs.readFileSync(AUDITED_DB_PATH, 'utf-8'));

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
    try { fn(); passed++; console.log(`  ✓ ${name}`); }
    catch (e: any) { failed++; console.error(`  ✗ ${name}: ${e.message}`); }
}

console.log('\n═══ Classifier Service Tests ═══\n');

// ── CONFIG INTEGRITY ──
console.log('Config:');
test('8 archetypes defined', () => assert.equal(Object.keys(ARCHETYPES).length, 8));
test('Every archetype has prototype, weights, defaultStrategy', () => {
    for (const [key, a] of Object.entries(ARCHETYPES)) {
        assert.ok(a.prototype, `${key} missing prototype`);
        assert.ok(a.weights, `${key} missing weights`);
        assert.ok(a.defaultStrategy, `${key} missing defaultStrategy`);
        assert.ok(a.label, `${key} missing label`);
        assert.ok(a.shortDescription, `${key} missing shortDescription`);
        assert.ok(a.defaultStrategy.primaryChannels.length > 0, `${key} needs primaryChannels`);
        assert.ok(a.defaultStrategy.trustedMessengers.length > 0, `${key} needs trustedMessengers`);
    }
});
test('All prototype dimensions are 0–100', () => {
    for (const [key, a] of Object.entries(ARCHETYPES)) {
        for (const [dim, val] of Object.entries(a.prototype)) {
            assert.ok(val >= 0 && val <= 100, `${key}.${dim} = ${val} out of range`);
        }
    }
});
test('All weights are 0–1', () => {
    for (const [key, a] of Object.entries(ARCHETYPES)) {
        for (const [dim, val] of Object.entries(a.weights)) {
            assert.ok(val >= 0 && val <= 1, `${key}.${dim} weight = ${val} out of range`);
        }
    }
});

// ── DIMENSION COMPUTATION ──
console.log('\nDimension Computation:');
test('USA dimensions are sensible', () => {
    const d = computeDimensions(auditedDB.USA);
    assert.ok(d.digital_maturity >= 80, `USA digital ${d.digital_maturity} too low`);
    assert.ok(d.economic_capacity >= 80, `USA econ ${d.economic_capacity} too low`);
    assert.ok(d.space_ecosystem_maturity >= 80, `USA space ${d.space_ecosystem_maturity} too low`);
});
test('Rwanda dimensions are sensible', () => {
    const d = computeDimensions(auditedDB.RWA);
    assert.ok(d.digital_maturity <= 50, `RWA digital ${d.digital_maturity} too high`);
    assert.ok(d.economic_capacity <= 70, `RWA econ ${d.economic_capacity} too high`);
});
test('All dimensions stay 0–100', () => {
    for (const [iso3, data] of Object.entries(auditedDB)) {
        const d = computeDimensions(data);
        for (const [dim, val] of Object.entries(d)) {
            assert.ok(val >= 0 && val <= 100, `${iso3}.${dim} = ${val} out of 0-100 range`);
        }
    }
});

// ── CLASSIFICATION RESULTS ──
console.log('\nClassification Results:');
test('USA → Global Space Leader', () => {
    const r = classifyCountry('USA', auditedDB.USA);
    assert.equal(r.archetypeKey, 'global_space_leader');
    assert.equal(r.tier, 1);
    assert.ok(r.fitScore >= 80, `USA fit ${r.fitScore} too low`);
});
test('Classification has all required fields', () => {
    const r = classifyCountry('USA', auditedDB.USA);
    assert.ok(r.tier >= 1 && r.tier <= 4);
    assert.ok(r.tierLabel.length > 0);
    assert.ok(r.archetypeKey.length > 0);
    assert.ok(r.archetypeLabel.length > 0);
    assert.ok(r.affinities.length === 8);
    assert.ok(r.dimensions);
    assert.ok(r.strategy);
    assert.ok(r.strategy.primaryChannels.length > 0);
    assert.ok(r.strategy.trustedMessengers.length > 0);
    assert.ok(r.rationale.length > 0);
    assert.ok(r.environmentSummary.length > 0);
    assert.ok(r.confidenceScore >= 0 && r.confidenceScore <= 100);
    assert.ok(r.methodologyVersion);
    assert.ok(r.classifiedAt);
});
test('Affinities are sorted by fitScore descending', () => {
    const r = classifyCountry('USA', auditedDB.USA);
    for (let i = 1; i < r.affinities.length; i++) {
        assert.ok(r.affinities[i].fitScore <= r.affinities[i - 1].fitScore,
            `Affinities not sorted: ${r.affinities[i - 1].fitScore} > ${r.affinities[i].fitScore}`);
    }
});
test('Primary archetype matches top affinity', () => {
    const r = classifyCountry('USA', auditedDB.USA);
    assert.equal(r.archetypeKey, r.affinities[0].key);
});

// ── MANUAL OVERRIDE ──
console.log('\nManual Override:');
test('Override changes primary archetype', () => {
    const r = classifyCountry('USA', auditedDB.USA, { archetypeKey: 'institutional_builder', reason: 'Test override' });
    assert.equal(r.archetypeKey, 'institutional_builder');
    assert.ok(r.manualOverride);
    assert.equal(r.manualOverride?.reason, 'Test override');
});
test('Override preserves dimensions (no data manipulation)', () => {
    const normal = classifyCountry('USA', auditedDB.USA);
    const overridden = classifyCountry('USA', auditedDB.USA, { archetypeKey: 'low_infrastructure_partnership' });
    assert.deepEqual(normal.dimensions, overridden.dimensions);
    assert.deepEqual(normal.affinities.map(a => a.fitScore), overridden.affinities.map(a => a.fitScore));
});
test('Invalid override key falls through to default', () => {
    const r = classifyCountry('USA', auditedDB.USA, { archetypeKey: 'nonexistent_archetype' });
    // Should fall back to computed primary since 'nonexistent_archetype' is not in ARCHETYPES
    assert.equal(r.archetypeKey, 'global_space_leader');
});

// ── FULL 208-COUNTRY SMOKE TEST ──
console.log('\n208-Country Smoke Test:');
test('All 208 countries classify without error', () => {
    let count = 0;
    for (const [iso3, data] of Object.entries(auditedDB)) {
        const r = classifyCountry(iso3, data);
        assert.ok(r.tier >= 1 && r.tier <= 4, `${iso3} bad tier: ${r.tier}`);
        assert.ok(r.archetypeKey in ARCHETYPES, `${iso3} unknown archetype: ${r.archetypeKey}`);
        assert.ok(r.fitScore >= 0 && r.fitScore <= 100, `${iso3} bad fit: ${r.fitScore}`);
        assert.ok(r.rationale.length > 0, `${iso3} empty rationale`);
        assert.ok(r.strategy.primaryChannels.length > 0, `${iso3} no channels`);
        count++;
    }
    assert.equal(count, 208, `Expected 208, got ${count}`);
});

// ── NIL SAFETY ──
console.log('\nNil Safety:');
test('Empty dossier data → no crash', () => {
    const r = classifyCountry('XXX', {});
    assert.ok(r.tier === 4);
    assert.ok(r.archetypeKey);
    assert.ok(r.dimensions);
});
test('Null fields in dossier → no crash', () => {
    const r = classifyCountry('XXX', { gdp_per_capita: null, trust: null, internet: null, space_capability: null });
    assert.ok(r.tier === 4);
    assert.ok(r.dimensions.digital_maturity === 0);
});

// ── SUMMARY ──
console.log(`\n═══ Results: ${passed} passed, ${failed} failed ═══\n`);
process.exit(failed > 0 ? 1 : 0);
