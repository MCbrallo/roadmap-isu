/**
 * ── COUNTRY ARCHETYPE REGISTRY ───────────────────────────────────────────────
 * Controlled classification layer for country-level communication strategy.
 *
 * DESIGN NOTES:
 * - Tiers are GNI-based (Strategy Matrix VL 4.19 → Legend & Key → Tier Definitions).
 * - Archetypes are higher-level strategic profiles combining tier, openness, and capability.
 * - When migrating to Postgres, `TIERS` becomes a lookup table, `ARCHETYPES` becomes another.
 * - Countries reference `archetype_key` as FK, not the tier directly.
 */

// ── TIER CLASSIFICATION (Space Capability-based) ───────────────────────────────

export const TIERS = {
    1: { tier: 1 as const, key: 'leading_capability',     label: 'Leading Capability',       examples: 'USA, China, ESA Members' },
    2: { tier: 2 as const, key: 'advanced_capability',    label: 'Advanced Capability',      examples: 'Spain, Japan, India' },
    3: { tier: 3 as const, key: 'emerging_capability',    label: 'Emerging Capability',      examples: 'Saudi Arabia, Mexico' },
    4: { tier: 4 as const, key: 'nascent_capability',     label: 'Nascent/User Capability',  examples: 'General emerging nations' },
} as const;

export type TierNumber = 1 | 2 | 3 | 4;

export function classifyTierBySpaceCapability(capTierStr: string | null | undefined): TierNumber {
    if (!capTierStr) return 4;
    const s = capTierStr.toLowerCase();
    if (s.includes('tier1') || s.includes('tier_1') || s === 'leading') return 1;
    if (s.includes('tier2') || s.includes('tier_2') || s.includes('advanced') || s.includes('developing')) return 2;
    if (s.includes('tier3') || s.includes('tier_3') || s.includes('emerging')) return 3;
    return 4; // Covers tier 4, tier 5, and unknown
}

// ── COUNTRY ARCHETYPES ───────────────────────────────────────────────────────
// Higher-level strategic profiles. A country's archetype is derived from its
// tier + media openness + institutional trust + digital maturity.

export const ARCHETYPES = {
    open_advanced: {
        key: 'open_advanced',
        label: 'Open & Advanced',
        description: 'High digital access, free press, high institutional trust. Digital first strategies viable.',
        typical_tiers: [1, 2] as const,
    },
    guarded_advanced: {
        key: 'guarded_advanced',
        label: 'Guarded & Advanced',
        description: 'High digital access but restricted media. Requires careful messenger selection and platform awareness.',
        typical_tiers: [1, 2] as const,
    },
    emerging_open: {
        key: 'emerging_open',
        label: 'Emerging & Open',
        description: 'Growing digital base with relatively free press. Blended digital/traditional strategy.',
        typical_tiers: [2, 3] as const,
    },
    emerging_restricted: {
        key: 'emerging_restricted',
        label: 'Emerging & Restricted',
        description: 'Growing connectivity but significant media restrictions. Community led and grassroots essential.',
        typical_tiers: [3, 4] as const,
    },
    frontier_open: {
        key: 'frontier_open',
        label: 'Frontier & Open',
        description: 'Low connectivity, free press. Radio, community events, and offline channels dominate.',
        typical_tiers: [3, 4] as const,
    },
    frontier_restricted: {
        key: 'frontier_restricted',
        label: 'Frontier & Restricted',
        description: 'Low connectivity and restricted media. International partners and diaspora voices critical.',
        typical_tiers: [4] as const,
    },
} as const;

export type ArchetypeKey = keyof typeof ARCHETYPES;

/**
 * Classify a country's archetype from structural indicators.
 * This is deterministic and reproducible — no AI, no guessing.
 */
export function classifyArchetype(params: {
    tier: TierNumber;
    internetPct: number;
    pressFreedomScore: number;       // RSF 0-100 (higher = freer)
    institutionalTrust: string;      // 'high' | 'moderate' | 'low' | 'unknown'
}): ArchetypeKey {
    const { tier, internetPct, pressFreedomScore } = params;
    const isOpen = pressFreedomScore >= 50;
    const isAdvanced = internetPct >= 65;

    if (isAdvanced && isOpen) return 'open_advanced';
    if (isAdvanced && !isOpen) return 'guarded_advanced';
    if (!isAdvanced && tier <= 3 && isOpen) return 'emerging_open';
    if (!isAdvanced && tier <= 3 && !isOpen) return 'emerging_restricted';
    if (isOpen) return 'frontier_open';
    return 'frontier_restricted';
}

// ── SKM MATRIX BOXES (Stakeholder Knowledge-Position Matrix) ─────────────────
// 3×3 grid from the Strategy Matrix VL 4.19 Legend & Key.
// Knowledge (low/medium/high) × Stance (against/neutral/for) = 9 boxes.

export const SKM_BOXES = {
    1: { box: 1, name: 'Opponent',   knowledge: 'low'    as const, stance: 'against' as const, description: 'Requires trust building before education' },
    2: { box: 2, name: 'Unaware',    knowledge: 'low'    as const, stance: 'neutral' as const, description: 'Largest global segment; greatest opportunity' },
    3: { box: 3, name: 'Believer',   knowledge: 'low'    as const, stance: 'for'     as const, description: 'Needs educational reinforcement' },
    4: { box: 4, name: 'Skeptic',    knowledge: 'medium' as const, stance: 'against' as const, description: 'Requires diplomatic evidence based engagement' },
    5: { box: 5, name: 'Undecided',  knowledge: 'medium' as const, stance: 'neutral' as const, description: 'Important swing segment' },
    6: { box: 6, name: 'Enthusiast', knowledge: 'medium' as const, stance: 'for'     as const, description: 'Primary pipeline to Champion' },
    7: { box: 7, name: 'Critic',     knowledge: 'high'   as const, stance: 'against' as const, description: 'Must be engaged through dialogue, not dismissed' },
    8: { box: 8, name: 'Academic',   knowledge: 'high'   as const, stance: 'neutral' as const, description: 'Activation requires demonstrating expertise matters' },
    9: { box: 9, name: 'Champion',   knowledge: 'high'   as const, stance: 'for'     as const, description: 'Main target: each person here is a multiplier' },
} as const;

// ── AGE COHORTS ──────────────────────────────────────────────────────────────

export const AGE_COHORTS = {
    A: { key: 'A' as const, range: '1 to 18',  label: 'Formative Generation',  platforms: 'TikTok, Instagram Reels, YouTube Shorts, gaming, school curricula',  gatekeeper: 'Teachers, parents' },
    B: { key: 'B' as const, range: '19 to 50', label: 'Active Public',          platforms: 'Podcasts, LinkedIn, X/Twitter, YouTube, news apps',                  gatekeeper: 'Employers, media editors' },
    C: { key: 'C' as const, range: '51+',   label: 'Legacy Generation',      platforms: 'Television, radio, print, Facebook, email newsletters',              gatekeeper: 'Community leaders, editorial boards' },
} as const;

export type AgeCohortKey = 'A' | 'B' | 'C';

// ── TEITAS PILLARS ───────────────────────────────────────────────────────────

export const TEITAS_PILLARS = {
    tangible:       { key: 'tangible',       label: 'Tangible',       description: 'Makes space benefits concrete and demonstrable' },
    equity:         { key: 'equity',         label: 'Equity',         description: 'Equal access across tiers, nations, and communities' },
    transparency:   { key: 'transparency',   label: 'Transparency',   description: 'Open data, honest reporting, science communication' },
    inclusion:      { key: 'inclusion',      label: 'Inclusion',      description: 'Diversity, two way dialogue, underrepresented access' },
    accountability: { key: 'accountability', label: 'Accountability', description: 'MEAL, audits, progress reports, compliance' },
    sustainability: { key: 'sustainability', label: 'Sustainability', description: 'Long term governance, resource management, policy' },
} as const;

export type TeitasPillarKey = keyof typeof TEITAS_PILLARS;

// ── COMMUNICATION PHASES ─────────────────────────────────────────────────────

export const COMMUNICATION_PHASES = {
    1: { phase: 1 as const, key: 'awareness',           label: 'Phase 1: Awareness',              timeline: 'Years 1 to 2',  color: '#3B82F6' },
    2: { phase: 2 as const, key: 'education_outreach',   label: 'Phase 2: Education & Outreach',   timeline: 'Years 2 to 7',  color: '#059669' },
    3: { phase: 3 as const, key: 'long_term_support',    label: 'Phase 3: Long Term Support',      timeline: 'Year 5+',    color: '#D97706' },
} as const;
