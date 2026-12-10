import { buildFallbackProfile } from './dossierDefaults';
import type { CountryMinimumProfile } from './dossierTypes';
import { generateAlgorithmicChannelSuitability } from './channelSuitabilityModel';

import globalDB from './database/audited_dump.json';

// Serve the compiled, audited Database instead of individual modular files
export const ALL_PROFILES: Record<string, CountryMinimumProfile> = globalDB as any;

/**
 * Resolve a country dossier by ISO3 code.
 * Always returns a non-empty profile, never null.
 * When no specific profile exists, returns the regional default.
 */
export function resolveCountryDossier(iso3: string): CountryMinimumProfile & { _is_specific: boolean } {
    const upper = iso3.toUpperCase();
    const specific = ALL_PROFILES[upper];

    let baseProfile: CountryMinimumProfile;
    let isSpecific = false;

    if (specific) {
        baseProfile = { ...specific };
        isSpecific = true;
    } else {
        baseProfile = { ...buildFallbackProfile(upper) };
    }

    // Always inject algorithmic channel suitability if missing or low confidence
    if (!baseProfile.channel_suitability) {
        baseProfile.channel_suitability = generateAlgorithmicChannelSuitability(baseProfile);
    }

    // Normalize key_missions: a few countries store it as a string, not an array. Coerce here
    // (without mutating the shared source) so every consumer can safely treat it as an array.
    const sc = baseProfile.space_capability as any;
    if (sc) {
        const normalized = { ...sc };
        if (!Array.isArray(normalized.key_missions)) normalized.key_missions = normalized.key_missions ? [normalized.key_missions] : [];
        // Treat sentinel values ("None", "N/A", empty) as no agency, so consumers never print
        // "None provides the institutional anchor" or "est. None".
        if (typeof normalized.agency_name === 'string' && /^(none|n\/?a|unknown|tbd|)$/i.test(normalized.agency_name.trim())) {
            normalized.agency_name = null;
        }
        baseProfile.space_capability = normalized;
    }

    return { ...baseProfile, _is_specific: isSpecific };
}

export type { CountryMinimumProfile };
