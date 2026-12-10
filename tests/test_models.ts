/**
 * ── TESTS: MODEL VALIDATIONS ─────────────────────────────────────────────────
 * Validates all model interfaces, validators, and taxonomy constants.
 * Run with: npx tsx tests/test_models.ts
 */

import { strict as assert } from 'node:assert';
import {
    validateStakeholder, createStakeholderId,
    validateStakeholderContact,
    validateStakeholderSource,
    validateCountryCommunicationProfile,
    STAKEHOLDER_TYPES, STAKEHOLDER_SUBTYPES, CONTACT_CHANNELS, VERIFICATION_STATUSES,
} from '../src/lib/models/index';
import {
    TIERS, ARCHETYPES, SKM_BOXES, AGE_COHORTS, TEITAS_PILLARS, COMMUNICATION_PHASES,
    classifyTierBySpaceCapability, classifyArchetype,
} from '../src/lib/constants/archetypeRegistry';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
    try { fn(); passed++; console.log(`  ✓ ${name}`); }
    catch (e: any) { failed++; console.error(`  ✗ ${name}: ${e.message}`); }
}

console.log('\n═══ Model Validation Tests ═══\n');

// ── TAXONOMY CONSTANTS ──
console.log('Taxonomy:');
test('STAKEHOLDER_TYPES has 7 entries', () => assert.equal(Object.keys(STAKEHOLDER_TYPES).length, 7));
test('Every type has subtypes', () => {
    for (const key of Object.keys(STAKEHOLDER_TYPES)) {
        assert.ok(STAKEHOLDER_SUBTYPES[key as keyof typeof STAKEHOLDER_TYPES]?.length > 0, `Missing subtypes for ${key}`);
    }
});
test('CONTACT_CHANNELS has 8 entries', () => assert.equal(Object.keys(CONTACT_CHANNELS).length, 8));
test('VERIFICATION_STATUSES has 5 entries', () => assert.equal(Object.keys(VERIFICATION_STATUSES).length, 5));
test('TIERS has 4 entries', () => assert.equal(Object.keys(TIERS).length, 4));
test('ARCHETYPES (registry) has 6 entries', () => assert.equal(Object.keys(ARCHETYPES).length, 6));
test('SKM_BOXES has 9 entries', () => assert.equal(Object.keys(SKM_BOXES).length, 9));
test('AGE_COHORTS has 3 entries', () => assert.equal(Object.keys(AGE_COHORTS).length, 3));
test('TEITAS_PILLARS has 6 entries', () => assert.equal(Object.keys(TEITAS_PILLARS).length, 6));
test('COMMUNICATION_PHASES has 3 entries', () => assert.equal(Object.keys(COMMUNICATION_PHASES).length, 3));

// ── TIER CLASSIFICATION ──
console.log('\nTier Classification (Space Capability):');
test('tier1_leading → Tier 1', () => assert.equal(classifyTierBySpaceCapability('tier1_leading'), 1));
test('tier2_advanced → Tier 2', () => assert.equal(classifyTierBySpaceCapability('tier2_advanced'), 2));
test('Tier 3 Emerging Capability → Tier 3', () => assert.equal(classifyTierBySpaceCapability('Tier 3 Emerging Capability'), 3));
test('tier4_nascent → Tier 4', () => assert.equal(classifyTierBySpaceCapability('tier4_nascent'), 4));
test('null → Tier 4', () => assert.equal(classifyTierBySpaceCapability(null as any), 4));
test('unknown string → Tier 4', () => assert.equal(classifyTierBySpaceCapability('random string without tier info'), 4));

// ── ARCHETYPE CLASSIFICATION (old 6-archetype system) ──
console.log('\nArchetype Classification (old):');
test('High digital + free press → open_advanced', () => assert.equal(classifyArchetype({ tier: 1, internetPct: 90, pressFreedomScore: 70, institutionalTrust: 'high' }), 'open_advanced'));
test('High digital + restricted → guarded_advanced', () => assert.equal(classifyArchetype({ tier: 1, internetPct: 80, pressFreedomScore: 25, institutionalTrust: 'high' }), 'guarded_advanced'));
test('Low digital + open + T3 → emerging_open', () => assert.equal(classifyArchetype({ tier: 3, internetPct: 30, pressFreedomScore: 60, institutionalTrust: 'moderate' }), 'emerging_open'));
test('Very low + open → frontier_open', () => assert.equal(classifyArchetype({ tier: 4, internetPct: 15, pressFreedomScore: 55, institutionalTrust: 'low' }), 'frontier_open'));
test('Very low + restricted → frontier_restricted', () => assert.equal(classifyArchetype({ tier: 4, internetPct: 15, pressFreedomScore: 20, institutionalTrust: 'low' }), 'frontier_restricted'));

// ── STAKEHOLDER VALIDATOR ──
console.log('\nStakeholder Validator:');
test('Valid stakeholder → no errors', () => {
    const errors = validateStakeholder({
        id: 'x', country_iso3: 'USA', name: 'NASA', stakeholder_type: 'space_agency',
        priority_score: 90, relevance_score: 95, public_visibility_score: 100,
        confidence_score: 95, verification_status: 'verified', source_count: 5,
        last_verified_at: null, active_status: true, created_at: '', updated_at: '',
    });
    assert.equal(errors.length, 0);
});
test('Missing required fields → errors', () => {
    const errors = validateStakeholder({});
    assert.ok(errors.length >= 3);
    assert.ok(errors.some(e => e.includes('id')));
    assert.ok(errors.some(e => e.includes('name')));
});
test('Bad ISO → error', () => {
    const errors = validateStakeholder({ id: 'x', country_iso3: 'US', name: 'X', stakeholder_type: 'government' });
    assert.ok(errors.some(e => e.includes('3-letter')));
});
test('Score > 100 → error', () => {
    const errors = validateStakeholder({ id: 'x', country_iso3: 'USA', name: 'X', stakeholder_type: 'government', priority_score: 150 });
    assert.ok(errors.some(e => e.includes('0–100')));
});
test('Score < 0 → error', () => {
    const errors = validateStakeholder({ id: 'x', country_iso3: 'USA', name: 'X', stakeholder_type: 'government', confidence_score: -5 });
    assert.ok(errors.some(e => e.includes('0–100')));
});
test('createStakeholderId returns UUID format', () => {
    const id = createStakeholderId();
    assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-/);
});

// ── CONTACT VALIDATOR ──
console.log('\nContact Validator:');
test('Valid contact → no errors', () => {
    const errors = validateStakeholderContact({ id: 'x', stakeholder_id: 'y', channel: 'official_email', value: 'a@b.com' });
    assert.equal(errors.length, 0);
});
test('Missing channel → error', () => {
    const errors = validateStakeholderContact({ id: 'x', stakeholder_id: 'y', value: 'a@b.com' });
    assert.ok(errors.some(e => e.includes('channel')));
});

// ── SOURCE VALIDATOR ──
console.log('\nSource Validator:');
test('Valid source → no errors', () => {
    const errors = validateStakeholderSource({
        id: 'x', stakeholder_id: 'y', source_type: 'official_directory' as any,
        title: 'UNOOSA', accessed_at: '2026-01-01', supports_fields: ['name'],
        reliability_tier: 1,
    });
    assert.equal(errors.length, 0);
});
test('Bad reliability tier → error', () => {
    const errors = validateStakeholderSource({
        id: 'x', stakeholder_id: 'y', source_type: 'web_scrape' as any,
        title: 'Test', accessed_at: '2026-01-01', supports_fields: ['name'],
        reliability_tier: 5 as any,
    });
    assert.ok(errors.some(e => e.includes('1–4')));
});

// ── COUNTRY PROFILE VALIDATOR ──
console.log('\nCountry Profile Validator:');
test('Valid profile → no errors', () => {
    const errors = validateCountryCommunicationProfile({
        country_iso3: 'USA', tier: 1, archetype_key: 'open_advanced' as any,
        media_openness_score: 72, institutional_trust_score: 60, digital_access_score: 92,
        language_complexity_score: 20, localization_complexity_score: 25, confidence_score: 85,
        skm_opponents_pct: 10, skm_neutral_pct: 45, skm_supporters_pct: 45,
    });
    assert.equal(errors.length, 0);
});
test('SKM not summing to 100 → error', () => {
    const errors = validateCountryCommunicationProfile({
        country_iso3: 'USA', tier: 1, archetype_key: 'open_advanced' as any,
        skm_opponents_pct: 10, skm_neutral_pct: 45, skm_supporters_pct: 40,
    });
    assert.ok(errors.some(e => e.includes('sum to 100')));
});

// ── SUMMARY ──
console.log(`\n═══ Results: ${passed} passed, ${failed} failed ═══\n`);
process.exit(failed > 0 ? 1 : 0);
