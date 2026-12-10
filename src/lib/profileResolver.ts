/**
 * profileResolver.ts
 * Loads country communication profiles from country_comm_profiles.json.
 * This reads the output of the v2 classifier — richer than the old stakeholderResolver.
 */

import profileDB from '@/lib/database/country_comm_profiles.json';

// Output shape of the v2 country classifier (country_comm_profiles.json records).
export interface ClassifiedProfile {
    tier: number;
    tier_label: string;
    archetype_key: string;
    archetype_label: string;
    archetype_description: string;
    archetype_strategic_implication: string;
    fit_score: number;
    affinities: { key: string; label: string; fitScore: number }[];
    dimensions: Record<string, number>;
    strategy: {
        primary_channels: string[];
        secondary_channels: string[];
        trusted_messengers: string[];
        localization_depth: string;
        phase_entry: number;
        risk_notes: string[];
        opportunity_notes: string[];
    };
    rationale: string[];
    environment_summary: string;
    confidence_score: number;
    methodology_version: string;
}

const db = profileDB as Record<string, any>;

export function getClassifiedProfile(iso3: string): ClassifiedProfile | null {
    const record = db[iso3];
    if (!record || typeof record !== 'object' || !record.archetype_key) return null;
    return record as ClassifiedProfile;
}
