/**
 * data-pipeline.ts
 * Type definitions for processed country dossier data flowing through the platform.
 * This module was previously missing — creating it as a type-only module
 * to satisfy imports in CampaignDrawer and PrintBrief.
 */

export interface ProcessedDossier {
    /** ISO 3166-1 alpha-3 code */
    iso_code?: string;
    /** Display name */
    name?: string;
    /** Clicked name from UI selection */
    _clickedName?: string;
    /** Metadata from GeoJSON feature properties */
    meta?: {
        name?: string;
        ISO_A2?: string;
        ISO_A3?: string;
        [key: string]: unknown;
    };
    /** Population data */
    population?: number | { total?: number; median_age?: number; [key: string]: unknown };
    /** GDP per capita (current USD) */
    gdp_per_capita?: number;
    /** Internet access data */
    internet?: { users_pct?: number; [key: string]: unknown };
    /** Demographics */
    demographics?: {
        age_profile_note?: string;
        education_note?: string;
        [key: string]: unknown;
    };
    /** Trust indicators */
    trust?: {
        science_trust?: string;
        note?: string;
        [key: string]: unknown;
    };
    /** Space capability assessment */
    space_capability?: {
        capability_tier?: string;
        agency_name?: string;
        satellite_user?: boolean;
        key_missions?: string[];
        note?: string;
        [key: string]: unknown;
    };
    /** Communication environment */
    communication_environment?: {
        press_freedom_score?: number;
        press_freedom_tier?: string;
        [key: string]: unknown;
    };
    /** Channel suitability scores */
    channel_suitability?: Record<string, string>;
    /** Language data */
    languages?: {
        official?: string[];
        diversity_note?: string;
        [key: string]: unknown;
    };
    /** Community data */
    communities?: {
        summary?: string;
        minorities_note?: string;
        indigenous_note?: string;
        [key: string]: unknown;
    };
    /** Space cultural context */
    space_culture?: {
        summary?: string;
        cultural_note?: string;
        [key: string]: unknown;
    };
    /** Risk assessment */
    risks?: {
        key_risks?: string[];
        local_validation_needed?: string[];
        [key: string]: unknown;
    };
    /** Catch-all for extended fields */
    [key: string]: unknown;
}
