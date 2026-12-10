/**
 * Stakeholder data resolver.
 * Same architectural pattern as temporalTrends.ts — loads from static JSON, returns typed data.
 * Independent from dossierResolver to avoid coupling.
 */

import stakeholderDump from './database/stakeholder_dump.json';
import type { StakeholderProfile } from './stakeholderTypes';

const DB: Record<string, StakeholderProfile> = stakeholderDump as any;

/**
 * Returns the full stakeholder profile for a given ISO3 code.
 * Returns null if no data exists (should not happen — 208 countries compiled).
 */
export function getStakeholderProfile(iso3: string): StakeholderProfile | null {
    return DB[iso3.toUpperCase()] || null;
}

/**
 * Returns just the country archetype for lightweight display (e.g. Communications badge).
 */
export function getCountryArchetype(iso3: string): StakeholderProfile['archetype'] | null {
    const profile = DB[iso3.toUpperCase()];
    return profile?.archetype || null;
}
