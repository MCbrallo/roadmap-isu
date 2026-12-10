/**
 * ── MODEL: STAKEHOLDER ───────────────────────────────────────────────────────
 * Core entity for actual actors in the geopolitical intelligence platform.
 *
 * RELATIONAL EQUIVALENT:
 *   CREATE TABLE stakeholders (
 *     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *     country_iso3 CHAR(3) NOT NULL REFERENCES countries(iso3),
 *     ...
 *   );
 *
 * ASSOCIATIONS:
 *   stakeholder → belongs_to country (via country_iso3)
 *   stakeholder → has_many   stakeholder_contacts
 *   stakeholder → has_many   stakeholder_sources
 *   stakeholder → belongs_to stakeholder_type (via stakeholder_type)
 *
 * DESIGN:
 *   - `id` is a UUID string for future DB portability.
 *   - `country_iso3` links to the existing country registry (no new country table needed).
 *   - `stakeholder_type` and `subtype` reference the controlled taxonomy in constants/.
 *   - Scoring fields (priority, relevance, visibility) are 0–100 integers for consistent sorting.
 *   - `confidence_score` tracks how reliable this record is (0–100).
 */

import type { StakeholderTypeKey, VerificationStatus } from '../constants/stakeholderTaxonomy';

export interface Stakeholder {
    // ── Identity ──
    id: string;                               // UUID (generated at creation time)
    country_iso3: string;                     // FK → country registry (ISO 3166-1 alpha-3)
    name: string;                             // Display name (English)
    name_local?: string;                      // Name in local language(s)
    stakeholder_type: StakeholderTypeKey;      // FK → STAKEHOLDER_TYPES
    subtype?: string;                         // FK → STAKEHOLDER_SUBTYPES[type]
    description_short?: string;               // ≤280 chars, elevator pitch
    official_website?: string;                // Primary URL

    // ── Scoring ──
    priority_score: number;                   // 0–100: campaign relevance priority
    relevance_score: number;                  // 0–100: relevance to space communication
    public_visibility_score: number;          // 0–100: public-facing prominence

    // ── Verification ──
    confidence_score: number;                 // 0–100: data quality confidence
    verification_status: VerificationStatus;
    source_count: number;                     // How many sources back this record
    last_verified_at: string | null;          // ISO 8601 timestamp

    // ── Lifecycle ──
    active_status: boolean;                   // Is this actor currently active/operational?
    created_at: string;                       // ISO 8601
    updated_at: string;                       // ISO 8601

    // ── Strategy context ──
    engagement_phase?: 1 | 2 | 3;            // Which roadmap phase is this actor most relevant in
    skm_box_primary?: number;                 // 1–9, inferred primary SKM position
    notes?: string;                           // Free-text operational notes (≤500 chars)
}

// ── Validation helpers ───────────────────────────────────────────────────────

export function validateStakeholder(s: Partial<Stakeholder>): string[] {
    const errors: string[] = [];
    if (!s.id) errors.push('id is required');
    if (!s.country_iso3 || s.country_iso3.length !== 3) errors.push('country_iso3 must be 3-letter ISO code');
    if (!s.name || s.name.length === 0) errors.push('name is required');
    if (!s.stakeholder_type) errors.push('stakeholder_type is required');
    if (s.priority_score !== undefined && (s.priority_score < 0 || s.priority_score > 100)) errors.push('priority_score must be 0–100');
    if (s.relevance_score !== undefined && (s.relevance_score < 0 || s.relevance_score > 100)) errors.push('relevance_score must be 0–100');
    if (s.public_visibility_score !== undefined && (s.public_visibility_score < 0 || s.public_visibility_score > 100)) errors.push('public_visibility_score must be 0–100');
    if (s.confidence_score !== undefined && (s.confidence_score < 0 || s.confidence_score > 100)) errors.push('confidence_score must be 0–100');
    if (s.skm_box_primary !== undefined && (s.skm_box_primary < 1 || s.skm_box_primary > 9)) errors.push('skm_box_primary must be 1–9');
    if (s.description_short && s.description_short.length > 280) errors.push('description_short max 280 chars');
    return errors;
}

export function createStakeholderId(): string {
    return crypto.randomUUID();
}
