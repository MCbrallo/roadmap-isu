/**
 * ── MODEL: COUNTRY COMMUNICATION PROFILE ─────────────────────────────────────
 * Country-level strategy classification and communication environment summary.
 *
 * RELATIONAL EQUIVALENT:
 *   CREATE TABLE country_communication_profiles (
 *     country_iso3 CHAR(3) PRIMARY KEY REFERENCES countries(iso3),
 *     ...
 *   );
 *
 * ASSOCIATIONS:
 *   country_communication_profile → belongs_to country (via country_iso3) [1:1]
 *   country_communication_profile → references archetype (via archetype_key)
 *
 * DESIGN:
 *   - One profile per country (1:1 with country).
 *   - `country_iso3` is the primary key — same identifier used everywhere in the app.
 *   - Does NOT duplicate data already in audited_dump.json. This table stores
 *     derived classification and strategic metadata only.
 *   - All scores are 0–100 integers for consistent cross-country comparison.
 *   - `methodology_version` enables schema evolution without breaking historical data.
 */

import type { ArchetypeKey, TierNumber, AgeCohortKey, TeitasPillarKey } from '../constants/archetypeRegistry';

export interface CountryCommunicationProfile {
    // ── Identity ──
    country_iso3: string;                     // PK + FK → country registry

    // ── Classification ──
    tier: TierNumber;                         // 1–4 GNI-based tier
    archetype_key: ArchetypeKey;              // FK → ARCHETYPES
    archetype_label: string;                  // Denormalized for display convenience

    // ── Environment Scores (0–100) ──
    media_openness_score: number;             // Derived from RSF press freedom + internet freedom
    institutional_trust_score: number;        // Derived from trust survey data
    digital_access_score: number;             // Derived from internet penetration
    language_complexity_score: number;        // Derived from language count + delivery complexity
    localization_complexity_score: number;    // Composite: language + cultural + regulatory

    // ── Audience ──
    dominant_cohort: AgeCohortKey;            // Inferred from median age
    teitas_priority: TeitasPillarKey[];       // Top 2–3 pillars for this country

    // ── SKM Distribution (optional, inferred) ──
    skm_opponents_pct?: number;              // % in Boxes 1+4+7
    skm_neutral_pct?: number;                // % in Boxes 2+5+8
    skm_supporters_pct?: number;             // % in Boxes 3+6+9

    // ── Strategic Notes ──
    communication_environment_summary?: string;  // ≤500 chars, human-readable strategic summary
    strategic_notes?: string;                    // ≤1000 chars, operational notes

    // ── Metadata ──
    confidence_score: number;                // 0–100: overall data quality
    methodology_version: string;             // Semver, e.g. "1.0.0"
    last_classified_at: string;              // ISO 8601
    created_at: string;
    updated_at: string;
}

export function validateCountryCommunicationProfile(p: Partial<CountryCommunicationProfile>): string[] {
    const errors: string[] = [];
    if (!p.country_iso3 || p.country_iso3.length !== 3) errors.push('country_iso3 must be 3-letter ISO code');
    if (p.tier !== undefined && ![1, 2, 3, 4].includes(p.tier)) errors.push('tier must be 1–4');
    if (!p.archetype_key) errors.push('archetype_key is required');
    const scoreFields = ['media_openness_score', 'institutional_trust_score', 'digital_access_score', 'language_complexity_score', 'localization_complexity_score', 'confidence_score'] as const;
    for (const field of scoreFields) {
        const val = p[field];
        if (val !== undefined && (val < 0 || val > 100)) errors.push(`${field} must be 0–100`);
    }
    if (p.skm_opponents_pct !== undefined && p.skm_neutral_pct !== undefined && p.skm_supporters_pct !== undefined) {
        const sum = p.skm_opponents_pct + p.skm_neutral_pct + p.skm_supporters_pct;
        if (sum !== 100) errors.push(`SKM distribution must sum to 100 (got ${sum})`);
    }
    if (p.communication_environment_summary && p.communication_environment_summary.length > 500) errors.push('communication_environment_summary max 500 chars');
    if (p.strategic_notes && p.strategic_notes.length > 1000) errors.push('strategic_notes max 1000 chars');
    return errors;
}
