/**
 * ── COUNTRY CLASSIFIER SERVICE ───────────────────────────────────────────────
 * Derives a multi-dimensional communication classification for any country
 * using audited structural data — NOT Excel copy-paste.
 *
 * DESIGN:
 * 1. Compute 7 dimensional scores from raw dossier data (deterministic, reproducible).
 * 2. Measure weighted distance to each archetype's prototype.
 * 3. Return primary archetype + secondary affinities (no country forced into one box).
 * 4. Generate human-readable rationale explaining every dimension's contribution.
 * 5. Support manual overrides stored separately in an override layer.
 *
 * IMPORTANT:
 * - This service READS from audited_dump.json. It does NOT modify it.
 * - Output goes to country_comm_profiles.json (the new layer from Phase 2).
 * - Classification is explainable, auditable, and version-tracked.
 */

import {
    ARCHETYPES, ARCHETYPE_KEYS, TIER_AFFINITY_BOOSTS,
    RATIONALE_TEMPLATES,
    type DimensionScores, type ArchetypeDefinition,
} from './classifierConfig';
import { classifyTierBySpaceCapability, type TierNumber, type AgeCohortKey, type TeitasPillarKey } from '../constants/archetypeRegistry';

// ── CLASSIFICATION OUTPUT ────────────────────────────────────────────────────

export interface ArchetypeAffinity {
    key: string;
    label: string;
    fitScore: number;          // 0–100: how well this country matches this archetype
}

export interface StrategyGuidance {
    primaryChannels: string[];
    secondaryChannels: string[];
    trustedMessengers: string[];
    localizationDepth: 'minimal' | 'standard' | 'deep' | 'intensive';
    phaseEntry: 1 | 2 | 3;
    riskNotes: string[];
    opportunityNotes: string[];
}

export interface ClassificationResult {
    // ── Structural tier ──
    tier: TierNumber;
    tierLabel: string;

    // ── Primary archetype (best fit) ──
    archetypeKey: string;
    archetypeLabel: string;
    archetypeDescription: string;
    archetypeStrategicImplication: string;
    fitScore: number;                     // 0–100: how strongly this archetype fits

    // ── Secondary affinities (transparency: show ALL scores) ──
    affinities: ArchetypeAffinity[];      // All 8 archetypes, sorted by fit score

    // ── Dimensional profile ──
    dimensions: DimensionScores;

    // ── Strategy guidance (derived from primary archetype + dimensional adjustments) ──
    strategy: StrategyGuidance;

    // ── Rationale (human-readable, per-dimension) ──
    rationale: string[];

    // ── Communication environment summary ──
    environmentSummary: string;

    // ── Audience ──
    dominantCohort: AgeCohortKey;
    teitasPriority: TeitasPillarKey[];

    // ── Metadata ──
    confidenceScore: number;
    methodologyVersion: string;
    classifiedAt: string;

    // ── Override layer ──
    manualOverride: ManualOverride | null;
}

export interface ManualOverride {
    archetypeKey?: string;
    strategicNotes?: string;
    overriddenBy?: string;
    overriddenAt?: string;
    reason?: string;
}

// ── DIMENSION COMPUTATION ────────────────────────────────────────────────────

export function computeDimensions(d: any): DimensionScores {
    const internetPct = d.internet?.users_pct || 0;
    const pressFreedom = d.communication_environment?.press_freedom_score || 40;
    const instTrust = d.trust?.institutional_trust || 'unknown';
    const sciTrust = d.trust?.science_trust || 'unknown';
    const mediaTrust = d.trust?.media_trust || 'unknown';
    const gdp = d.gdp_per_capita || 0;
    const langCount = d.languages?.language_count || 1;

    // Extract median age
    const ageNote = d.demographics?.age_profile_note || '';
    const medianMatch = ageNote.match(/median age (\d+\.?\d*)/i);
    const medianAge = medianMatch ? parseFloat(medianMatch[1]) : 28;

    // Space ecosystem: composite from capability tier + agency presence + achievements
    const capTier = (d.space_capability?.capability_tier || '').toLowerCase();
    let spaceScore = 10;
    if (capTier.includes('tier1') || capTier.includes('tier_1') || capTier === 'leading') spaceScore = 90;
    else if (capTier.includes('tier2') || capTier.includes('tier_2') || capTier === 'developing') spaceScore = 65;
    else if (capTier.includes('tier3') || capTier.includes('tier_3') || capTier === 'emerging') spaceScore = 40;
    else if (capTier.includes('tier4') || capTier.includes('tier_4') || capTier === 'beginner') spaceScore = 20;
    if (d.space_capability?.agency_name) spaceScore = Math.min(100, spaceScore + 10);
    if (d.space_capability?.achievement_highlights) spaceScore = Math.min(100, spaceScore + 5);

    // Trust composite
    const trustMap = (val: string) => val === 'high' ? 75 : val === 'moderate' ? 50 : val === 'low' ? 25 : 35;
    const trustComposite = Math.round((trustMap(instTrust) * 0.5 + trustMap(sciTrust) * 0.3 + trustMap(mediaTrust) * 0.2));

    // Youth index: inversely proportional to median age (capped)
    const youthIndex = Math.max(0, Math.min(100, Math.round(120 - medianAge * 2)));

    // Language complexity
    const langComplexity = Math.min(100, Math.round(langCount * 10 + (langCount > 5 ? 20 : 0)));

    // Economic capacity: log-scaled from GDP
    let econCapacity = 0;
    if (gdp > 0) {
        econCapacity = Math.min(100, Math.round(Math.log10(gdp) * 22 - 10));
    }

    return {
        digital_maturity: Math.max(0, Math.min(100, Math.round(internetPct))),
        media_freedom: Math.max(0, Math.min(100, Math.round(pressFreedom))),
        institutional_trust: Math.max(0, Math.min(100, trustComposite)),
        space_ecosystem_maturity: Math.max(0, Math.min(100, spaceScore)),
        demographic_youth_index: Math.max(0, Math.min(100, youthIndex)),
        language_complexity: Math.max(0, Math.min(100, langComplexity)),
        economic_capacity: Math.max(0, Math.min(100, econCapacity)),
    };
}

// ── ARCHETYPE FIT SCORING ────────────────────────────────────────────────────
// Weighted Euclidean distance to each prototype. Lower distance = better fit.
// Converted to 0–100 fit score (100 = perfect match).

function computeFitScores(
    dimensions: DimensionScores,
    tier: TierNumber,
): ArchetypeAffinity[] {
    const results: ArchetypeAffinity[] = [];

    for (const key of ARCHETYPE_KEYS) {
        const archetype = ARCHETYPES[key];
        const proto = archetype.prototype;
        const weights = archetype.weights;

        let weightedSumSq = 0;
        let totalWeight = 0;

        for (const dim of Object.keys(proto) as (keyof DimensionScores)[]) {
            const diff = dimensions[dim] - proto[dim];
            const w = weights[dim];
            weightedSumSq += w * (diff * diff);
            totalWeight += w;
        }

        // Normalize distance to 0–100 range (100 max distance possible)
        const avgWeightedDist = Math.sqrt(weightedSumSq / totalWeight);
        let fitScore = Math.max(0, Math.round(100 - avgWeightedDist));

        // Apply tier affinity boosts
        const boosts = TIER_AFFINITY_BOOSTS[tier];
        if (boosts && boosts[key]) {
            fitScore = Math.min(100, fitScore + boosts[key]);
        }

        results.push({
            key,
            label: archetype.label,
            fitScore,
        });
    }

    // Sort by fit score descending
    results.sort((a, b) => b.fitScore - a.fitScore);
    return results;
}

// ── RATIONALE GENERATION ─────────────────────────────────────────────────────

function generateRationale(
    dimensions: DimensionScores,
    tier: TierNumber,
    primaryArchetype: string,
): string[] {
    const R = RATIONALE_TEMPLATES;
    const lines: string[] = [];

    // Digital
    if (dimensions.digital_maturity >= 65) lines.push(R.digital_high(dimensions.digital_maturity));
    else if (dimensions.digital_maturity < 35) lines.push(R.digital_low(dimensions.digital_maturity));

    // Media
    if (dimensions.media_freedom >= 55) lines.push(R.media_free(dimensions.media_freedom));
    else if (dimensions.media_freedom < 35) lines.push(R.media_restricted(dimensions.media_freedom));

    // Trust
    if (dimensions.institutional_trust >= 60) lines.push(R.trust_high(dimensions.institutional_trust));
    else if (dimensions.institutional_trust < 35) lines.push(R.trust_low(dimensions.institutional_trust));

    // Space
    if (dimensions.space_ecosystem_maturity >= 65) lines.push(R.space_mature(dimensions.space_ecosystem_maturity));
    else if (dimensions.space_ecosystem_maturity < 30) lines.push(R.space_nascent(dimensions.space_ecosystem_maturity));

    // Youth
    if (dimensions.demographic_youth_index >= 65) lines.push(R.youth_high(dimensions.demographic_youth_index));
    else if (dimensions.demographic_youth_index < 35) lines.push(R.youth_low(dimensions.demographic_youth_index));

    // Language
    if (dimensions.language_complexity >= 60) lines.push(R.language_complex(dimensions.language_complexity));
    else if (dimensions.language_complexity < 25) lines.push(R.language_simple(dimensions.language_complexity));

    // Economy
    if (dimensions.economic_capacity >= 70) lines.push(R.econ_high(dimensions.economic_capacity));
    else if (dimensions.economic_capacity < 30) lines.push(R.econ_low(dimensions.economic_capacity));

    // Tier boost
    const boosts = TIER_AFFINITY_BOOSTS[tier];
    if (boosts && boosts[primaryArchetype]) {
        lines.push(R.tier_boost(tier, primaryArchetype));
    }

    return lines;
}

// ── ENVIRONMENT SUMMARY GENERATION ───────────────────────────────────────────

function generateEnvironmentSummary(
    dimensions: DimensionScores,
    tier: TierNumber,
    archetype: ArchetypeDefinition,
): string {
    const parts: string[] = [];

    // Digital access
    if (dimensions.digital_maturity >= 70) parts.push('digitally mature');
    else if (dimensions.digital_maturity >= 40) parts.push('moderately connected');
    else parts.push('low-connectivity');

    // Media
    if (dimensions.media_freedom >= 60) parts.push('open media');
    else if (dimensions.media_freedom >= 35) parts.push('partially restricted media');
    else parts.push('restricted media');

    // Trust
    if (dimensions.institutional_trust >= 55) parts.push('moderate-to-high institutional trust');
    else parts.push('low institutional trust');

    // Space
    if (dimensions.space_ecosystem_maturity >= 60) parts.push('established space ecosystem');
    else if (dimensions.space_ecosystem_maturity >= 30) parts.push('emerging space programme');
    else parts.push('no established space programme');

    return `Tier ${tier} ${archetype.label.toLowerCase()} with ${parts.join(', ')}. ${archetype.strategicImplication}`;
}

// ── DOMINANT COHORT & TEITAS ─────────────────────────────────────────────────

function deriveCohort(youthIndex: number): AgeCohortKey {
    if (youthIndex >= 65) return 'A';
    if (youthIndex >= 35) return 'B';
    return 'C';
}

function deriveTeitas(tier: TierNumber, dimensions: DimensionScores): TeitasPillarKey[] {
    // Base by tier
    const base: TeitasPillarKey[][] = {
        1: ['transparency', 'accountability', 'sustainability'],
        2: ['tangible', 'transparency', 'inclusion'],
        3: ['tangible', 'equity', 'inclusion'],
        4: ['equity', 'inclusion', 'tangible'],
    } as any;
    const result = [...(base[tier] || base[4])];

    // Adjust: low trust → add accountability
    if (dimensions.institutional_trust < 35 && !result.includes('accountability')) {
        result[result.length - 1] = 'accountability';
    }

    return result;
}

// ── CONFIDENCE COMPUTATION ───────────────────────────────────────────────────

function computeConfidence(d: any): number {
    let score = 20; // Base
    if (d.trust) score += 15;
    if (d.communication_environment?.press_freedom_score) score += 12;
    if (d.internet?.users_pct) score += 10;
    if (d.demographics?.age_profile_note) score += 8;
    if (d.gdp_per_capita) score += 10;
    if (d.space_capability?.capability_tier) score += 10;
    if (d.languages?.language_count) score += 5;
    if (d.space_capability?.agency_name) score += 5;
    if (d.channel_suitability) score += 5;
    return Math.min(100, score);
}

// ── STRATEGY ADJUSTMENT ──────────────────────────────────────────────────────
// Start with archetype defaults, then adjust based on dimensional specifics.

function deriveStrategy(
    archetype: ArchetypeDefinition,
    dimensions: DimensionScores,
): StrategyGuidance {
    const base = archetype.defaultStrategy;
    const strategy: StrategyGuidance = {
        primaryChannels: [...base.primaryChannels],
        secondaryChannels: [...base.secondaryChannels],
        trustedMessengers: [...base.trustedMessengers],
        localizationDepth: base.localizationDepth,
        phaseEntry: base.phaseEntry,
        riskNotes: [...base.keyRisks],
        opportunityNotes: [...base.keyOpportunities],
    };

    // Dimensional adjustments
    if (dimensions.digital_maturity < 30 && !strategy.primaryChannels.includes('Community radio')) {
        strategy.primaryChannels.push('Community radio');
    }
    if (dimensions.demographic_youth_index >= 70 && !strategy.primaryChannels.includes('TikTok')) {
        strategy.secondaryChannels.push('TikTok');
    }
    if (dimensions.institutional_trust < 30) {
        strategy.riskNotes.push('Government-branded messaging may face public resistance.');
    }
    if (dimensions.language_complexity >= 70) {
        strategy.riskNotes.push('Multi-language content production significantly increases cost and complexity.');
    }

    // Localization depth override based on language complexity
    if (dimensions.language_complexity >= 70 && strategy.localizationDepth !== 'intensive') {
        strategy.localizationDepth = 'intensive';
    } else if (dimensions.language_complexity < 20 && strategy.localizationDepth === 'intensive') {
        strategy.localizationDepth = 'standard';
    }

    return strategy;
}

// ── PUBLIC API: CLASSIFY COUNTRY ─────────────────────────────────────────────

const METHODOLOGY_VERSION = '2.0.0';

export function classifyCountry(
    iso3: string,
    dossierData: any,
    override?: ManualOverride | null,
): ClassificationResult {
    const tier = classifyTierBySpaceCapability(dossierData.space_capability?.capability_tier);
    const tierLabels: Record<number, string> = {
        1: 'Leading Capability', 2: 'Advanced Capability',
        3: 'Emerging Capability', 4: 'Nascent Capability',
    };

    // 1. Compute dimensions
    const dimensions = computeDimensions(dossierData);

    // 2. Score all archetypes
    const affinities = computeFitScores(dimensions, tier);

    // 3. Select primary archetype (respect manual override if present)
    let primaryKey = affinities[0].key;
    let fitScore = affinities[0].fitScore;
    if (override?.archetypeKey && ARCHETYPES[override.archetypeKey]) {
        primaryKey = override.archetypeKey;
        fitScore = affinities.find(a => a.key === primaryKey)?.fitScore || 0;
    }

    const primary = ARCHETYPES[primaryKey];

    // 4. Generate rationale
    const rationale = generateRationale(dimensions, tier, primaryKey);

    // 5. Generate environment summary
    const environmentSummary = generateEnvironmentSummary(dimensions, tier, primary);

    // 6. Derive strategy with dimensional adjustments
    const strategy = deriveStrategy(primary, dimensions);

    // 7. Audience
    const dominantCohort = deriveCohort(dimensions.demographic_youth_index);
    const teitasPriority = deriveTeitas(tier, dimensions);

    // 8. Confidence
    const confidenceScore = computeConfidence(dossierData);

    return {
        tier,
        tierLabel: tierLabels[tier] || 'Unknown',
        archetypeKey: primaryKey,
        archetypeLabel: primary.label,
        archetypeDescription: primary.shortDescription,
        archetypeStrategicImplication: primary.strategicImplication,
        fitScore,
        affinities,
        dimensions,
        strategy,
        rationale,
        environmentSummary,
        dominantCohort,
        teitasPriority,
        confidenceScore,
        methodologyVersion: METHODOLOGY_VERSION,
        classifiedAt: new Date().toISOString(),
        manualOverride: override || null,
    };
}

// ── BATCH CLASSIFICATION ─────────────────────────────────────────────────────

export function classifyAllCountries(
    auditedDB: Record<string, any>,
    overrides?: Record<string, ManualOverride>,
): Record<string, ClassificationResult> {
    const results: Record<string, ClassificationResult> = {};
    for (const [iso3, data] of Object.entries(auditedDB)) {
        results[iso3] = classifyCountry(iso3, data, overrides?.[iso3] || null);
    }
    return results;
}
