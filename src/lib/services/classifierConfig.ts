/**
 * ── CLASSIFIER CONFIG ────────────────────────────────────────────────────────
 * Archetype definitions, dimensional weights, and strategy rule mappings.
 *
 * DESIGN PHILOSOPHY:
 * - Archetypes are NOT labels assigned to a country. They are "best-fit"
 *   communication strategy profiles derived from multiple weighted dimensions.
 * - A country can have affinity to MULTIPLE archetypes: the classifier returns
 *   a primary archetype plus secondary affinities, making the classification
 *   transparent and nuanced rather than reductive.
 * - Every classification comes with a machine-generated rationale explaining
 *   WHY each dimension contributed to the final archetype selection.
 * - Manual overrides are supported at the data layer, never baked into the rules.
 *
 * REFERENCE: Strategy Matrix VL 4.19.xlsx → translated into dimensional logic,
 * not mechanically mapped to rigid country boxes.
 */

// ── CLASSIFICATION DIMENSIONS ────────────────────────────────────────────────
// Each country is scored on 7 orthogonal dimensions, each 0–100.

export interface DimensionScores {
    digital_maturity: number;         // Internet penetration + mobile + platform presence
    media_freedom: number;            // RSF press freedom + media pluralism indicators
    institutional_trust: number;      // Government + science + media trust composite
    space_ecosystem_maturity: number; // Agency presence + capability tier + achievement depth
    demographic_youth_index: number;  // Weighted young population share (inversely from median age)
    language_complexity: number;      // Language count × script diversity × localization cost proxy
    economic_capacity: number;        // GDP per capita scaled to GNI tier brackets
}

export const DIMENSION_LABELS: Record<keyof DimensionScores, string> = {
    digital_maturity:         'Digital Maturity',
    media_freedom:            'Media Freedom',
    institutional_trust:      'Institutional Trust',
    space_ecosystem_maturity: 'Space Ecosystem Maturity',
    demographic_youth_index:  'Demographic Youth Index',
    language_complexity:      'Language Complexity',
    economic_capacity:        'Economic Capacity',
};

// ── ARCHETYPE DEFINITIONS ────────────────────────────────────────────────────
// Each archetype is defined by an IDEAL dimensional profile (the "prototype").
// Countries are classified by measuring distance to each prototype.
// This allows soft matching — no country is forced into a box.

export interface ArchetypeDefinition {
    key: string;
    label: string;
    shortDescription: string;
    strategicImplication: string;

    /** Ideal dimensional profile (0–100 per dimension) */
    prototype: DimensionScores;

    /** Weights: how much each dimension matters for THIS archetype (0–1) */
    weights: Record<keyof DimensionScores, number>;

    /** Default strategy guidance derived from this archetype */
    defaultStrategy: {
        primaryChannels: string[];
        secondaryChannels: string[];
        trustedMessengers: string[];
        localizationDepth: 'minimal' | 'standard' | 'deep' | 'intensive';
        phaseEntry: 1 | 2 | 3;
        keyRisks: string[];
        keyOpportunities: string[];
    };
}

export const ARCHETYPES: Record<string, ArchetypeDefinition> = {

    global_space_leader: {
        key: 'global_space_leader',
        label: 'Global Space Leader',
        shortDescription: 'Mature space ecosystem with established agencies, active private sector, and high public awareness.',
        strategicImplication: 'Focus on accountability narratives, sustainable exploration framing, and cross-sector coordination rather than awareness-building.',
        prototype: { digital_maturity: 90, media_freedom: 75, institutional_trust: 65, space_ecosystem_maturity: 95, demographic_youth_index: 35, language_complexity: 25, economic_capacity: 90 },
        weights: { digital_maturity: 0.5, media_freedom: 0.6, institutional_trust: 0.7, space_ecosystem_maturity: 1.0, demographic_youth_index: 0.2, language_complexity: 0.1, economic_capacity: 0.8 },
        defaultStrategy: {
            primaryChannels: ['LinkedIn', 'YouTube long-form', 'podcasts', 'professional conferences'],
            secondaryChannels: ['Instagram', 'X/Twitter', 'streaming documentaries'],
            trustedMessengers: ['Space agency leadership', 'astronauts', 'science communicators', 'industry CEOs'],
            localizationDepth: 'minimal',
            phaseEntry: 2,
            keyRisks: ['Space fatigue in public discourse', 'politicisation of exploration budgets', 'corporate greenwashing/spacewashing'],
            keyOpportunities: ['Activate existing Champion base (SKM Box 9)', 'ESG integration', 'STEM pipeline reinforcement'],
        },
    },

    institutional_builder: {
        key: 'institutional_builder',
        label: 'Institutional Builder',
        shortDescription: 'Emerging national space programme with growing government commitment but limited public awareness.',
        strategicImplication: 'Support institutional credibility-building. Connect space investment to national development priorities. Build internal government champions before public campaigns.',
        prototype: { digital_maturity: 60, media_freedom: 50, institutional_trust: 55, space_ecosystem_maturity: 50, demographic_youth_index: 55, language_complexity: 45, economic_capacity: 55 },
        weights: { digital_maturity: 0.4, media_freedom: 0.5, institutional_trust: 0.8, space_ecosystem_maturity: 0.9, demographic_youth_index: 0.3, language_complexity: 0.3, economic_capacity: 0.6 },
        defaultStrategy: {
            primaryChannels: ['Government media', 'national broadcast TV', 'policy briefings'],
            secondaryChannels: ['LinkedIn', 'university channels', 'industry events'],
            trustedMessengers: ['Government ministers', 'national agency directors', 'university professors', 'diaspora scientists'],
            localizationDepth: 'standard',
            phaseEntry: 1,
            keyRisks: ['Perception of space as luxury vs. development priorities', 'brain drain of trained talent', 'institutional fragility in early-stage agencies'],
            keyOpportunities: ['National pride narratives', 'Satellite data for agriculture/disaster management', 'UNOOSA capacity-building partnerships'],
        },
    },

    digital_emerging_ecosystem: {
        key: 'digital_emerging_ecosystem',
        label: 'Digitally Connected Emerging Ecosystem',
        shortDescription: 'High mobile/internet penetration in a developing economy with young, digitally native population.',
        strategicImplication: 'Leverage mobile-first, social-first strategies. Youth engagement is the primary pathway. Low cost-per-reach via digital channels.',
        prototype: { digital_maturity: 70, media_freedom: 55, institutional_trust: 40, space_ecosystem_maturity: 30, demographic_youth_index: 75, language_complexity: 50, economic_capacity: 35 },
        weights: { digital_maturity: 1.0, media_freedom: 0.4, institutional_trust: 0.5, space_ecosystem_maturity: 0.3, demographic_youth_index: 0.9, language_complexity: 0.4, economic_capacity: 0.3 },
        defaultStrategy: {
            primaryChannels: ['TikTok', 'Instagram Reels', 'YouTube Shorts', 'WhatsApp groups'],
            secondaryChannels: ['Facebook', 'local FM radio', 'community events'],
            trustedMessengers: ['STEM influencers', 'local tech entrepreneurs', 'university student leaders', 'diaspora voices'],
            localizationDepth: 'deep',
            phaseEntry: 1,
            keyRisks: ['Digital divide between urban and rural', 'misinformation spread velocity', 'short attention spans for complex narratives'],
            keyOpportunities: ['Viral potential', 'STEM job creation narratives', 'gamification of space education', 'hackathon/innovation culture'],
        },
    },

    state_led_high_control: {
        key: 'state_led_high_control',
        label: 'State-Led High-Control Environment',
        shortDescription: 'Significant digital infrastructure but restricted media freedom and state-dominated narrative channels.',
        strategicImplication: 'Work within state structures, not around them. Identify reformist champions inside government. Avoid confrontational messaging. Prioritise technical cooperation over advocacy.',
        prototype: { digital_maturity: 70, media_freedom: 20, institutional_trust: 50, space_ecosystem_maturity: 55, demographic_youth_index: 45, language_complexity: 30, economic_capacity: 60 },
        weights: { digital_maturity: 0.5, media_freedom: 1.0, institutional_trust: 0.6, space_ecosystem_maturity: 0.5, demographic_youth_index: 0.3, language_complexity: 0.2, economic_capacity: 0.4 },
        defaultStrategy: {
            primaryChannels: ['State broadcast TV', 'government press offices', 'bilateral diplomatic channels'],
            secondaryChannels: ['Approved social media platforms', 'academic journals', 'trade exhibitions'],
            trustedMessengers: ['Government-affiliated scientists', 'state media anchors', 'diplomatic envoys', 'technical cooperation officers'],
            localizationDepth: 'deep',
            phaseEntry: 1,
            keyRisks: ['Message censorship or distortion', 'association with regime legitimisation', 'VPN-dependent audiences unreachable', 'sudden policy reversals'],
            keyOpportunities: ['State funding for space can be substantial', 'technical talent pools exist', 'bilateral agreements as trust framework'],
        },
    },

    trust_fragile_opportunity: {
        key: 'trust_fragile_opportunity',
        label: 'Public-Trust Fragile Opportunity Market',
        shortDescription: 'Population with low institutional trust and potential science skepticism, but underlying interest and connectivity.',
        strategicImplication: 'Trust-building before education. Community-led, grassroots-first approach. Avoid top-down government messaging. Invest in local trusted voices.',
        prototype: { digital_maturity: 55, media_freedom: 45, institutional_trust: 25, space_ecosystem_maturity: 25, demographic_youth_index: 60, language_complexity: 55, economic_capacity: 30 },
        weights: { digital_maturity: 0.4, media_freedom: 0.5, institutional_trust: 1.0, space_ecosystem_maturity: 0.2, demographic_youth_index: 0.5, language_complexity: 0.4, economic_capacity: 0.3 },
        defaultStrategy: {
            primaryChannels: ['Community radio', 'local NGO networks', 'religious/community leaders', 'WhatsApp/Telegram groups'],
            secondaryChannels: ['Local FM radio', 'community events', 'mobile messaging'],
            trustedMessengers: ['Community leaders', 'religious authorities', 'local doctors/teachers', 'NGO field workers', 'diaspora community members'],
            localizationDepth: 'intensive',
            phaseEntry: 1,
            keyRisks: ['Anti-government sentiment transferring to pro-space messaging', 'conspiracy theory penetration', 'historical exploitation narratives blocking engagement'],
            keyOpportunities: ['Grassroots ownership of space narratives', 'satellite data for immediate community needs (water, crops, weather)', 'trust-building creates durable long-term advocates'],
        },
    },

    low_infrastructure_partnership: {
        key: 'low_infrastructure_partnership',
        label: 'Low-Infrastructure Partnership Market',
        shortDescription: 'Low connectivity, limited media infrastructure, but open society with potential for international partnership-led engagement.',
        strategicImplication: 'International partners (UNOOSA, NGOs) must lead. Offline-first strategies. Radio and community events dominate. Long time horizons.',
        prototype: { digital_maturity: 20, media_freedom: 55, institutional_trust: 40, space_ecosystem_maturity: 10, demographic_youth_index: 80, language_complexity: 70, economic_capacity: 15 },
        weights: { digital_maturity: 1.0, media_freedom: 0.3, institutional_trust: 0.4, space_ecosystem_maturity: 0.6, demographic_youth_index: 0.5, language_complexity: 0.7, economic_capacity: 0.8 },
        defaultStrategy: {
            primaryChannels: ['Community radio', 'in-person workshops', 'school programmes', 'NGO field networks'],
            secondaryChannels: ['SMS/USSD messaging', 'local newspapers', 'religious institutions'],
            trustedMessengers: ['International development workers', 'local teachers', 'community elders', 'religious leaders', 'UNOOSA representatives'],
            localizationDepth: 'intensive',
            phaseEntry: 1,
            keyRisks: ['Extremely limited reach capacity', 'competing development priorities', 'infrastructure dependency for any digital component'],
            keyOpportunities: ['Clean-slate messaging (no entrenched opposition)', 'space-for-development framing resonates strongly', 'youth bulge = long-term constituency'],
        },
    },

    education_first_entry: {
        key: 'education_first_entry',
        label: 'Education-First Entry Market',
        shortDescription: 'Moderate connectivity with growing education sector and institutional interest in STEM, but no established space narrative.',
        strategicImplication: 'Lead with education: school curricula, university partnerships, teacher training. Build the knowledge base before attempting opinion-shifting.',
        prototype: { digital_maturity: 50, media_freedom: 50, institutional_trust: 50, space_ecosystem_maturity: 20, demographic_youth_index: 65, language_complexity: 45, economic_capacity: 40 },
        weights: { digital_maturity: 0.5, media_freedom: 0.3, institutional_trust: 0.5, space_ecosystem_maturity: 0.8, demographic_youth_index: 0.7, language_complexity: 0.4, economic_capacity: 0.4 },
        defaultStrategy: {
            primaryChannels: ['School curricula', 'university partnerships', 'science fairs', 'educational YouTube'],
            secondaryChannels: ['Local broadcast TV', 'social media (Instagram, TikTok)', 'community events'],
            trustedMessengers: ['Teachers', 'university professors', 'local STEM role models', 'returning diaspora scientists'],
            localizationDepth: 'deep',
            phaseEntry: 1,
            keyRisks: ['Competing educational priorities', 'brain drain after STEM education', 'limited funding for space-specific curricula'],
            keyOpportunities: ['Young population hungry for STEM content', 'space as aspirational career path', 'satellite data in geography/climate curricula'],
        },
    },

    diaspora_leverage: {
        key: 'diaspora_leverage',
        label: 'Diaspora-Leverage Market',
        shortDescription: 'Significant diaspora population in space-leading countries can act as bridge for knowledge transfer and narrative legitimacy.',
        strategicImplication: 'Engage diaspora professionals in space-adjacent fields to build credibility bridges. Diaspora voices bypass institutional trust deficits.',
        prototype: { digital_maturity: 45, media_freedom: 40, institutional_trust: 30, space_ecosystem_maturity: 15, demographic_youth_index: 70, language_complexity: 60, economic_capacity: 25 },
        weights: { digital_maturity: 0.4, media_freedom: 0.4, institutional_trust: 0.7, space_ecosystem_maturity: 0.5, demographic_youth_index: 0.5, language_complexity: 0.8, economic_capacity: 0.6 },
        defaultStrategy: {
            primaryChannels: ['Diaspora professional networks', 'LinkedIn', 'community media in host countries', 'bilingual social media'],
            secondaryChannels: ['Remittance platforms (messaging)', 'home-country FM radio', 'hometown associations'],
            trustedMessengers: ['Diaspora scientists/engineers', 'successful emigrant entrepreneurs', 'dual-nationality academics', 'community association leaders'],
            localizationDepth: 'intensive',
            phaseEntry: 1,
            keyRisks: ['Diaspora may be disconnected from current home-country reality', 'perception of foreign interference', 'language drift across generations'],
            keyOpportunities: ['Cost-effective messenger pool already embedded in Tier 1 countries', 'bilingual content creation capacity', 'existing trust relationships'],
        },
    },
};

export const ARCHETYPE_KEYS = Object.keys(ARCHETYPES);

// ── TIER-TO-ARCHETYPE AFFINITY BOOSTS ────────────────────────────────────────
// Certain archetypes are naturally more likely in certain tiers.
// These are soft boosts (±points), not hard filters.

export const TIER_AFFINITY_BOOSTS: Record<number, Record<string, number>> = {
    1: { global_space_leader: 15, institutional_builder: 5 },
    2: { institutional_builder: 10, digital_emerging_ecosystem: 5, state_led_high_control: 5 },
    3: { digital_emerging_ecosystem: 10, education_first_entry: 10, trust_fragile_opportunity: 5 },
    4: { low_infrastructure_partnership: 15, education_first_entry: 10, diaspora_leverage: 10, trust_fragile_opportunity: 5 },
};

// ── RATIONALE TEMPLATES ──────────────────────────────────────────────────────
// Human-readable explanation fragments used by the classifier.

export const RATIONALE_TEMPLATES = {
    digital_high: (score: number) => `High digital maturity (${score}/100) enables digital-first communication strategies.`,
    digital_low: (score: number) => `Low digital maturity (${score}/100) necessitates offline-first and radio-dominant strategies.`,
    media_free: (score: number) => `Free media environment (${score}/100) allows open multi-channel campaigning.`,
    media_restricted: (score: number) => `Restricted media environment (${score}/100) constrains messaging to state-aligned channels.`,
    trust_high: (score: number) => `High institutional trust (${score}/100) means government and agency messaging has credibility.`,
    trust_low: (score: number) => `Low institutional trust (${score}/100) requires community-led, grassroots trust-building before institutional messaging.`,
    space_mature: (score: number) => `Mature space ecosystem (${score}/100) with established agency and public awareness.`,
    space_nascent: (score: number) => `Nascent space ecosystem (${score}/100) — awareness-building and education must precede advocacy.`,
    youth_high: (score: number) => `High youth index (${score}/100) — mobile-first, short-form video, and social media are primary reach channels.`,
    youth_low: (score: number) => `Aging demographic (${score}/100) — traditional media (TV, radio, print) retain strong reach.`,
    language_complex: (score: number) => `High language complexity (${score}/100) demands intensive localisation across multiple languages/scripts.`,
    language_simple: (score: number) => `Low language complexity (${score}/100) enables efficient single-language or bilingual campaigns.`,
    econ_high: (score: number) => `Strong economic capacity (${score}/100) supports self-funded space initiatives and private sector engagement.`,
    econ_low: (score: number) => `Limited economic capacity (${score}/100) — international partnership and development-framing essential.`,
    tier_boost: (tier: number, archetype: string) => `Tier ${tier} structural profile aligns with ${ARCHETYPES[archetype]?.label || archetype} archetype.`,
};
