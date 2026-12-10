/**
 * ── STAKEHOLDER–STRATEGY BRIDGE ──────────────────────────────────────────────
 * Connects the Stakeholder directory with the Communication Strategy layer.
 *
 * This bridge answers:
 * - Which stakeholders are most relevant to the recommended strategy?
 * - Which named actors should be surfaced as trusted messengers?
 * - Which actors should appear in the executive report?
 *
 * DESIGN:
 * - Stakeholders tab remains SEPARATE and independent
 * - This bridge is used by COMMUNICATIONS and PrintBrief to PULL top actors
 * - Relevance is scored based on stakeholder type alignment with strategy
 */

import stakeholderDB from '@/lib/database/stakeholders.json';

interface StakeholderRecord {
    id: string;
    country_iso3: string;
    name: string;
    stakeholder_type: string;
    subtype?: string;
    description_short?: string;
    official_website?: string;
    priority_score: number;
    relevance_score: number;
    public_visibility_score: number;
    confidence_score: number;
    verification_status: string;
    url_check?: string;
    engagement_phase?: number;
    notes?: string;
    active_status: boolean;
}

export interface StrategicActor {
    id: string;
    name: string;
    type: string;
    subtype?: string;
    description: string;
    website?: string;
    strategic_role: string;      // Why this actor matters for the strategy
    relevance_to_strategy: number; // 0-100 score
    verification_status: string;
    confidence: number;
}

// Stakeholder type priority by archetype affinity
const ARCHETYPE_STAKEHOLDER_PRIORITY: Record<string, string[]> = {
    global_space_leader: ['space_agency', 'private_company', 'academia', 'government'],
    institutional_builder: ['government', 'space_agency', 'international_institution', 'academia'],
    digital_emerging_ecosystem: ['private_company', 'academia', 'ngo', 'government'],
    state_led_high_control: ['government', 'space_agency', 'academia', 'international_institution'],
    trust_fragile_opportunity: ['ngo', 'academia', 'international_institution', 'government'],
    low_infrastructure_partnership: ['international_institution', 'ngo', 'government', 'academia'],
    education_first_entry: ['academia', 'government', 'ngo', 'international_institution'],
    diaspora_leverage: ['academia', 'ngo', 'international_institution', 'private_company'],
};

// Strategic role generator based on stakeholder type
function deriveStrategicRole(type: string, archetypeKey: string): string {
    const roles: Record<string, Record<string, string>> = {
        government: {
            default: 'Policy enabler and institutional messenger for space communication strategy',
            global_space_leader: 'Budget authority and policy advocate for space programme accountability',
            trust_fragile_opportunity: 'Potential messenger if institutional trust is sufficient; otherwise secondary',
        },
        space_agency: {
            default: 'Primary technical credibility source for space communication',
            global_space_leader: 'Lead institutional voice with direct mission authority',
            institutional_builder: 'Emerging institutional voice building national credibility',
        },
        private_company: {
            default: 'Commercial sector partner for demonstrating tangible space economy benefits',
            global_space_leader: 'Major employer and innovation driver with public visibility',
            digital_emerging_ecosystem: 'Tech sector bridge connecting digital audiences to space narrative',
        },
        academia: {
            default: 'Knowledge authority and STEM pipeline contributor',
            education_first_entry: 'Primary entry point for space education and curriculum development',
            trust_fragile_opportunity: 'Trusted knowledge voice when institutional channels lack credibility',
        },
        international_institution: {
            default: 'Neutral convener ensuring equitable access to space narrative',
            low_infrastructure_partnership: 'Essential partner providing infrastructure and credibility for engagement',
        },
        ngo: {
            default: 'Community-level trusted voice for grassroots engagement',
            trust_fragile_opportunity: 'Primary trusted messenger in low-trust environments',
            low_infrastructure_partnership: 'Field network for reaching communities beyond digital channels',
        },
        investor: {
            default: 'Financial accountability partner and ESG reporting contributor',
        },
    };

    const typeRoles = roles[type] || {};
    return typeRoles[archetypeKey] || typeRoles.default || 'Relevant stakeholder for communication strategy activation';
}

/**
 * Returns the top strategic actors for a country, sorted by relevance
 * to the current communication strategy.
 */
export function getTopStrategicActors(
    iso3: string,
    archetypeKey: string,
    maxCount: number = 5,
): StrategicActor[] {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const all = stakeholderDB as Record<string, any>;
    const stakeholders: StakeholderRecord[] = Object.values(all)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .filter((s: any) => typeof s === 'object' && s.country_iso3 === iso3 && s.active_status !== false)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .sort((a: any, b: any) => (b.priority_score || 0) - (a.priority_score || 0)) as StakeholderRecord[];

    if (stakeholders.length === 0) return [];

    // Get priority order for this archetype
    const priorityOrder = ARCHETYPE_STAKEHOLDER_PRIORITY[archetypeKey] ||
        ['government', 'space_agency', 'academia', 'private_company', 'ngo', 'international_institution'];

    // Score each stakeholder's relevance to the strategy
    const scored = stakeholders.map(s => {
        const typeIndex = priorityOrder.indexOf(s.stakeholder_type);
        const typePriority = typeIndex >= 0 ? (100 - typeIndex * 15) : 20;
        const relevance = Math.round(
            typePriority * 0.4 +
            (s.priority_score || 50) * 0.3 +
            (s.relevance_score || 50) * 0.2 +
            (s.public_visibility_score || 50) * 0.1
        );

        return {
            id: s.id,
            name: s.name,
            type: s.stakeholder_type,
            subtype: s.subtype,
            description: s.description_short || '',
            website: s.official_website,
            strategic_role: deriveStrategicRole(s.stakeholder_type, archetypeKey),
            relevance_to_strategy: Math.min(100, relevance),
            // Only an official site that answered the automated check counts as verified.
            verification_status: s.url_check === 'live' ? 'verified' : 'unverified',
            confidence: s.confidence_score || 0,
        };
    });

    // Sort by strategy relevance, take top N
    scored.sort((a, b) => b.relevance_to_strategy - a.relevance_to_strategy);
    return scored.slice(0, maxCount);
}

/**
 * Returns true if a stakeholder type is in the top-priority list
 * for the given archetype. Used by StakeholderTab to show relevance indicators.
 */
export function isStrategyRelevantType(
    stakeholderType: string,
    archetypeKey: string,
): boolean {
    const priority = ARCHETYPE_STAKEHOLDER_PRIORITY[archetypeKey] || [];
    return priority.slice(0, 3).includes(stakeholderType);
}
