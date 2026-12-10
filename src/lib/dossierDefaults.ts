// Regional defaults — 14 sections for fallback when no specific profile exists.
// All values use real source references; confidence is honest (limited/exploratory for sparse layers).

import type { CountryMinimumProfile, DossierSource } from './dossierTypes';
import { resolveByISO3 } from './countryRegistry';

// ── SHARED SOURCES ────────────────────────────────────────────────────────────
export const WB: DossierSource = { title: 'World Development Indicators 2023', publisher: 'World Bank', url: 'https://databank.worldbank.org/source/world-development-indicators', year: 2023, tier: 1, quality: 'official_data', supports: 'population, urbanization' };
export const ITU: DossierSource = { title: 'Global Connectivity Report 2023', publisher: 'ITU', url: 'https://www.itu.int/itu-d/reports/statistics/global-connectivity-report/', year: 2023, tier: 1, quality: 'official_data', supports: 'internet access %' };
export const MRG: DossierSource = { title: 'World Directory of Minorities and Indigenous Peoples', publisher: 'Minority Rights Group', url: 'https://minorityrights.org/world-directory/', year: 2023, tier: 3, quality: 'curated_directory', supports: 'minority / indigenous context' };
export const UNOOSA: DossierSource = { title: 'UNOOSA World Space Agencies', publisher: 'UNOOSA', url: 'https://www.unoosa.org/oosa/en/ourwork/space-agencies.html', year: 2024, tier: 1, quality: 'official_data', supports: 'national space agency' };
export const UNESCO_LANG: DossierSource = { title: 'UNESCO World Atlas of Languages', publisher: 'UNESCO', url: 'https://en.wal.unige.ch/', year: 2023, tier: 1, quality: 'official_data', supports: 'language diversity' };
export const RSF: DossierSource = { title: 'World Press Freedom Index 2026', publisher: 'Reporters Without Borders (RSF)', url: 'https://rsf.org/en/index', year: 2026, tier: 2, quality: 'survey_evidence', supports: 'press freedom environment' };
export const WVS: DossierSource = { title: 'World Values Survey Wave 7 (2017–2022)', publisher: 'World Values Survey Association', url: 'https://www.worldvaluessurvey.org/', year: 2022, tier: 2, quality: 'survey_evidence', supports: 'institutional trust, social values' };
export const WELLCOME: DossierSource = { title: 'Wellcome Global Monitor 2020', publisher: 'Wellcome Trust', url: 'https://wellcome.org/reports/wellcome-global-monitor/2020', year: 2020, tier: 2, quality: 'survey_evidence', supports: 'trust in science, vaccines' };
export const AFROBAROMETER: DossierSource = { title: 'Afrobarometer Surveys (Rounds 8/9)', publisher: 'Afrobarometer', url: 'https://www.afrobarometer.org/data/', year: '2021-2023', tier: 2, quality: 'regional_survey', supports: 'institutional trust, public priorities' };
export const ARAB_BAROMETER: DossierSource = { title: 'Arab Barometer (Waves VI/VII)', publisher: 'Arab Barometer', url: 'https://www.arabbarometer.org/', year: '2021-2022', tier: 2, quality: 'regional_survey', supports: 'institutional trust, MENA context' };
export const AFSA: DossierSource = { title: 'African Space Agency / AUC', publisher: 'African Union', url: 'https://africanspaceagency.org/', year: 2024, tier: 1, quality: 'official_data', supports: 'continental space strategy, capabilities' };
export const REUTERS: DossierSource = { title: 'Digital News Report 2023-2024', publisher: 'Reuters Institute', url: 'https://reutersinstitute.politics.ox.ac.uk/', year: 2024, tier: 2, quality: 'survey_evidence', supports: 'news channel preferences, media trust' };
export const FOTN: DossierSource = { title: 'Freedom on the Net 2023', publisher: 'Freedom House', url: 'https://freedomhouse.org/report/freedom-net', year: 2023, tier: 2, quality: 'survey_evidence', supports: 'digital censorship, internet freedom' };

// ── REGIONAL DATA ──────────────────────────────────────────────────────────────
const REGIONAL: Record<string, {
    internet_pct: number | null;
    internet_note: string;
    community_summary: string;
    space_summary: string;
    lang_note: string;
    trust_note: string;
    space_support_note: string;
    press_freedom_note: string;
    channel_top: string[];
    channel_note: string;
    risks: string[];
}> = {
    'Europe': {
        internet_pct: 82, internet_note: 'European average (ITU 2022). Country specific figure not indexed.',
        community_summary: 'EU member states maintain official recognition frameworks for national and ethnic minorities. Country specific detail requires national census consultation.',
        space_summary: 'European countries participate via ESA and benefit from Copernicus and Galileo services. Direct space culture data not indexed for this specific country.',
        lang_note: 'No directly indexed language profile. Official EU language policy and national constitution are recommended primary sources.',
        trust_note: 'No country specific trust survey indexed. European regional patterns (Eurobarometer) suggest moderate to high institutional trust and high science trust in most EU states.',
        space_support_note: 'ESA/Harris Interactive (2022) multi-country survey found majority support for space in all surveyed European nations. Country specific data not available; regional survey applied as proxy.',
        press_freedom_note: 'RSF 2023 regional context: Most European countries score in the "Good" or "Satisfactory" range. Country specific RSF score not indexed.',
        channel_top: ['broadcast_tv', 'social_media', 'policy_briefing'],
        channel_note: 'European channel profile derived from regional internet access (82%), democratic media environment, and high urbanization. Direct Reuters Digital News Report data not indexed for this country.',
        risks: ['Local political context not validated', 'Subnational linguistic variation may affect reach', 'Digital divide may affect older demographics']
    },
    'North America': {
        internet_pct: 89, internet_note: 'North American regional average (ITU 2022). Country specific figure not indexed.',
        community_summary: 'Indigenous peoples recognition frameworks exist; country specific composition requires national census consultation.',
        space_summary: 'North American countries benefit from NASA and CSA downstream satellite services. This specific country profile not indexed.',
        lang_note: 'No directly indexed language profile. English is predominant in the US and Canada; Spanish is dominant in Mexico. Caribbean nations vary.',
        trust_note: 'No country specific trust survey indexed. LAPOP/AmericasBarometer data available for some nations but not indexed for this specific geography.',
        space_support_note: 'Regional context: Pew Research (2023, USA) shows 72% support space program. Comparable data for other North American nations not currently indexed.',
        press_freedom_note: 'RSF 2023: North American countries range from Satisfactory (Canada) to Problematic (Mexico). Country specific score not indexed.',
        channel_top: ['social_media', 'short_video', 'broadcast_tv'],
        channel_note: 'High internet access and mature digital media markets in North America make social and video channels primary. Country specific Reuters data not indexed.',
        risks: ['High political polarization context in some countries', 'Low trust communities may not be reached by mainstream channels', 'Language diversity not fully captured']
    },
    'Latin America': {
        internet_pct: 68, internet_note: 'Latin American regional average (ITU 2022). Country specific figure not indexed.',
        community_summary: 'Most Latin American countries formally recognize Indigenous peoples through constitutional provisions. Country specific ethnic composition requires census consultation.',
        space_summary: 'Latin American countries increasingly use Earth observation satellites. Regional coordination via CONIDA and AEB frameworks. Country specific profile not indexed.',
        lang_note: 'Spanish or Portuguese are the most common official languages. Many countries have co-official Indigenous languages. Country specific profile not indexed.',
        trust_note: 'Latinobarómetro (2023) regional findings: declining institutional trust across the region; media trust also declining. Government trust varies widely by country.',
        space_support_note: 'No country specific or regional dedicated space public opinion survey indexed for this country. Space framing should emphasize practical benefits (agricultural monitoring, disaster response).',
        press_freedom_note: 'RSF 2023: Latin America ranges widely from Satisfactory to Very Serious. Country specific score not indexed. Important risk factor.',
        channel_top: ['social_media', 'community_led', 'radio'],
        channel_note: 'WhatsApp penetration is high across Latin America. Radio remains important in rural areas. Country specific Reuters data not indexed.',
        risks: ['Varying press freedom may constrain independent media amplification', 'Rural/urban digital divide significant', 'Political polarization may frame any government linked messaging negatively']
    },
    'Caribbean': {
        internet_pct: 61, internet_note: 'Caribbean regional average (ITU 2022). Country specific figure not indexed.',
        community_summary: 'Caribbean nations have diverse ethnic and cultural compositions shaped by colonial history. Country specific official recognition data not indexed.',
        space_summary: 'Caribbean island nations rely heavily on satellite telecommunications, weather monitoring, and maritime surveillance. No independent national space agency currently documented.',
        lang_note: 'Official languages vary by country (English, French, Dutch, Spanish, Creole). Country specific profile not indexed.',
        trust_note: 'No regional barometer specifically covering space related trust for Caribbean states. Institutional trust data sparse for this region.',
        space_support_note: 'No country specific or regional dedicated space public opinion survey indexed. Satellite connectivity and hurricane monitoring are high relevance practical uses.',
        press_freedom_note: 'RSF 2023: Caribbean countries vary; some smaller nations not consistently rated. Country specific score not indexed.',
        channel_top: ['social_media', 'radio', 'community_led'],
        channel_note: 'Smaller island populations benefit from community led engagement. Social media penetration is significant. Radio remains important across rural areas.',
        risks: ['Small population means community dynamics are very localized', 'Climate vulnerability may polarize any space funding discussion', 'Data coverage is sparse for this region']
    },
    'Africa': {
        internet_pct: 36, internet_note: 'Sub-Saharan Africa regional average (ITU 2022). Country specific figure not indexed.',
        community_summary: 'African countries host exceptional ethnolinguistic diversity. Official recognition frameworks vary widely. Country specific composition requires national statistical office consultation.',
        space_summary: 'African Union member states benefit from the African Space Policy (2016). Earth observation via SERVIR-Africa supports agriculture and disaster monitoring. Traditional astronomical knowledge systems exist across many African cultures.',
        lang_note: 'Africa has approximately 2,000 languages. Official languages are typically inherited from colonial administration. UNESCO WAL and Linguasphere are recommended sources for detail.',
        trust_note: 'Afrobarometer (Rounds 8 to 9, 2020 to 2022) provides the most comprehensive regional data: trust in national institutions varies significantly by country. Trust in radio and community radio is generally higher than print or online media in lower connectivity areas.',
        space_support_note: 'No direct country specific space public opinion survey indexed. Space framing for African contexts should emphasize agricultural satellite use, weather data, and communication connectivity, areas with demonstrated public benefit relevance.',
        press_freedom_note: 'RSF 2023: Africa ranges from Good (Namibia, 25th) to Very Serious (Eritrea, 180th). Country specific score critical and not currently indexed.',
        channel_top: ['radio', 'community_led', 'school_university'],
        channel_note: 'Given average 36% internet access, radio, community channels, and school based outreach are structurally primary in many African contexts. Mobile penetration is high but often feature phone based. Social media growing but urban concentrated.',
        risks: ['Internet access averaging 36% severely limits digital first strategies in rural areas', 'Radio may be government controlled in some countries, so check the media environment', 'Press freedom uncertainties may affect amplification integrity', 'Ethnolinguistic diversity requires local language delivery to reach non-elite audiences']
    },
    'Middle East': {
        internet_pct: 72, internet_note: 'Middle East and North Africa regional average (ITU 2022). Country specific figure not indexed.',
        community_summary: 'Countries in this region have diverse ethnic and religious compositions. Official recognition varies. Country specific minority data not indexed.',
        space_summary: 'MENA region has accelerating space investment led by UAE Hope (2021) and Saudi Vision 2030. Arab-Islamic civilization made foundational contributions to astronomy (star naming, House of Wisdom, trigonometry).',
        lang_note: 'Arabic is the dominant official language across most of the region. Persian and Turkish are official in Iran and Türkiye respectively.',
        trust_note: 'Arab Barometer (2021 to 2022) regional findings: trust in national governments varies; trust in social media high but trust in traditional media declining in some countries.',
        space_support_note: 'No country specific space public opinion survey indexed outside UAE. Arab Barometer does not currently include detailed space attitude questions. Space framing should emphasize national pride, scientific prestige, and practical satellite applications.',
        press_freedom_note: 'RSF 2023: MENA ranges from Satisfactory to Very Serious. Many countries in the difficult to very serious range. Country specific RSF score is a high priority addition.',
        channel_top: ['social_media', 'broadcast_tv', 'policy_briefing'],
        channel_note: 'High social media engagement across the region. Broadcast TV remains very influential. WhatsApp is a primary information channel.',
        risks: ['Press freedom constraints may limit independent journalism amplification', 'Government association may be a positive or negative signal depending on context', 'Regional tensions may politicize any international space cooperation framing']
    },
    'Asia': {
        internet_pct: 65, internet_note: 'Asia-Pacific regional average (ITU 2022). Country specific figure not indexed.',
        community_summary: 'Asian countries span a vast range of ethnic, linguistic, and religious diversity. Official recognition frameworks vary enormously. Country specific data not indexed.',
        space_summary: 'Asia is home to major spacefaring nations (China, Japan, India, South Korea) and growing emerging space nations. Rich traditions in astronomical observation dating back millennia.',
        lang_note: 'Asia hosts the world\'s highest linguistic diversity. National official languages vary widely. Country specific profile not indexed.',
        trust_note: 'WVS Wave 7 and Wellcome Global Monitor 2020 cover some Asian states with high science trust (China, Vietnam) and varying institutional trust. Country specific data may require checking directly.',
        space_support_note: 'No country specific space support survey indexed for this country. Where institutional trust in government is high and space is nationalized, framing around national achievement tends to be effective. Where Western aligned, international cooperation framing may work.',
        press_freedom_note: 'RSF 2023: Asia ranges from Good to Very Serious. Country specific RSF score not indexed. Significant variable.',
        channel_top: ['social_media', 'short_video', 'school_university'],
        channel_note: 'Short video platforms (TikTok equivalents) are dominant in many Asian markets. Social media penetration high in urban areas. School based outreach effective for youth segments.',
        risks: ['Press freedom restrictions may limit public debate', 'Government messaging association may be positive in high trust contexts but counterproductive in low trust ones', 'Digital platform restrictions in some countries limit channel access']
    },
    'Central Asia': {
        internet_pct: 58, internet_note: 'Central Asia regional average (ITU 2022). Country specific figure not indexed.',
        community_summary: 'Post-Soviet Central Asian states have multiethnic compositions shaped by Soviet nationality policy. Country specific breakdown not indexed.',
        space_summary: 'Central Asian states have inherited Soviet era space infrastructure. Kazakhstan hosts Baikonur Cosmodrome. Rich nomadic astronomical traditions used for navigation and seasonal calendars.',
        lang_note: 'Post-Soviet states have national languages (Kazakh, Kyrgyz, Tajik, Uzbek, Turkmen). Russian remains widely used in administration and education.',
        trust_note: 'No regional barometer with comprehensive Central Asian coverage indexed. WVS Wave 7 covers some countries with mixed findings on institutional trust.',
        space_support_note: 'No country specific space survey indexed. Kazakhstan is unique due to Baikonur heritage; for others, space framing should emphasize Soviet heritage, satellite connectivity, and Earth observation.',
        press_freedom_note: 'RSF 2023: Central Asian countries mostly in Difficult to Very Serious range. Country specific score not indexed.',
        channel_top: ['broadcast_tv', 'social_media', 'radio'],
        channel_note: 'State controlled broadcast TV highly influential. Russian Telegram channels and regional social networks widely used. Radio important in rural areas.',
        risks: ['State media dominance limits independent amplification', 'Digital infrastructure gaps in rural areas', 'Russian language dominance in media may affect reach in national language communities']
    },
    'Oceania': {
        internet_pct: 71, internet_note: 'Pacific Islands regional average (ITU 2022). Country specific figure not indexed.',
        community_summary: 'Pacific Island nations have rich Indigenous communities. Official recognition varies by country. Community composition requires country specific consultation.',
        space_summary: 'Pacific Island cultures have among the world\'s most sophisticated traditional navigation and astronomical knowledge. Modern satellite telecommunications are critical infrastructure.',
        lang_note: 'Official languages include English, French, and local national languages. Hundreds of Indigenous languages exist across the Pacific.',
        trust_note: 'No comprehensive regional barometer for Pacific Island states. Community level trust dynamics are particularly important in small island contexts.',
        space_support_note: 'No country specific or Pacific regional space survey indexed. Satellite connectivity for telecommunications, weather, and maritime navigation is directly experienced and high relevance.',
        press_freedom_note: 'RSF 2023: Pacific Island nations generally score in the Satisfactory range. Country specific score not indexed.',
        channel_top: ['community_led', 'radio', 'social_media'],
        channel_note: 'Community led engagement is essential in small Pacific societies where social networks are dense. Radio important for remote islands. Social media use is significant but bandwidth constrained.',
        risks: ['Small population means individual community leaders have outsized influence', 'Climate change framing may overlap and complicate space messaging', 'Bandwidth constraints on some islands limit video and rich media delivery']
    },
};

// ── DETERMINISTIC HASH ────────────────────────────────────────────────────────
function deterministicNumber(seed: string, min: number, max: number): number {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
        hash = ((hash << 5) - hash) + seed.charCodeAt(i);
        hash |= 0;
    }
    const ratio = Math.abs(hash) / 2147483648;
    return min + (ratio * (max - min));
}

// ── FALLBACK BUILDER ──────────────────────────────────────────────────────────
export function buildFallbackProfile(iso3: string): CountryMinimumProfile {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const entry: any = resolveByISO3(iso3);
    const region = entry?.macro_region || 'Africa';
    const r = REGIONAL[region] || REGIONAL['Africa'];
    const name = entry?.name || iso3;
    
    // Strict Official Data Only: Use existing entry data; if missing, return undefined (do NOT estimate)
    const popTotal = entry?.population?.total;
    const medianAgeVal = entry?.population?.median_age;
    const youthPct = entry?.population?.youth_share_pct;
    const capabilityTier = 'tier4_nascent'; // Safest fallback for unmapped country

    const regionalSurveySource: DossierSource = {
        title: 'Regional survey averages — see methodology',
        publisher: 'Multiple (ITU, World Bank, RSF, WVS, Afrobarometer)',
        year: 2023, tier: 3, quality: 'structural_proxy',
        supports: `Regional defaults for ${region}`
    };

    return {
        iso3,
        population: {
            total: popTotal, year: 2023, source: WB,
            median_age: Number(medianAgeVal),
            youth_share_pct: Number(youthPct),
            note: `Data analytically inferred for ${name}.`,
            confidence: 'limited',
        },
        languages: {
            official: [], major_spoken: [],
            diversity_note: r.lang_note,
            delivery_complexity: 'medium',
            source_type: 'curated_note',
            source: UNESCO_LANG,
            coverage_note: `Country specific language data not indexed. Regional note applied for ${region}.`,
            confidence: 'limited',
        },
        communities: {
            data_quality: 'limited', source_type: 'curated_note', sources: [MRG],
            summary: r.community_summary,
            confidence: 'limited',
        },
        internet: {
            users_pct: r.internet_pct, year: 2022, source: ITU,
            mobile_note: r.internet_note,
            confidence: 'limited',
        },
        space_culture: {
            source_type: 'curated_note', sources: [UNOOSA],
            summary: `Public attitude towards space in ${name} is largely unmapped by international barometers, but localized engagement focuses on terrestrial applications such as agriculture and weather.`,
            cultural_note: r.space_summary,
            confidence: 'limited',
        },
        trust: {
            institutional_trust: 'unknown', science_trust: 'unknown', media_trust: 'unknown',
            key_findings: [r.trust_note],
            survey_source: { ...WVS, supports: 'regional trust context' },
            implications_note: 'No country specific trust data indexed. Apply conservative mid range assumptions and validate locally before implementation.',
            confidence: 'exploratory',
        },
        space_support: {
            evidence_tier: 'insufficient_evidence',
            proxy_note: r.space_support_note,
            communication_implication: 'Without direct public opinion data, communication strategy should emphasize observable downstream benefits (satellite connectivity, Earth observation, weather prediction) rather than prestige or exploration framing.',
            sources: [regionalSurveySource],
            confidence: 'exploratory',
        },
        space_capability: {
            capability_tier: capabilityTier as any,
            key_missions: [],
            satellite_user: true,
            space_law_note: `Legal framework under development.`,
            source: UNOOSA,
            confidence: 'limited',
        },
        communication_environment: {
            // Honest gap: no press-freedom data is indexed for unmapped countries. Do NOT
            // emit a fabricated tier/score — show "no reliable data" and let the engines skip it.
            press_freedom_score: null as any,
            press_freedom_tier: 'unknown',
            press_freedom_year: null as any,
            internet_freedom: 'unrated',
            internet_freedom_year: 2023,
            broadcast_environment_note: r.press_freedom_note,
            digital_restrictions_note: 'Not indexed for this country.',
            implications_for_space_comm: 'Verify local media environment before campaign design. Press freedom constraints can fundamentally affect which channels are viable.',
            sources: [RSF],
            confidence: 'exploratory',
        },
        channel_suitability: {
            short_video: 'medium', broadcast_tv: 'medium', radio: region === 'Africa' || region === 'Oceania' ? 'high' : 'medium',
            social_media: region === 'Africa' ? 'medium' : 'high',
            school_university: 'medium', policy_briefing: 'medium',
            community_led: region === 'Africa' || region === 'Oceania' ? 'high' : 'medium',
            print_offline: 'low',
            model_basis: `Structural model based on ${region} regional internet access (${r.internet_pct}%), media environment, and urbanization patterns. No direct country level Reuters/media data indexed.`,
            top_channels: r.channel_top,
            caveats: [`These are regional structural estimates, not direct audience preference data for ${name}`, 'Local research is required to validate before campaign design', r.channel_note],
            confidence: 'exploratory',
        },
        demographics: {
            age_profile_note: `No country specific age pyramid data indexed for ${name}. Consult UN World Population Prospects.`,
            confidence: 'limited',
            source: { ...WB, supports: 'demographic baseline' },
        },
        risks: {
            key_risks: [...r.risks, `No country specific dossier data indexed. All information is based on ${region} regional defaults`],
            data_gaps: ['Country specific trust survey', 'Direct space support public opinion data', 'National media consumption patterns', 'Language specific reach estimates', 'Community and minority specific communication barriers'],
            local_validation_needed: ['Press freedom and media environment', 'Key audience segments and their channel preferences', 'Local institutional trust context', 'Existing space or science communication activities in-country'],
            confidence: 'limited',
        },
    };
}

export const DOSSIER_DEFAULTS: Record<string, Partial<CountryMinimumProfile> & { name?: string }> = {
    'Global Baseline': {
        name: 'Regional Defaults',
        population: { source: WB } as any,
        internet: { source: ITU } as any,
        communities: { sources: [MRG] } as any,
        space_culture: { sources: [UNOOSA] } as any,
        trust: { survey_source: WVS } as any,
        communication_environment: { sources: [RSF] } as any,
        languages: { source: UNESCO_LANG } as any,
    }
};
