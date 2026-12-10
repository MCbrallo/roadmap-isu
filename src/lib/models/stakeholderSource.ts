/**
 * ── MODEL: STAKEHOLDER SOURCE ────────────────────────────────────────────────
 * Track provenance and verification for stakeholder records.
 *
 * RELATIONAL EQUIVALENT:
 *   CREATE TABLE stakeholder_sources (
 *     id UUID PRIMARY KEY,
 *     stakeholder_id UUID NOT NULL REFERENCES stakeholders(id) ON DELETE CASCADE,
 *     ...
 *   );
 *
 * ASSOCIATIONS:
 *   stakeholder_source → belongs_to stakeholder (via stakeholder_id)
 *
 * DESIGN:
 *   - One stakeholder can have many sources (1:N).
 *   - `source_type` distinguishes official directories from web scrapes from manual entries.
 *   - `supports_fields` tracks exactly what fields this source backs (traceability).
 *   - Consistent with the existing DossierSource pattern in dossierTypes.ts.
 */

export type SourceType =
    | 'official_directory'     // Space agency official website, government registry
    | 'institutional_report'   // UN, ITU, OECD published report
    | 'press_release'          // Organisation's own press release
    | 'news_article'           // Third-party news article
    | 'academic_paper'         // Peer-reviewed paper or thesis
    | 'web_scrape'             // Automated extraction from public website
    | 'manual_entry'           // Human-entered, unverified
    | 'import_batch';          // Bulk import from structured dataset (Excel, CSV)

export interface StakeholderSource {
    id: string;                               // UUID
    stakeholder_id: string;                   // FK → stakeholders.id
    source_type: SourceType;
    title: string;                            // "ASAL Official Website", "UNOOSA Member Directory 2024"
    publisher?: string;                       // "United Nations", "Reuters"
    url?: string;                             // Direct URL
    year?: number;                            // Publication year
    accessed_at: string;                      // ISO 8601 — when was this source accessed
    supports_fields: string[];                // ["name", "official_website", "description_short"]
    reliability_tier: 1 | 2 | 3 | 4;        // 1 = authoritative, 4 = unverified
    notes?: string;
    created_at: string;
    updated_at: string;
}

export function validateStakeholderSource(s: Partial<StakeholderSource>): string[] {
    const errors: string[] = [];
    if (!s.id) errors.push('id is required');
    if (!s.stakeholder_id) errors.push('stakeholder_id is required');
    if (!s.source_type) errors.push('source_type is required');
    if (!s.title || s.title.length === 0) errors.push('title is required');
    if (!s.accessed_at) errors.push('accessed_at is required');
    if (!s.supports_fields || s.supports_fields.length === 0) errors.push('supports_fields must have at least one entry');
    if (s.reliability_tier !== undefined && (s.reliability_tier < 1 || s.reliability_tier > 4)) errors.push('reliability_tier must be 1–4');
    return errors;
}
