// ── CORE TYPES ────────────────────────────────────────────────────────────────
export type EvidenceQuality =
    | 'official_data'      // World Bank, ITU, Census, UNOOSA
    | 'official_law'       // Constitutional/legislative text
    | 'harmonized_census'  // Harmonized multi-country census data
    | 'survey_evidence'    // Cross-national or country survey (Pew, Wellcome, WVS)
    | 'regional_survey'    // Regional barometer (Afrobarometer, Latinobarómetro, etc.)
    | 'curated_directory'  // MRG, UNESCO WAL directory
    | 'structural_proxy'   // Model output derived from structural indicators
    | 'rule_based'         // Rule-based estimate, documented logic
    | 'curated_note';      // Expert note, no direct primary source

// 4-level confidence: replaces old high/medium/low with clearer labels
export type ConfidenceLevel = 'high' | 'moderate' | 'limited' | 'exploratory';

export interface DossierSource {
    title: string;
    publisher: string;
    year: number | string;
    url?: string;
    tier: 1 | 2 | 3 | 4;      // 1 = global official, 2 = regional official/survey, 3 = curated, 4 = inferred
    quality: EvidenceQuality;
    supports: string;           // what specific claim this source backs
}

// ── SECTION 1: POPULATION ────────────────────────────────────────────────────
export interface PopulationSection {
    total: number | null;
    year: number;
    source: DossierSource;
    urbanization_pct?: number;
    youth_share_pct?: number;      // % under 25
    median_age?: number;
    note?: string;
    confidence: ConfidenceLevel;
}

// ── SECTION 2: LANGUAGES ─────────────────────────────────────────────────────
export interface LanguagesSection {
    official: string[];
    major_spoken: string[];
    diversity_note: string;
    delivery_complexity: 'low' | 'medium' | 'high' | 'very_high';  // for channel planning
    source_type: EvidenceQuality;
    source: DossierSource;
    coverage_note?: string;
    confidence: ConfidenceLevel;
}

// ── SECTION 3: COMMUNITIES ───────────────────────────────────────────────────
export interface CommunitiesSection {
    indigenous_note?: string;
    minorities_note?: string;
    census_categories_note?: string;
    data_quality: 'strong' | 'partial' | 'limited';
    source_type: EvidenceQuality;
    sources: DossierSource[];
    summary: string;
    confidence: ConfidenceLevel;
}

// ── SECTION 4: INTERNET ──────────────────────────────────────────────────────
export interface InternetSection {
    users_pct: number | null;
    year: number;
    source: DossierSource;
    mobile_note?: string;
    urban_rural_note?: string;
    broadband_note?: string;
    confidence: ConfidenceLevel;
}

// ── SECTION 5: SPACE CULTURE ─────────────────────────────────────────────────
export interface SpaceCultureSection {
    institutional_note?: string;
    historical_note?: string;
    cultural_note?: string;
    contemporary_note?: string;
    minority_contributions_note?: string;
    source_type: EvidenceQuality;
    sources: DossierSource[];
    summary: string;
    confidence: ConfidenceLevel;
}

// ── SECTION 6: TRUST & PUBLIC CONTEXT ────────────────────────────────────────
export interface TrustSection {
    institutional_trust: 'high' | 'moderate' | 'low' | 'unknown';
    science_trust: 'high' | 'moderate' | 'low' | 'unknown';
    media_trust: 'high' | 'moderate' | 'low' | 'unknown';
    key_findings: string[];       // 2–4 concrete survey findings
    survey_source?: DossierSource;
    implications_note: string;    // what this means for space communication
    confidence: ConfidenceLevel;
}

// ── SECTION 7: SPACE SUPPORT ─────────────────────────────────────────────────
export type SpaceSupportEvidenceTier =
    | 'direct_country_survey'     // Country-specific public opinion survey on space
    | 'macro_regional_survey'     // Multi-country survey covering the region
    | 'academic_comparable'       // Academic study on space attitudes
    | 'structural_proxy'          // Estimated from structural indicators
    | 'insufficient_evidence';    // No usable data

export interface SpaceSupportSection {
    evidence_tier: SpaceSupportEvidenceTier;
    support_level_estimate?: 'high' | 'moderate' | 'low' | 'unknown';
    survey_headline?: string;     // Top direct finding if available
    proxy_note?: string;          // Explanation if evidence_tier is proxy/insufficient
    communication_implication: string;  // What this means for how to frame messaging
    sources: DossierSource[];
    confidence: ConfidenceLevel;
}

// ── SECTION 8: SPACE CAPABILITY ──────────────────────────────────────────────
export type SpaceCapabilityTier = 'tier1_leading' | 'tier2_advanced' | 'tier3_emerging' | 'tier4_user' | 'tier5_no_agency';

export interface SpaceCapabilitySection {
    capability_tier: SpaceCapabilityTier;
    agency_name?: string;
    agency_established?: number;
    key_missions: string[];       // Notable missions or contributions (2–5)
    satellite_user: boolean;      // Does the country operationally use satellites?
    space_law_note?: string;
    source: DossierSource;
    confidence: ConfidenceLevel;
}

// ── SECTION 9: COMMUNICATION ENVIRONMENT ─────────────────────────────────────
export interface CommunicationEnvironmentSection {
    press_freedom_score?: number;   // RSF score (0–100, lower = worse)
    press_freedom_tier?: 'good' | 'satisfactory' | 'problematic' | 'difficult' | 'very_serious' | 'unknown';
    press_freedom_year?: number;
    internet_freedom?: 'free' | 'partly_free' | 'not_free' | 'unrated'; // Freedom House FotN
    internet_freedom_year?: number;
    digital_restrictions_note?: string;
    broadcast_environment_note?: string;
    // Freedom House proxy for small states RSF does not rank (NOT on the RSF scale)
    press_freedom_proxy?: {
        source?: string; metric?: string; expression_score?: number;
        fiw_status?: string; fiw_total_0_100?: number; edition?: number;
        qualitative?: string; note?: string;
    };
    implications_for_space_comm: string;
    sources: DossierSource[];
    confidence: ConfidenceLevel;
}

// ── SECTION 10: CHANNEL SUITABILITY ──────────────────────────────────────────
export type ChannelScore = 'high' | 'medium' | 'low' | 'not_applicable';

export interface ChannelSuitabilitySection {
    // Channel scores derived from structural model (not direct preference data)
    short_video: ChannelScore;
    broadcast_tv: ChannelScore;
    radio: ChannelScore;
    social_media: ChannelScore;
    school_university: ChannelScore;
    policy_briefing: ChannelScore;
    community_led: ChannelScore;
    print_offline: ChannelScore;
    // Basis and caveats
    model_basis: string;          // Explains what structural indicators drove the scores
    top_channels: string[];       // Top 2–3 recommended channels
    caveats: string[];
    confidence: ConfidenceLevel;
}

// ── SECTION 11: DEMOGRAPHICS ─────────────────────────────────────────────────
export interface DemographicsSection {
    literacy_pct?: number;        // Adult literacy rate (% age 15+), sourced
    age_profile_note?: string;    // Summary of population age structure
    education_note?: string;      // Literacy / tertiary education context
    urban_rural_split?: string;   // Descriptive split
    connectivity_profile?: string; // Who has internet access and how
    gender_context_note?: string;
    source: DossierSource;
    confidence: ConfidenceLevel;
}

// ── SECTION 12: RISKS & BLIND SPOTS ──────────────────────────────────────────
export interface RisksSection {
    key_risks: string[];          // 2–5 risks to communication effectiveness
    data_gaps: string[];          // What information is missing
    local_validation_needed: string[]; // What must be confirmed on the ground
    confidence: ConfidenceLevel;
}

// ── SECTION 13: SOURCES ──────────────────────────────────────────────────────
// Auto-aggregated from all other sections — no separate data needed

// ── SECTION 14: METHOD NOTES ─────────────────────────────────────────────────
export interface MethodSection {
    direct_evidence_count: number;
    proxy_indicator_count: number;
    inferred_count: number;
    sections_with_direct_evidence: string[];
    sections_with_proxy: string[];
    overall_completeness_pct: number;  // 0–100
}

// ── ENRICHMENTS ──────────────────────────────────────────────────────────────
export interface CountryEnrichment {
    title: string;
    description: string;
    source: DossierSource;
}

// ── SECTION 15: MEDIA LANDSCAPE ──────────────────────────────────────────────
// Imported from ALL IN SPACE (Reuters Institute Digital News Report et al.).
export interface MediaLandscapeSection {
    public_broadcaster?: { name: string; reach_pct?: number; url?: string };
    top_newspapers?: { name: string; reach_pct?: number }[];
    dominant_social_platform?: string;     // e.g. "Facebook (older) / TikTok (younger)"
    mobile_penetration_pct?: number;
    note?: string;
    sources?: DossierSource[];
    confidence: ConfidenceLevel | string;
}

// ── SECTION 16: NATIONAL STRATEGY ────────────────────────────────────────────
// The country's published national space policy / strategy, if any.
export interface NationalStrategySection {
    status: 'present' | 'embedded' | 'not_applicable' | string;
    document_title?: string;
    publication_year?: number;
    url?: string;
    summary_one_line?: string;
    sources?: DossierSource[];
    confidence: ConfidenceLevel | string;
}

// ── SECTION 17: LEGAL FRAMEWORK ──────────────────────────────────────────────
// Space-treaty ratifications and key multilateral memberships (UNOOSA et al.).
export type TreatyStatus = 'ratified' | 'signed_only' | 'no';
export interface LegalFrameworkSection {
    un_treaties?: {
        outer_space_1967?: TreatyStatus;
        rescue_1968?: TreatyStatus;
        liability_1972?: TreatyStatus;
        registration_1975?: TreatyStatus;
        moon_1979?: TreatyStatus;
    };
    artemis_accords?: { member: boolean; signed_date?: string; order?: number };
    mtcr?: { member: boolean; joined_year?: number };
    hcoc?: { member: boolean; subscribed_date?: string };
    sources?: DossierSource[];
    confidence: ConfidenceLevel | string;
}

// ── MASTER DOSSIER TYPE ───────────────────────────────────────────────────────
export interface CountryMinimumProfile {
    iso3: string;
    // Core 5 sections (always present)
    population: PopulationSection;
    languages: LanguagesSection;
    communities: CommunitiesSection;
    internet: InternetSection;
    space_culture: SpaceCultureSection;
    // Extended 7 sections (present if specific profile, or with regional defaults)
    trust?: TrustSection;
    space_support?: SpaceSupportSection;
    space_capability?: SpaceCapabilitySection;
    communication_environment?: CommunicationEnvironmentSection;
    channel_suitability?: ChannelSuitabilitySection;
    demographics?: DemographicsSection;
    risks?: RisksSection;
    country_enrichments?: CountryEnrichment[];
    // Imported from ALL IN SPACE (2026)
    media_landscape?: MediaLandscapeSection;
    national_strategy?: NationalStrategySection;
    legal_framework?: LegalFrameworkSection;
}
