// ── STAKEHOLDER INTELLIGENCE TYPES ───────────────────────────────────────────
// Additive layer — does NOT modify existing CountryMinimumProfile contract.
// Loaded independently via stakeholderResolver.ts (same pattern as temporalTrends.ts).

import type { ConfidenceLevel } from './dossierTypes';

// ── TIER CLASSIFICATION (Space Capability-based) ────────────
export type CountryTier = 1 | 2 | 3 | 4 | 5;

export const TIER_LABELS: Record<CountryTier, string> = {
    1: 'Leading Capability',
    2: 'Advanced Capability',
    3: 'Emerging Capability',
    4: 'Nascent Capability',
    5: 'Minimal / No Agency',
};

// ── SKM MATRIX (Stakeholder Knowledge-Position Matrix) ───────────────────────
// 3×3 grid: Knowledge (low/med/high) × Stance (against/neutral/for)
export const SKM_BOX_LABELS: Record<number, { name: string; description: string }> = {
    1: { name: 'Opponent',   description: 'Low knowledge / Against — Requires trust-building before education' },
    2: { name: 'Unaware',    description: 'Low knowledge / Neutral — Largest global segment; greatest opportunity' },
    3: { name: 'Believer',   description: 'Low knowledge / For — Needs educational reinforcement' },
    4: { name: 'Skeptic',    description: 'Medium knowledge / Against — Requires diplomatic evidence-based engagement' },
    5: { name: 'Undecided',  description: 'Medium knowledge / Neutral — Critical swing segment' },
    6: { name: 'Enthusiast', description: 'Medium knowledge / For — Primary pipeline to Champion' },
    7: { name: 'Critic',     description: 'High knowledge / Against — Must be engaged through dialogue, not dismissed' },
    8: { name: 'Academic',   description: 'High knowledge / Neutral — Activation requires demonstrating expertise matters' },
    9: { name: 'Champion',   description: 'High knowledge / For — Ultimate target — each person here is a multiplier' },
};

// ── AGE COHORTS ──────────────────────────────────────────────────────────────
export type AgeCohort = 'A' | 'B' | 'C';

export const COHORT_LABELS: Record<AgeCohort, { range: string; label: string; channels: string }> = {
    A: { range: '1–18',  label: 'Formative Generation',  channels: 'TikTok, Instagram Reels, YouTube Shorts, gaming, school curricula' },
    B: { range: '19–50', label: 'Active Public',          channels: 'Podcasts, LinkedIn, X/Twitter, YouTube, news apps, professional networks' },
    C: { range: '51+',   label: 'Legacy Generation',      channels: 'Television, radio, print newspapers, Facebook, email newsletters' },
};

// ── TEITAS PILLARS ───────────────────────────────────────────────────────────
export type TeitasPillar = 'Tangible' | 'Equity' | 'Transparency' | 'Inclusion' | 'Accountability' | 'Sustainability';

// ── STAKEHOLDER ACTOR ────────────────────────────────────────────────────────
export type StakeholderType =
    | 'government'
    | 'space_agency'
    | 'ngo'
    | 'private_sector'
    | 'academia'
    | 'international_institution'
    | 'investor';

export interface StakeholderActor {
    name: string;
    type: StakeholderType;
    relevance: 'primary' | 'secondary';
    engagement_phase: 1 | 2 | 3;
    skm_box_primary?: number;            // 1-9
    media_channels?: string[];
    note?: string;
}

// ── COUNTRY ARCHETYPE ────────────────────────────────────────────────────────
export interface CountryArchetype {
    tier: CountryTier;
    tier_label: string;
    gni_bracket: string;
    skm_distribution: {
        opponents_pct: number;           // Box 1+4+7
        neutral_pct: number;             // Box 2+5+8
        supporters_pct: number;          // Box 3+6+9
    };
    dominant_cohort: AgeCohort;
    teitas_priority: TeitasPillar[];
}

// ── APPLICABLE STRATEGY (filtered from Excel matrix) ─────────────────────────
export interface ApplicableStrategy {
    phase: string;
    stakeholder: string;
    tool: string;
    timeline: string;
    benefit: string;
    skm_boxes: number[];
    media: string;
}

// ── FULL STAKEHOLDER SECTION (per country) ───────────────────────────────────
export interface StakeholderProfile {
    archetype: CountryArchetype;
    actors: StakeholderActor[];
    applicable_strategies: ApplicableStrategy[];
    confidence: ConfidenceLevel;
}
