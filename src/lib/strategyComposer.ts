/**
 * ── STRATEGY COMPOSER v2 ─────────────────────────────────────────────────────
 * Personalized strategy generation engine with evidence tracking.
 * 
 * v2 additions:
 *  - First 12 Months section (immediate moves, first actors, validation)
 *  - Evidence basis tracking (verified / unavailable per claim)
 *  - Dedicated stakeholder activation layer
 *  - Country-specific intelligence pulled from dossier
 *  - Source traceability on all factual claims
 *  - Deeper channel/messenger logic using real dossier data
 * 
 * All logic is DETERMINISTIC. No AI, no fabrication.
 */
import { getClassifiedProfile, type ClassifiedProfile } from '@/lib/profileResolver';
import { resolveCountryDossier } from '@/lib/dossierResolver';
import type { CountryMinimumProfile } from '@/lib/dossierTypes';
import { getTopStrategicActors, type StrategicActor } from '@/lib/stakeholderStrategyBridge';
import {
    STRATEGY_DATABASE, ANTI_PATTERNS,
    getPhaseGuidance,
    type StrategyEntry, type PhaseKey, type StakeholderTarget
} from '@/lib/strategyEngine';
import { calculateCFI, getCFITier } from '@/lib/cfiCalculator';
import { computeConfidence } from '@/lib/confidence';

// ── USER INPUT TYPES ─────────────────────────────────────────────────────────

export type ActorType =
    | 'government'
    | 'space_agency'
    | 'private_company'
    | 'academia'
    | 'ngo'
    | 'investor'
    | 'international_institution';

export type StrategicObjective =
    | 'awareness'
    | 'education'
    | 'public_trust'
    | 'policy_support'
    | 'coalition_building'
    | 'talent_pipeline'
    | 'commercial_legitimacy'
    | 'ecosystem_building'
    | 'long_term_support';

export type AmbitionLevel = 'light' | 'standard' | 'transformational';
export type RiskTolerance = 'conservative' | 'balanced' | 'bold';
export type LocalizationDepth = 'low' | 'medium' | 'high';

export interface StrategyInputs {
    iso3: string;
    actorType: ActorType;
    objectives: StrategicObjective[];
    ambition: AmbitionLevel;
    riskTolerance: RiskTolerance;
    localization: LocalizationDepth;
    notes: string;
}

// ── EVIDENCE TRACKING ────────────────────────────────────────────────────────

export type EvidenceLevel = 'verified' | 'unavailable';

export interface EvidencedClaim {
    claim: string;
    level: EvidenceLevel;
    source?: string;
    detail?: string;
}

export interface CountryIntelligence {
    // Communication environment — pulled from real dossier
    pressFreedom: EvidencedClaim;
    internetFreedom: EvidencedClaim;
    digitalMaturity: EvidencedClaim;
    internetPenetration: EvidencedClaim;
    trustEnvironment: EvidencedClaim;
    scienceTrust: EvidencedClaim;
    mediaTrust: EvidencedClaim;
    languages: EvidencedClaim;
    localizationBurden: EvidencedClaim;
    youthDemographic: EvidencedClaim;
    urbanization: EvidencedClaim;
    spaceCapability: EvidencedClaim;
    broadcastEnvironment: EvidencedClaim;
    // Aggregate
    environmentSummary: string;
    totalVerified: number;
    totalUnavailable: number;
}

// ── FIRST 12 MONTHS ──────────────────────────────────────────────────────────

export interface FirstYearPlan {
    immediateMoves: { action: string; rationale: string; timeline: string }[];
    firstActors: { actor: StrategicActor | null; typeNeeded: string; whyFirst: string; isGap: boolean }[];
    validationItems: { item: string; urgency: 'critical' | 'important' | 'recommended' }[];
    successIndicators: string[];
}

// ── STAKEHOLDER ACTIVATION ───────────────────────────────────────────────────

export interface StakeholderActivation {
    actor: StrategicActor;
    whyMatters: string;
    phaseRole: { phase: 1 | 2 | 3; role: string }[];
    accessPath: string;
    confidence: EvidenceLevel;
}

// ── OUTPUT TYPES ─────────────────────────────────────────────────────────────

export interface PhaseOutput {
    phaseKey: PhaseKey;
    phaseNumber: 1 | 2 | 3;
    title: string;
    timeline: string;
    goal: string;
    whyThisPhaseHere: string;
    priorities: string[];
    plays: StrategyEntry[];
    leadStakeholders: StakeholderSlot[];
    channels: {
        primary: string[];
        secondary: string[];
        deprioritize: string[];
        rationale: string;
    };
    messengers: {
        types: string[];
        named: StrategicActor[];
        rationale: string;
    };
    expectedOutcome: string;
    risks: string[];
    validationNeeds: string[];
}

export interface StakeholderSlot {
    actor?: StrategicActor;
    typeNeeded: string;
    roleDescription: string;
    isGap: boolean;
    confidence: EvidenceLevel;
}

export interface KeyFigures {
    internetPenetration: number | null;
    mediaFreedom: number | null;
    institutionalTrust: string | null;
    spaceEcosystemMaturity: number | null;
    gdpPerCapita: number | null;
    agencyName: string | null;
    agencyEstablished: number | null;
    keyMissions: string[];
    trustFindings: string[];
    medianAge: number | null;
    mobileNote: string | null;
    populationTotal: number | null;
    urbanPct: number | null;
    /** Renormalised CFI, or null = no reliable data (too few sourced inputs). */
    cfiScore: number | null;
    cfiTier: { label: string; name: string };
}

export interface ComposedStrategy {
    // Context
    countryName: string;
    iso3: string;
    iso2: string;
    actorType: ActorType;
    actorLabel: string;
    objectives: StrategicObjective[];
    objectivesLabels: string[];
    ambition: AmbitionLevel;
    riskTolerance: RiskTolerance;
    localization: LocalizationDepth;

    // Thesis
    title: string;
    thesis: string;
    confidenceScore: number;
    confidenceLabel: string;
    tier: number;
    tierLabel: string;
    archetypeLabel: string;

    // Country intelligence
    intelligence: CountryIntelligence;

    // Key figures — raw dossier numbers
    keyFigures: KeyFigures;

    // First year
    firstYear: FirstYearPlan;

    // Phases
    phases: [PhaseOutput, PhaseOutput, PhaseOutput];

    // Stakeholder Activation
    stakeholderActivation: StakeholderActivation[];

    // Meta
    antiPatterns: { condition: string; guidance: string }[];
    whyThisStrategy: string[];
    evidenceSources: { label: string; type: string; year?: string }[];
    generatedAt: string;
    dataGaps: string[];
}

// ── LABEL MAPS ───────────────────────────────────────────────────────────────

const ACTOR_LABELS: Record<ActorType, string> = {
    government: 'Government',
    space_agency: 'Space Agency',
    private_company: 'Private Company',
    academia: 'Academia',
    ngo: 'NGO / Civil Society',
    investor: 'Investor',
    international_institution: 'International Institution',
};

const OBJECTIVE_LABELS: Record<StrategicObjective, string> = {
    awareness: 'Public Awareness',
    education: 'Education & STEM Pipeline',
    public_trust: 'Public Trust Building',
    policy_support: 'Policy Support & Advocacy',
    coalition_building: 'Coalition Building',
    talent_pipeline: 'Talent Pipeline Development',
    commercial_legitimacy: 'Commercial Legitimacy',
    ecosystem_building: 'Ecosystem Building',
    long_term_support: 'Long-Term Public Support',
};

const ACTOR_TO_TARGETS: Record<ActorType, StakeholderTarget[]> = {
    government: ['government'],
    space_agency: ['space_agencies'],
    private_company: ['private_companies'],
    academia: ['academia'],
    ngo: ['ngo'],
    investor: ['investors'],
    international_institution: ['international_institutions'],
};

const OBJECTIVE_PHASE_WEIGHT: Record<StrategicObjective, Record<PhaseKey, number>> = {
    awareness:              { awareness: 1.5, education_outreach: 1.0, long_term_support: 0.7 },
    education:              { awareness: 0.8, education_outreach: 1.5, long_term_support: 1.0 },
    public_trust:           { awareness: 1.2, education_outreach: 1.3, long_term_support: 1.0 },
    policy_support:         { awareness: 1.3, education_outreach: 1.0, long_term_support: 1.2 },
    coalition_building:     { awareness: 0.9, education_outreach: 1.4, long_term_support: 1.2 },
    talent_pipeline:        { awareness: 0.7, education_outreach: 1.6, long_term_support: 1.0 },
    commercial_legitimacy:  { awareness: 1.4, education_outreach: 1.0, long_term_support: 0.8 },
    ecosystem_building:     { awareness: 1.0, education_outreach: 1.3, long_term_support: 1.3 },
    long_term_support:      { awareness: 0.7, education_outreach: 1.0, long_term_support: 1.6 },
};

const PLAYS_PER_PHASE: Record<AmbitionLevel, number> = {
    light: 3,
    standard: 5,
    transformational: 7,
};

// ── INTELLIGENCE EXTRACTION ──────────────────────────────────────────────────

// The dossier trust band is the sourced truth (for example Afrobarometer). The classifier's
// generated summary can carry a stale trust adjective, so align its wording to the dossier band
// to avoid the report saying "high" in one place and "low" in another.
function reconcileTrustWording(summary: string, dossierBand?: string | null): string {
    if (!summary || !dossierBand) return summary;
    return summary.replace(/\b(very\s+low|low|moderate|high|very\s+high|strong|weak)\s+institutional\s+trust\b/gi, `${dossierBand} institutional trust`);
}

function extractIntelligence(dossier: CountryMinimumProfile, profile: ClassifiedProfile): CountryIntelligence {
    const d = dossier;
    const dims = profile.dimensions;
    const claims: EvidencedClaim[] = [];

    const pressFreedom: EvidencedClaim = d.communication_environment?.press_freedom_tier
        ? { claim: `Press freedom: ${d.communication_environment.press_freedom_tier}`, level: 'verified',
            source: d.communication_environment.sources?.[0]?.title || 'RSF World Press Freedom Index',
            detail: d.communication_environment.press_freedom_score ? `Score: ${d.communication_environment.press_freedom_score}/100` : undefined }
        : { claim: 'Press freedom data not available', level: 'unavailable' };

    const internetFreedom: EvidencedClaim = d.communication_environment?.internet_freedom
        ? { claim: `Internet freedom: ${d.communication_environment.internet_freedom}`, level: 'verified',
            source: 'Freedom House Freedom on the Net' }
        : { claim: 'Internet freedom data not available', level: 'unavailable' };

    const digitalMaturity: EvidencedClaim = d.internet?.users_pct != null
        ? { claim: `Digital access level: ${(d.internet.users_pct || 0) > 70 ? 'strong' : (d.internet.users_pct || 0) > 40 ? 'moderate' : 'limited'}`, level: 'verified',
            source: d.internet.source?.title || 'ITU/World Bank',
            detail: `Based on ${d.internet.users_pct}% internet penetration` }
        : { claim: 'Digital access data not available', level: 'unavailable' };

    const internetPenetration: EvidencedClaim = d.internet?.users_pct != null
        ? { claim: `Internet penetration: ${d.internet.users_pct}%`, level: 'verified',
            source: d.internet.source?.title || 'ITU/World Bank',
            detail: d.internet.mobile_note || undefined }
        : { claim: 'Internet penetration data not available', level: 'unavailable' };

    const trustEnvironment: EvidencedClaim = d.trust?.institutional_trust && d.trust.survey_source
        ? { claim: `Institutional trust: ${d.trust.institutional_trust}`, level: 'verified',
            source: d.trust.survey_source.title,
            detail: d.trust.implications_note || undefined }
        : { claim: 'Institutional trust data not available', level: 'unavailable' };

    const scienceTrust: EvidencedClaim = d.trust?.science_trust && d.trust.survey_source
        ? { claim: `Science trust: ${d.trust.science_trust}`, level: 'verified',
            source: d.trust.survey_source.title }
        : { claim: 'Science trust data not available', level: 'unavailable' };

    const mediaTrust: EvidencedClaim = d.trust?.media_trust && d.trust.survey_source
        ? { claim: `Media trust: ${d.trust.media_trust}`, level: 'verified',
            source: d.trust.survey_source.title }
        : { claim: 'Media trust data not available', level: 'unavailable' };

    const languages: EvidencedClaim = d.languages?.official?.length > 0
        ? { claim: `Official languages: ${d.languages.official.join(', ')}`, level: 'verified',
            source: d.languages.source?.title || 'UNESCO / Constitutional records',
            detail: d.languages.diversity_note || undefined }
        : { claim: 'Language data not available', level: 'unavailable' };

    const localizationBurden: EvidencedClaim = d.languages?.delivery_complexity
        ? { claim: `Localization complexity: ${d.languages.delivery_complexity.replace(/_/g, ' ')}`, level: 'verified',
            source: d.languages.source?.title || 'UNESCO / Constitutional records',
            detail: d.languages.official?.length ? `${d.languages.official.length} official language${d.languages.official.length > 1 ? 's' : ''}` : undefined }
        : { claim: 'Localization complexity data not available', level: 'unavailable' };

    const youthDemographic: EvidencedClaim = d.population?.youth_share_pct != null
        ? { claim: `Youth share (under 25): ${d.population.youth_share_pct}%`, level: 'verified',
            source: d.population.source?.title || 'UN Population Division',
            detail: d.population.median_age ? `Median age: ${d.population.median_age}` : undefined }
        : d.population?.median_age != null
            ? { claim: `Median age: ${d.population.median_age}`, level: 'verified', source: 'UN Population Division' }
            : { claim: 'Youth demographic data not available', level: 'unavailable' };

    const urbanization: EvidencedClaim = d.population?.urbanization_pct != null
        ? { claim: `Urbanization: ${d.population.urbanization_pct}%`, level: 'verified',
            source: 'World Bank / UN Urbanization Prospects' }
        : { claim: 'Urbanization data not available', level: 'unavailable' };

    const spaceCapability: EvidencedClaim = d.space_capability?.capability_tier
        ? { claim: `Space capability: ${d.space_capability.capability_tier.replace(/_/g, ' ')}`, level: 'verified',
            source: d.space_capability.source?.title || 'UNOOSA / Agency records',
            detail: d.space_capability.agency_name ? `Agency: ${d.space_capability.agency_name}` : 'No dedicated space agency' }
        : { claim: 'Space capability data not available', level: 'unavailable' };

    const broadcastEnvironment: EvidencedClaim = d.communication_environment?.broadcast_environment_note
        ? { claim: 'Broadcast environment characterised', level: 'verified',
            source: d.communication_environment.sources?.[0]?.title || 'Country media records',
            detail: d.communication_environment.broadcast_environment_note }
        : (d.channel_suitability?.broadcast_tv || d.channel_suitability?.radio)
            ? { claim: `Broadcast reach · TV ${d.channel_suitability.broadcast_tv || 'n/a'}, radio ${d.channel_suitability.radio || 'n/a'}`, level: 'verified',
                source: 'Channel suitability model' }
            : { claim: 'Broadcast data not available', level: 'unavailable' };

    const all = [pressFreedom, internetFreedom, digitalMaturity, internetPenetration,
        trustEnvironment, scienceTrust, mediaTrust, languages, localizationBurden,
        youthDemographic, urbanization, spaceCapability, broadcastEnvironment];

    return {
        pressFreedom, internetFreedom, digitalMaturity, internetPenetration,
        trustEnvironment, scienceTrust, mediaTrust, languages, localizationBurden,
        youthDemographic, urbanization, spaceCapability, broadcastEnvironment,
        environmentSummary: reconcileTrustWording(profile.environment_summary, dossier.trust?.institutional_trust),
        totalVerified: all.filter(c => c.level === 'verified').length,
        totalUnavailable: all.filter(c => c.level === 'unavailable').length,
    };
}

// ── FIRST YEAR PLAN ──────────────────────────────────────────────────────────

function buildFirstYear(
    country: string, actorType: ActorType, objective: StrategicObjective,
    tier: number, dims: Record<string, number>, actors: StrategicActor[],
    dossier: CountryMinimumProfile, intelligence: CountryIntelligence,
    riskTolerance: RiskTolerance
): FirstYearPlan {
    const actorLabel = ACTOR_LABELS[actorType];
    const objLabel = OBJECTIVE_LABELS[objective];
    const immediateMoves: FirstYearPlan['immediateMoves'] = [];
    const validationItems: FirstYearPlan['validationItems'] = [];

    // Move 1: Stakeholder mapping — adapted to data availability
    if (actors.length >= 5) {
        const topNames = actors.slice(0, 4).map(a => a.name).join(', ');
        immediateMoves.push({
            action: `Validate and activate existing stakeholder map: ${topNames}, and ${actors.length - 4} others`,
            rationale: `${actors.length} verified stakeholders indexed (including ${actors.filter(a => a.type === 'government').length} government, ${actors.filter(a => a.type === 'academia').length} academic, ${actors.filter(a => a.type === 'private_company').length} private sector). Prioritize relationship activation over discovery.`,
            timeline: 'Month 1 to 2',
        });
    } else if (actors.length >= 1) {
        const names = actors.map(a => a.name).join(', ');
        immediateMoves.push({
            action: `Expand stakeholder map beyond ${actors.length} indexed actors (${names}) to identify 5+ additional partners`,
            rationale: `Current database covers ${actors.length} stakeholders. Field validation needed to identify gaps in ${['government', 'academia', 'private_company', 'ngo'].filter(t => !actors.some(a => a.type === t)).map(t => t.replace(/_/g, ' ')).join(', ') || 'no'} categories.`,
            timeline: 'Month 1 to 2',
        });
    } else {
        immediateMoves.push({
            action: `Commission a stakeholder mapping exercise for ${country}'s space and science communication landscape`,
            rationale: `No verified stakeholders in database. Critical gaps must be identified before strategy deployment.`,
            timeline: 'Month 1 to 2',
        });
    }

    // Move 2: Channel — adapted to country
    if ((dims.digital_maturity || 50) > 60) {
        immediateMoves.push({
            action: `Launch digital audience baseline study across priority social platforms in ${country}`,
            rationale: `Digital maturity is ${Math.round(dims.digital_maturity || 0)}%. Digital channels are viable for initial outreach. Audience segmentation is needed before campaign design.`,
            timeline: 'Month 2 to 3',
        });
    } else {
        immediateMoves.push({
            action: `Map offline communication infrastructure: broadcast reach, community radio networks, and institutional channels in ${country}`,
            rationale: `Digital maturity is only ${Math.round(dims.digital_maturity || 0)}%. Offline channels are essential for reach. Broadcast and community media audit is prerequisite.`,
            timeline: 'Month 2 to 4',
        });
    }

    // Move 3: Adapted to objective + actor
    if (objective === 'public_trust' || objective === 'awareness') {
        immediateMoves.push({
            action: `Identify and approach 3 to 5 potential trusted messengers with credibility in ${country}'s public discourse`,
            rationale: intelligence.trustEnvironment.level !== 'unavailable'
                ? `Trust environment is ${dossier.trust?.institutional_trust || 'uncertain'}. Messenger credibility will determine campaign success more than institutional authority.`
                : `Trust data is unavailable. Trusted messenger identification is the most critical early investment.`,
            timeline: 'Month 1 to 3',
        });
    } else if (objective === 'education' || objective === 'talent_pipeline') {
        immediateMoves.push({
            action: `Engage top 2 to 3 universities and education ministries in ${country} for curriculum interest assessment`,
            rationale: `${objLabel} requires institutional partnerships. Early engagement determines pipeline feasibility.`,
            timeline: 'Month 2 to 4',
        });
    } else if (objective === 'policy_support' || objective === 'coalition_building') {
        immediateMoves.push({
            action: `Prepare a policy position paper on space benefits tailored to ${country}'s national development priorities`,
            rationale: `Policy advocacy requires evidence-based framing aligned with ${country}'s existing governance agenda.`,
            timeline: 'Month 1 to 3',
        });
    } else {
        immediateMoves.push({
            action: `Conduct a landscape analysis of existing space-related initiatives, programmes, and public narratives in ${country}`,
            rationale: `Understanding the current narrative ecosystem prevents duplication and identifies partnership opportunities.`,
            timeline: 'Month 1 to 3',
        });
    }

    // First actors to engage
    const firstActors: FirstYearPlan['firstActors'] = [];
    const governmentActor = actors.find(a => a.type === 'government');
    const agencyActor = actors.find(a => a.type === 'space_agency');
    const academiaActor = actors.find(a => a.type === 'academia');

    if (actorType === 'government' || actorType === 'space_agency') {
        firstActors.push({
            actor: academiaActor || null,
            typeNeeded: 'academia',
            whyFirst: 'Academic institutions provide immediate credibility and access to STEM communities without political sensitivity.',
            isGap: !academiaActor,
        });
        const ngoActor = actors.find(a => a.type === 'ngo');
        firstActors.push({
            actor: ngoActor || null,
            typeNeeded: 'ngo',
            whyFirst: (dims.institutional_trust || 50) < 40
                ? 'In low-trust environments, NGO partnerships are essential for grassroots credibility.'
                : 'Civil society partners extend reach beyond institutional channels.',
            isGap: !ngoActor,
        });
        const privateActor = actors.find(a => a.type === 'private_company');
        firstActors.push({
            actor: privateActor || null,
            typeNeeded: 'private_company',
            whyFirst: 'Private sector demonstrates tangible economic benefits of space activities to the public.',
            isGap: !privateActor,
        });
    } else {
        firstActors.push({
            actor: governmentActor || null,
            typeNeeded: 'government',
            whyFirst: 'Government endorsement or at minimum non-opposition is prerequisite for any long-term strategy.',
            isGap: !governmentActor,
        });
        firstActors.push({
            actor: agencyActor || null,
            typeNeeded: 'space_agency',
            whyFirst: dossier.space_capability?.agency_name
                ? `${dossier.space_capability.agency_name} is the primary technical authority. Alignment is essential.`
                : 'No dedicated space agency identified. Government science ministry is the alternative entry point.',
            isGap: !agencyActor,
        });
        firstActors.push({
            actor: academiaActor || null,
            typeNeeded: 'academia',
            whyFirst: 'Academic partnerships provide legitimacy and access to education infrastructure.',
            isGap: !academiaActor,
        });
    }

    // Validation items
    if (intelligence.trustEnvironment.level === 'unavailable') {
        validationItems.push({
            item: `Validate institutional trust assumptions with in-country survey data or local expert assessment`,
            urgency: 'critical',
        });
    }
    if (intelligence.pressFreedom.level === 'unavailable') {
        validationItems.push({
            item: `Confirm media environment and press freedom conditions with local media contacts`,
            urgency: 'critical',
        });
    }
    if (actors.length < 4) {
        validationItems.push({
            item: `Identify missing stakeholder categories through field research (only ${actors.length} indexed actors)`,
            urgency: 'critical',
        });
    }
    if (dossier.languages?.delivery_complexity === 'high' || dossier.languages?.delivery_complexity === 'very_high') {
        validationItems.push({
            item: `Assess actual language requirements for campaign materials (${dossier.languages.official?.length || 0} official language${(dossier.languages.official?.length || 0) === 1 ? '' : 's'}, ${dossier.languages.delivery_complexity} complexity)`,
            urgency: 'important',
        });
    }
    validationItems.push({
        item: `Verify political sensitivities around space spending and international cooperation narratives`,
        urgency: riskTolerance === 'conservative' ? 'critical' : 'important',
    });
    validationItems.push({
        item: `Confirm digital platform preferences and actual usage patterns in target demographics`,
        urgency: 'recommended',
    });

    // Success indicators
    const successIndicators = [
        `Completed stakeholder map with ≥3 confirmed engagement partners`,
        `Baseline communication landscape assessment documented`,
        `First 3 trusted messenger candidates identified and approached`,
    ];
    if (objective === 'education' || objective === 'talent_pipeline') {
        successIndicators.push(`At least 1 educational institution partnership initiated`);
    }
    if (objective === 'policy_support') {
        successIndicators.push(`Policy position paper delivered to relevant ministry`);
    }

    return { immediateMoves, firstActors, validationItems: validationItems.slice(0, 5), successIndicators };
}

// ── STAKEHOLDER ACTIVATION LAYER ─────────────────────────────────────────────

function buildStakeholderActivation(
    actors: StrategicActor[], actorType: ActorType, objective: StrategicObjective,
    archetypeKey: string, tier: number, dossier: CountryMinimumProfile
): StakeholderActivation[] {
    return actors.slice(0, 8).map(actor => {
        const phaseRole: StakeholderActivation['phaseRole'] = [];

        // Phase 1 role
        if (['government', 'space_agency'].includes(actor.type)) {
            phaseRole.push({ phase: 1, role: 'Institutional endorsement and initial narrative framing' });
        } else if (actor.type === 'academia') {
            phaseRole.push({ phase: 1, role: 'Knowledge credibility and STEM community access' });
        } else if (actor.type === 'ngo') {
            phaseRole.push({ phase: 1, role: 'Community-level trust building and grassroots outreach' });
        } else {
            phaseRole.push({ phase: 1, role: 'Sector-specific visibility and tangible benefit demonstration' });
        }

        // Phase 2 role
        if (['academia', 'ngo'].includes(actor.type)) {
            phaseRole.push({ phase: 2, role: 'Programme delivery and sustained public engagement' });
        } else if (actor.type === 'private_company') {
            phaseRole.push({ phase: 2, role: 'Innovation showcasing and workforce development partnerships' });
        } else {
            phaseRole.push({ phase: 2, role: 'Scaling institutional support and cross-sector coalition' });
        }

        // Phase 3 role
        phaseRole.push({ phase: 3, role: actor.type === 'international_institution'
            ? 'International governance integration and sustainability assurance'
            : 'Permanent governance participation and review cycle contribution' });

        const accessPath = actor.website
            ? `Official channel: ${actor.website}`
            : 'No verified contact pathway. In-country network referral recommended.';

        return {
            actor,
            whyMatters: actor.strategic_role,
            phaseRole,
            accessPath,
            confidence: actor.verification_status === 'verified' ? 'verified' as EvidenceLevel : 'unavailable' as EvidenceLevel,
        };
    });
}

// ── EVIDENCE SOURCES ─────────────────────────────────────────────────────────

function extractSources(dossier: CountryMinimumProfile): { label: string; type: string; year?: string }[] {
    const sources: { label: string; type: string; year?: string }[] = [];
    const seen = new Set<string>();

    const add = (s: { title?: string; publisher?: string; year?: number | string } | undefined, type: string) => {
        if (!s?.title) return;
        const key = s.title.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        sources.push({ label: `${s.title}${s.publisher ? ` (${s.publisher})` : ''}`, type, year: s.year?.toString() });
    };

    add(dossier.population?.source, 'Demographic');
    add(dossier.languages?.source, 'Linguistic');
    add(dossier.internet?.source, 'Digital Access');
    add(dossier.trust?.survey_source, 'Trust Survey');
    add(dossier.space_capability?.source, 'Space Capability');
    dossier.communication_environment?.sources?.forEach(s => add(s, 'Media Environment'));
    dossier.space_culture?.sources?.forEach(s => add(s, 'Space Culture'));
    dossier.communities?.sources?.forEach(s => add(s, 'Communities'));
    dossier.space_support?.sources?.forEach(s => add(s, 'Space Attitudes'));

    // Always add framework sources
    sources.push({ label: 'ROADMAP Strategic Communication Framework', type: 'Strategy Framework' });
    sources.push({ label: 'Verified Stakeholder Intelligence Database', type: 'Stakeholder Data' });

    return sources;
}

// ── COMPOSER ─────────────────────────────────────────────────────────────────

export function composeStrategy(inputs: StrategyInputs): ComposedStrategy | null {
    const { iso3, actorType, objectives, ambition, riskTolerance, localization } = inputs;
    const primaryObjective = objectives[0] || 'awareness';

    const profile = getClassifiedProfile(iso3);
    if (!profile) return null;

    const dossier = resolveCountryDossier(iso3);

    let resolvedName = iso3;
    let iso2 = '';
    try {
        const { resolveByISO3 } = require('@/lib/countryRegistry');
        const reg = resolveByISO3(iso3);
        if (reg?.name) resolvedName = reg.name;
        if (reg?.iso2) iso2 = reg.iso2.toLowerCase();
    } catch { /* ok */ }

    const { tier, archetype_key, archetype_label, tier_label, dimensions, strategy, confidence_score, environment_summary, rationale } = profile;

    // ── Intelligence extraction ──────────────────────────────────────────
    const intelligence = extractIntelligence(dossier, profile);

    // ── Strategy scoring ─────────────────────────────────────────────────
    const actorTargets = ACTOR_TO_TARGETS[actorType] || [];
    const phaseWeights = OBJECTIVE_PHASE_WEIGHT[primaryObjective] || { awareness: 1, education_outreach: 1, long_term_support: 1 };
    const maxPlays = PLAYS_PER_PHASE[ambition];

    const tierMatches = (filter: string, t: number): boolean => {
        if (filter === 'all') return true;
        if (filter === 'tier_1_2') return t <= 2;
        if (filter === 'tier_3_4') return t >= 3;
        if (filter === 'tier_1') return t === 1;
        if (filter === 'tier_2') return t === 2;
        if (filter === 'tier_3') return t === 3;
        if (filter === 'tier_4') return t === 4;
        return true;
    };

    const scored = STRATEGY_DATABASE
        .filter(s => tierMatches(s.tier_filter, tier))
        .map(s => {
            let score = 50;
            const actorMatch = s.stakeholder_targets.some(t => actorTargets.includes(t) || t === 'all_stakeholders');
            if (actorMatch) score += 30;
            else score -= 10;
            score += (phaseWeights[s.phase] - 1) * 20;
            const objKeywords = objectives.flatMap(obj => getObjectiveKeywords(obj));
            const text = `${s.strategy_name} ${s.tangible_benefit} ${s.notes}`.toLowerCase();
            for (const kw of objKeywords) { if (text.includes(kw)) score += 8; }
            if (riskTolerance === 'conservative' && text.includes('accountability')) score += 5;
            if (riskTolerance === 'bold' && (text.includes('campaign') || text.includes('cultural'))) score += 5;
            // Country-specific scoring: boost if strategy mentions relevant channel reality
            if ((dimensions.digital_maturity || 50) < 40 && text.includes('radio')) score += 6;
            if ((dimensions.digital_maturity || 50) > 70 && text.includes('social media')) score += 6;
            if (tier >= 3 && text.includes('earth')) score += 5; // Earth benefit framing for emerging
            // Feasibility fit: in low-digital or no-agency contexts, infrastructure-heavy plays
            // (blockchain, AI analytics, sentiment platforms, dashboards, ESG rating systems) are a
            // poor fit. Penalise them so they do not crowd out reachable, lower-tech plays.
            const lowDigital = (dimensions.digital_maturity || 50) < 40;
            const noAgency = !dossier.space_capability?.agency_name;
            if (lowDigital || noAgency) {
                const infra = `${s.strategy_name} ${s.communication_media} ${s.detailed_description || ''}`.toLowerCase();
                if (/blockchain|ai-driven|ai driven|sentiment analysis|machine learning|\balgorithm|analytics platform|dashboard|esg platform|rating system|credit score|data integrity/.test(infra)) {
                    score -= (lowDigital && noAgency) ? 45 : 28;
                }
            }
            return { strategy: s, score };
        })
        .sort((a, b) => b.score - a.score);

    const byPhase: Record<PhaseKey, StrategyEntry[]> = {
        awareness: [], education_outreach: [], long_term_support: [],
    };
    const seen = new Set<string>();
    for (const { strategy: s } of scored) {
        if (seen.has(s.strategy_name)) continue;
        if (byPhase[s.phase].length >= maxPlays) continue;
        byPhase[s.phase].push(s);
        seen.add(s.strategy_name);
    }

    // ── Stakeholders ─────────────────────────────────────────────────────
    const allActors = getTopStrategicActors(iso3, archetype_key, 12);

    // ── Anti-patterns ────────────────────────────────────────────────────
    const antiPatterns = ANTI_PATTERNS
        .filter(ap => ap.applies_when({ tier, dimensions }))
        .map(ap => ({ condition: ap.condition, guidance: ap.guidance }));

    // ── First year plan ──────────────────────────────────────────────────
    const firstYear = buildFirstYear(resolvedName, actorType, primaryObjective, tier, dimensions, allActors, dossier, intelligence, riskTolerance);

    // ── Stakeholder activation ───────────────────────────────────────────
    const stakeholderActivation = buildStakeholderActivation(allActors, actorType, primaryObjective, archetype_key, tier, dossier);

    // ── Compose phases ───────────────────────────────────────────────────
    const phaseKeys: PhaseKey[] = ['awareness', 'education_outreach', 'long_term_support'];
    const phaseTimelines = ['Years 1 to 3', 'Years 4 to 8', 'Years 9 to 15'];
    const phaseTitles = ['Foundation & Legitimacy', 'Expansion & Public Embedding', 'Institutionalization & Cultural Permanence'];

    const phases = phaseKeys.map((pk, i) => {
        const plays = byPhase[pk];
        const goal = generatePhaseGoal(pk, resolvedName, actorType, primaryObjective, tier, dimensions);
        const whyThisPhaseHere = generateWhyPhase(pk, resolvedName, tier, dimensions, primaryObjective, dossier);
        const priorities = generatePriorities(pk, actorType, primaryObjective, tier, dimensions, ambition, dossier);
        const leadStakeholders = resolveStakeholderSlots(pk, allActors, actorType, tier);
        const channels = resolveChannels(pk, strategy, dimensions, localization, actorType, dossier);
        const messengers = resolveMessengers(pk, allActors, strategy, actorType, dimensions, dossier);
        const expectedOutcome = generateExpectedOutcome(pk, resolvedName, primaryObjective, actorType, tier);
        const risks = generatePhaseRisks(pk, antiPatterns, dimensions, riskTolerance, dossier);
        const validationNeeds = generateValidationNeeds(pk, dimensions, confidence_score, intelligence);

        return {
            phaseKey: pk, phaseNumber: (i + 1) as 1 | 2 | 3,
            title: phaseTitles[i], timeline: phaseTimelines[i],
            goal, whyThisPhaseHere, priorities, plays, leadStakeholders,
            channels, messengers, expectedOutcome, risks, validationNeeds,
        };
    }) as [PhaseOutput, PhaseOutput, PhaseOutput];

    // ── Thesis ───────────────────────────────────────────────────────────
    const thesis = generateThesis(resolvedName, actorType, primaryObjective, tier, archetype_label, dimensions, ambition, dossier, intelligence);
    const title = `${resolvedName}: ${objectives.map(o => OBJECTIVE_LABELS[o]).join(' & ')} Roadmap`;

    // ── Data gaps ────────────────────────────────────────────────────────
    const dataGaps: string[] = [];
    if (confidence_score < 45) dataGaps.push('Overall data confidence is low. Strategy is directional and requires local validation.');
    if (intelligence.totalUnavailable > 5) dataGaps.push(`${intelligence.totalUnavailable} of 13 intelligence dimensions have no verified data.`);
    if (allActors.length < 3) dataGaps.push(`Only ${allActors.length} verified stakeholders found. Stakeholder activation layer is incomplete.`);
    if (intelligence.trustEnvironment.level === 'unavailable') dataGaps.push('Trust environment data is unavailable. Messenger strategy requires field validation.');
    if (intelligence.pressFreedom.level === 'unavailable') dataGaps.push('Press freedom data unavailable. Channel recommendations may not account for media restrictions.');
    if ((dossier as any)._is_specific === false) dataGaps.push('No country-specific dossier is indexed. Figures are a regional default and should be validated locally before use.');

    // ── Why this strategy ────────────────────────────────────────────────
    const whyThisStrategy: string[] = [];
    // Country-specific signals
    if (intelligence.pressFreedom.level !== 'unavailable') whyThisStrategy.push(intelligence.pressFreedom.claim + `: shapes channel selection and risk profile.`);
    if (intelligence.trustEnvironment.level !== 'unavailable') whyThisStrategy.push(intelligence.trustEnvironment.claim + `: drives messenger type selection.`);
    if (intelligence.internetPenetration.level !== 'unavailable') whyThisStrategy.push(intelligence.internetPenetration.claim + `: determines digital vs offline channel balance.`);
    // Structural
    whyThisStrategy.push(`Tier ${tier} "${archetype_label}" classification shapes the strategic framework entry point and available plays.`);
    whyThisStrategy.push(`${ACTOR_LABELS[actorType]} as activating actor shapes stakeholder selection, channel emphasis, and institutional positioning.`);
    whyThisStrategy.push(`"${OBJECTIVE_LABELS[primaryObjective]}" primary objective weights phase priorities and determines the play selection algorithm.`);

    const confLabel = confidence_score >= 70 ? 'High' : confidence_score >= 45 ? 'Moderate' : 'Low';
    const evidenceSources = extractSources(dossier);

    // ── Key figures — raw dossier numbers ─────────────────────────────
    const keyFigures: KeyFigures = {
        internetPenetration: dossier.internet?.users_pct ?? null,
        mediaFreedom: dimensions.media_freedom ?? null,
        institutionalTrust: dossier.trust?.institutional_trust ?? null,
        spaceEcosystemMaturity: dimensions.space_ecosystem_maturity ?? null,
        gdpPerCapita: (dossier as any).gdp_per_capita ?? null,
        agencyName: dossier.space_capability?.agency_name ?? null,
        agencyEstablished: dossier.space_capability?.agency_established ?? null,
        keyMissions: dossier.space_capability?.key_missions ?? [],
        trustFindings: dossier.trust?.key_findings ?? [],
        medianAge: (dossier.population as any)?.median_age ?? (dossier.demographics as any)?.median_age ?? null,
        mobileNote: (dossier.internet as any)?.mobile_note ?? null,
        populationTotal: typeof dossier.population === 'number' ? dossier.population : (dossier.population as any)?.total ?? null,
        urbanPct: (dossier.population as any)?.urbanization_pct ?? (dossier.demographics as any)?.urban_pct ?? null,
        // null propagates: display surfaces show "no reliable data" and the
        // readiness engine falls back to its neutral prior instead of scoring 0.
        cfiScore: calculateCFI(iso3, dossier),
        cfiTier: getCFITier(calculateCFI(iso3, dossier)),
    };

    // Provenance confidence (how much is measured vs proxy/gap) is the canonical "Confidence"
    // shown to users, not the classifier's self-rating, so every surface reads the same number.
    const provConf = computeConfidence(iso3, dossier);

    return {
        countryName: resolvedName, iso3, iso2,
        actorType, actorLabel: ACTOR_LABELS[actorType],
        objectives, objectivesLabels: objectives.map(o => OBJECTIVE_LABELS[o]),
        ambition, riskTolerance, localization,
        title, thesis,
        confidenceScore: provConf.score, confidenceLabel: provConf.score >= 70 ? 'High' : provConf.score >= 45 ? 'Moderate' : 'Low',
        tier, tierLabel: tier_label, archetypeLabel: archetype_label,
        intelligence, keyFigures, firstYear, phases, stakeholderActivation,
        antiPatterns, whyThisStrategy, evidenceSources,
        generatedAt: new Date().toISOString(), dataGaps,
    };
}

// ── HELPERS ──────────────────────────────────────────────────────────────────

function getObjectiveKeywords(obj: StrategicObjective): string[] {
    const map: Record<StrategicObjective, string[]> = {
        awareness: ['awareness', 'campaign', 'public', 'narrative', 'visibility'],
        education: ['education', 'stem', 'curriculum', 'university', 'fellowship', 'school'],
        public_trust: ['trust', 'credibility', 'transparency', 'accountability', 'legitimacy'],
        policy_support: ['policy', 'government', 'legislation', 'regulation', 'governance'],
        coalition_building: ['partnership', 'coalition', 'multi-stakeholder', 'alliance', 'cross'],
        talent_pipeline: ['talent', 'workforce', 'training', 'fellowship', 'capacity'],
        commercial_legitimacy: ['commercial', 'company', 'private', 'investment', 'market'],
        ecosystem_building: ['ecosystem', 'infrastructure', 'institutional', 'national', 'programme'],
        long_term_support: ['long-term', 'sustainability', 'governance', 'review', 'permanent'],
    };
    return map[obj] || [];
}

function generatePhaseGoal(phase: PhaseKey, country: string, actor: ActorType, objective: StrategicObjective, tier: number, dims: Record<string, number>): string {
    const actorName = ACTOR_LABELS[actor];
    const objName = OBJECTIVE_LABELS[objective];
    if (phase === 'awareness') {
        if (tier >= 3) {
            return `Establish foundational awareness of space benefits in ${country}, positioning the ${actorName.toLowerCase()} as a credible voice for ${objName.toLowerCase()}. With ${Math.round(dims.digital_maturity || 0)}% digital maturity, this phase prioritizes offline and community-level channels alongside targeted digital outreach.`;
        }
        return `Launch the ${objName.toLowerCase()} narrative in ${country}, building on the ${actorName.toLowerCase()}'s institutional position. Strong digital infrastructure (${Math.round(dims.digital_maturity || 0)}% maturity) enables multi-channel campaigns from day one while building messenger credibility.`;
    }
    if (phase === 'education_outreach') {
        return `Transition from awareness to sustained engagement in ${country}. The ${actorName.toLowerCase()} deepens ${objName.toLowerCase()} through structured education, two-way dialogue, and capacity building targeting lasting behavioral shifts.`;
    }
    return `Embed ${objName.toLowerCase()} into the institutional and cultural fabric of ${country}. Build self-sustaining governance mechanisms, review cycles, and community ownership that persist beyond any individual campaign mandate.`;
}

function generateWhyPhase(phase: PhaseKey, country: string, tier: number, dims: Record<string, number>, objective: StrategicObjective, dossier: CountryMinimumProfile): string {
    const trust = dossier.trust?.institutional_trust || 'unknown';
    const digitalMat = Math.round(dims.digital_maturity || 0);

    if (phase === 'awareness') {
        if (tier >= 3 && trust === 'low') {
            return `${country} combines Tier ${tier} space infrastructure with low institutional trust. Before any education or partnership programme can succeed, foundational public credibility must be established through trusted community voices and tangible benefit narratives.`;
        }
        if (tier <= 2) {
            return `As a Tier ${tier} nation, ${country} has existing institutional infrastructure and public familiarity with space activities. Phase 1 focuses on repositioning and expanding the narrative rather than building awareness from zero.`;
        }
        return `${country} requires a foundational awareness phase to establish the space narrative in public discourse. Without this groundwork, subsequent phases will lack the public mandate needed for sustained engagement.`;
    }
    if (phase === 'education_outreach') {
        return `With awareness foundations in place, ${country} transitions to structured engagement. ${digitalMat > 60 ? 'Strong digital infrastructure enables scaled education delivery.' : 'Limited digital infrastructure requires emphasis on institutional and community-based education channels.'} This phase determines whether initial awareness converts to lasting public engagement.`;
    }
    return `${country}'s long-term sustainability depends on embedding space communication into permanent institutions. ${tier <= 2 ? 'Existing institutional maturity provides a strong foundation for governance integration.' : 'Building institutional capacity is the most challenging but most consequential phase for a Tier ' + tier + ' environment.'} Without institutionalization, all Phase 1-2 gains risk decay.`;
}

function generatePriorities(phase: PhaseKey, actor: ActorType, objective: StrategicObjective, tier: number, dims: Record<string, number>, ambition: AmbitionLevel, dossier: CountryMinimumProfile): string[] {
    const priorities: string[] = [];
    const trust = dossier.trust?.institutional_trust;
    const digital = dims.digital_maturity || 50;

    if (phase === 'awareness') {
        priorities.push('Identify and activate trusted voices with credibility in the local context');
        if (digital > 60) priorities.push('Deploy digital-first campaign architecture across priority social platforms');
        else priorities.push('Establish offline-first engagement through radio, community events, and broadcast TV');
        if (tier >= 3) priorities.push('Frame space benefits through tangible Earth applications relevant to national development');
        else priorities.push('Position space narrative within existing public discourse and institutional frameworks');
        if (trust === 'low') priorities.push('Prioritize NGO and academic messengers over government voices to build credibility');
        if (objective === 'public_trust') priorities.push('Launch transparency and accountability communication principles from day one');
        if (objective === 'commercial_legitimacy') priorities.push('Segment company positioning within the space value chain');
    } else if (phase === 'education_outreach') {
        priorities.push('Build two-way communication channels that enable public feedback and dialogue');
        if (objective === 'talent_pipeline' || objective === 'education') priorities.push('Deploy STEM curriculum integration and fellowship programs');
        else priorities.push('Scale citizen science programmes and experiential learning opportunities');
        priorities.push('Establish monitoring and evaluation feedback mechanisms');
        if (ambition === 'transformational') priorities.push('Create cross-institutional partnerships bridging space with non-space sectors');
        if (dossier.languages?.delivery_complexity === 'high' || dossier.languages?.delivery_complexity === 'very_high') {
            priorities.push(`Address linguistic diversity (${dossier.languages.official?.length || 0}+ languages) in all education materials`);
        }
    } else {
        priorities.push('Implement 4-year review cycles for strategy adaptation');
        priorities.push('Establish permanent governance mechanisms for space communication accountability');
        if (objective === 'long_term_support') priorities.push('Launch multi-stakeholder forum for ongoing public governance participation');
        else priorities.push('Integrate public transparency dashboards and sustainability ratings');
        if (ambition === 'transformational') priorities.push('Develop resource management and data sovereignty frameworks');
    }

    return priorities.slice(0, ambition === 'light' ? 3 : ambition === 'standard' ? 4 : 5);
}

function resolveStakeholderSlots(phase: PhaseKey, actors: StrategicActor[], actorType: ActorType, tier: number): StakeholderSlot[] {
    const neededTypes: Record<PhaseKey, string[]> = {
        awareness: ['government', 'space_agency', 'academia', 'ngo'],
        education_outreach: ['academia', 'ngo', 'government', 'private_company'],
        long_term_support: ['international_institution', 'government', 'academia', 'space_agency'],
    };
    const needed = neededTypes[phase];
    const slots: StakeholderSlot[] = [];
    for (const type of needed) {
        const match = actors.find(a => a.type === type && !slots.some(s => s.actor?.id === a.id));
        if (match) {
            slots.push({
                actor: match, typeNeeded: type, roleDescription: match.strategic_role,
                isGap: false, confidence: match.verification_status === 'verified' ? 'verified' : 'unavailable',
            });
        } else {
            slots.push({
                typeNeeded: type,
                roleDescription: `No verified ${type.replace(/_/g, ' ')} found in indexed database.`,
                isGap: true, confidence: 'unavailable',
            });
        }
    }
    return slots;
}

function resolveChannels(phase: PhaseKey, strategy: ClassifiedProfile['strategy'], dims: Record<string, number>, localization: LocalizationDepth, actorType: ActorType, dossier: CountryMinimumProfile): PhaseOutput['channels'] {
    const primary = [...strategy.primary_channels];
    const secondary = [...strategy.secondary_channels];
    const deprioritize: string[] = [];

    // Media-freedom reality reshapes the channel BASELINE, not just an edge case. In a restricted
    // environment, open/independent platforms are risky or surveilled — demote them and lead with the
    // channels that still reach the public (broadcast, encrypted peer-to-peer, word of mouth). This is
    // why a Tier-1 country with very_serious censorship no longer gets the same set as an open one.
    const pfTier = dossier.communication_environment?.press_freedom_tier;
    if (pfTier === 'difficult' || pfTier === 'very_serious') {
        const RISKY = ['Independent Press Campaigns', 'Independent Media', 'X', 'Twitter', 'TikTok'];
        for (const ch of RISKY) {
            const i = primary.indexOf(ch);
            if (i >= 0) { primary.splice(i, 1); }
            if (!deprioritize.includes(ch)) deprioritize.push(ch);
        }
        for (const ch of ['State & public broadcast', 'Encrypted messaging']) {
            if (!primary.includes(ch)) primary.unshift(ch);
        }
        if (!primary.includes('Community & word-of-mouth')) primary.push('Community & word-of-mouth');
    }

    // Phase-specific + country-specific adjustments
    if (phase === 'awareness') {
        if ((dims.digital_maturity || 50) < 40) {
            deprioritize.push('TikTok', 'Instagram Reels');
            if (!primary.includes('Radio')) primary.unshift('Radio');
            if (!primary.includes('Community Events')) primary.push('Community Events');
        }
    } else if (phase === 'education_outreach') {
        if (!primary.includes('University Channels')) primary.push('University Channels');
        if (!secondary.includes('LinkedIn')) secondary.push('LinkedIn');
    } else {
        if (!primary.includes('Governance Platforms')) primary.push('Governance Platforms');
    }

    if (actorType === 'academia') { if (!primary.includes('Academic Networks')) primary.push('Academic Networks'); deprioritize.push('TikTok'); }
    if (actorType === 'private_company') { if (!primary.includes('LinkedIn')) primary.unshift('LinkedIn'); if (!primary.includes('Industry Conferences')) primary.push('Industry Conferences'); }

    // Build rationale from real data (trim trailing punctuation so we never produce '..').
    let rationale = '';
    if (dossier.channel_suitability?.model_basis) {
        rationale = dossier.channel_suitability.model_basis.trim().replace(/[.;,\s]+$/, '') + '. ';
    }
    if (localization === 'high') rationale += 'Multi-language content production required.';
    else if (localization === 'low') rationale += 'Single-language deployment.';
    else rationale += 'Key materials translated into primary local languages.';

    // Lead with the channels that fit THIS phase, so each phase reads differently.
    const PHASE_LEAD: Record<PhaseKey, RegExp> = {
        awareness: /radio|broadcast|community|word|social|tv/i,
        education_outreach: /universit|school|educat|two.?way|podcast|academ|linkedin/i,
        long_term_support: /governance|institution|policy|agency/i,
    };
    const lead = PHASE_LEAD[phase];

    // Normalise platform aliases, dedupe, and reconcile so nothing is both a lead/also and an avoid.
    const CH_ALIAS: Record<string, string> = { 'x': 'X (Twitter)', 'twitter': 'X (Twitter)', 'x (twitter)': 'X (Twitter)', 'instagram reels': 'Instagram', 'instagram': 'Instagram' };
    const normCh = (c: string) => CH_ALIAS[c.trim().toLowerCase()] || c.trim();
    const dedupe = (arr: string[]) => { const seen = new Set<string>(); const out: string[] = []; for (const c of arr.map(normCh)) { const k = c.toLowerCase(); if (k && !seen.has(k)) { seen.add(k); out.push(c); } } return out; };
    const D = dedupe(deprioritize);
    const dTerms = D.map(x => x.toLowerCase());
    const inAvoid = (c: string) => dTerms.some(d => c.toLowerCase().includes(d));
    const P = dedupe(primary).filter(c => !inAvoid(c)).sort((a, b) => (lead.test(b) ? 1 : 0) - (lead.test(a) ? 1 : 0)).slice(0, 5);
    const pSet = new Set(P.map(x => x.toLowerCase()));
    const S = dedupe(secondary).filter(c => !inAvoid(c) && !pSet.has(c.toLowerCase())).slice(0, 4);
    return { primary: P, secondary: S, deprioritize: D, rationale };
}

function resolveMessengers(phase: PhaseKey, actors: StrategicActor[], strategy: ClassifiedProfile['strategy'], actorType: ActorType, dims: Record<string, number>, dossier: CountryMinimumProfile): PhaseOutput['messengers'] {
    // Institutional trust changes WHICH messenger types are recommended, not just the rationale text.
    // Low trust drops official/government voices and leads with independent ones; high trust leads with
    // official voices that carry public credibility. (Previously every country sharing an archetype got
    // the identical list regardless of its trust reality.)
    const trustLevel = dossier.trust?.institutional_trust;
    const GOVT_RE = /govern|minist|official|agency lead|state|authorit/i;
    let types = [...strategy.trusted_messengers];
    if (trustLevel === 'low') {
        const independent = types.filter(t => !GOVT_RE.test(t));
        const adds = ['Community leaders', 'Independent scientists', 'Trusted NGOs']
            .filter(a => !independent.some(t => t.toLowerCase() === a.toLowerCase()));
        types = [...adds, ...independent];
    } else if (trustLevel === 'high') {
        types = [...types.filter(t => GOVT_RE.test(t)), ...types.filter(t => !GOVT_RE.test(t))];
    }
    // Emphasise the voices that fit THIS phase, so the three phases do not read identically.
    const PHASE_MSG: Record<PhaseKey, RegExp> = {
        awareness: /community|independent|ngo|local|role model|influencer/i,
        education_outreach: /academ|teacher|professor|scien|student|universit/i,
        long_term_support: /govern|minist|official|agency|institution|diaspora|policy/i,
    };
    const m = PHASE_MSG[phase];
    types = [...types].sort((a, b) => (m.test(b) ? 1 : 0) - (m.test(a) ? 1 : 0)).slice(0, 4);
    // Rotate named actors by phase so each phase leads with a different anchor when enough exist.
    const eligible = actors.filter(a => a.relevance_to_strategy >= 60);
    const pIdx = phase === 'awareness' ? 0 : phase === 'education_outreach' ? 1 : 2;
    const named = eligible.length > 3 ? [...eligible.slice(pIdx), ...eligible.slice(0, pIdx)].slice(0, 3) : eligible.slice(0, 3);

    let rationale = '';
    const trust = dossier.trust?.institutional_trust;
    if (trust === 'low') {
        rationale = 'Low institutional trust. Community voices, NGO leaders, and academics recommended over government officials.';
    } else if (trust === 'high') {
        rationale = 'High institutional trust. Government and agency officials can serve as primary messengers with public credibility.';
    } else if (trust === 'moderate') {
        rationale = 'Moderate trust environment. Blend institutional and independent voices for balanced credibility.';
    } else {
        rationale = 'Trust data unavailable. Recommend mixed messenger approach until local validation confirms trust dynamics.';
    }

    return { types, named, rationale };
}

function generateExpectedOutcome(phase: PhaseKey, country: string, objective: StrategicObjective, actor: ActorType, tier: number): string {
    const objLabel = OBJECTIVE_LABELS[objective].toLowerCase();
    if (phase === 'awareness') {
        return `By end of Year 3: (1) established ${objLabel} narrative adapted to local context, (2) 3 to 5 activated trusted messengers, (3) baseline awareness measurements, (4) functional communication channels aligned with institutional capacity.`;
    }
    if (phase === 'education_outreach') {
        return `By end of Year 8: (1) operational two-way dialogue channels with measurable engagement, (2) at least one structured education/outreach programme, (3) evaluation framework producing actionable feedback, (4) growing stakeholder coalition supporting ${objLabel}.`;
    }
    return `By Year 15: (1) self-sustaining governance mechanisms, (2) embedded cultural recognition of space benefits, (3) permanent review cycles ensuring strategy adaptation, (4) ${ACTOR_LABELS[actor].toLowerCase()} positioned as mature, trusted voice in the national ${objLabel} landscape.`;
}

function generatePhaseRisks(phase: PhaseKey, antiPatterns: { condition: string; guidance: string }[], dims: Record<string, number>, riskTolerance: RiskTolerance, dossier: CountryMinimumProfile): string[] {
    const risks: string[] = [];
    // Anti-patterns are shown once on the Risk page, not repeated inside every phase.
    void antiPatterns;

    if (phase === 'awareness') {
        if (dossier.communication_environment?.press_freedom_tier === 'difficult' || dossier.communication_environment?.press_freedom_tier === 'very_serious') {
            risks.push('Restricted media environment: campaigns may face state censorship or require government pre-approval.');
        }
        risks.push('"Space is a waste of money" counter-narrative may dominate early public discourse.');
    } else if (phase === 'education_outreach') {
        risks.push('Stakeholder fatigue from long engagement timelines without visible results.');
        if ((dims.digital_maturity || 50) < 40) risks.push('Low connectivity may prevent scaling digital education programmes.');
    } else {
        risks.push('Political transition or regime change may disrupt institutional commitments.');
        risks.push('Geopolitical competition may undermine multilateral governance frameworks.');
    }

    if (riskTolerance === 'conservative') {
        risks.push('Conservative posture may slow momentum if competitor narratives gain public traction first.');
    }

    return risks.slice(0, 4);
}

function generateValidationNeeds(phase: PhaseKey, dims: Record<string, number>, confidence: number, intel: CountryIntelligence): string[] {
    const needs: string[] = [];
    if (confidence < 50) needs.push('Low data confidence. Local expert validation essential before deployment.');
    if (phase === 'awareness') {
        if (intel.pressFreedom.level !== 'verified') needs.push('Verify media landscape and press freedom conditions with in-country contacts.');
        if (intel.trustEnvironment.level !== 'verified') needs.push('Validate trust assumptions with recent survey data or local intelligence.');
    } else if (phase === 'education_outreach') {
        needs.push('Confirm educational institution partnerships and curriculum entry points.');
        needs.push('Validate civil society engagement landscape and potential partner organisations.');
    } else {
        needs.push('Confirm governance framework compatibility with national regulatory environment.');
        needs.push('Validate international institution engagement pathways and political feasibility.');
    }
    return needs.slice(0, 3);
}

function generateThesis(country: string, actor: ActorType, objective: StrategicObjective, tier: number, archetype: string, dims: Record<string, number>, ambition: AmbitionLevel, dossier: CountryMinimumProfile, intel: CountryIntelligence): string {
    const actorLabel = ACTOR_LABELS[actor].toLowerCase();
    const objLabel = OBJECTIVE_LABELS[objective].toLowerCase();
    const digital = Math.round(dims.digital_maturity || 0);
    const trust = dossier.trust?.institutional_trust || 'unknown';
    const internet = dossier.internet?.users_pct;

    // Build thesis from real data points
    let context = '';
    if (internet != null) {
        context = digital > 60
            ? `With ${internet}% internet penetration and strong digital infrastructure, digital channels are viable from day one`
            : `At ${internet}% internet penetration and limited digital infrastructure, offline engagement must lead`;
    } else {
        context = digital > 60 ? 'Strong digital infrastructure enables multi-channel deployment' : 'Limited digital access requires offline-first engagement';
    }

    let trustClause = '';
    if (trust === 'high') trustClause = 'building on solid institutional trust';
    else if (trust === 'low') trustClause = 'working through low institutional trust by building credibility at community level';
    else if (trust === 'moderate') trustClause = 'building on moderate institutional trust while building grassroots support';
    else trustClause = 'operating with unverified trust dynamics that require early field validation';

    const agencyClause = dossier.space_capability?.agency_name
        ? ` ${dossier.space_capability.agency_name} provides the primary institutional anchor.`
        : '';

    return `This 15-year roadmap equips ${country}'s ${actorLabel} to pursue ${objLabel} through a phased, evidence-grounded strategy. Classified as a Tier ${tier} "${archetype}" environment: ${context}, while ${trustClause}. The ${ambition}-level ambition shapes the breadth of interventions across three progressive phases.${agencyClause}`;
}

// ── EXPORTS ──────────────────────────────────────────────────────────────────

export { ACTOR_LABELS, OBJECTIVE_LABELS };
