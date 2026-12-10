/**
 * compile_stakeholders.ts
 * 
 * Generates stakeholder_dump.json from:
 *   1. audited_dump.json (country profiles — GDP, demographics, space capabilities)
 *   2. Strategy Matrix VL 4.19.xlsx (strategic tools by tier/stakeholder/phase)
 * 
 * Usage: npx tsx scripts/compile_stakeholders.ts
 */

import * as fs from 'fs';
import * as path from 'path';

// ── Load audited country data ────────────────────────────────────────────────
const DB_PATH = path.resolve(__dirname, '../src/lib/database/audited_dump.json');
const OUT_PATH = path.resolve(__dirname, '../src/lib/database/stakeholder_dump.json');
const auditedDB: Record<string, any> = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));

// ── Tier classification (GNI thresholds from Strategy Matrix Legend) ─────────
function classifyTier(gdpPerCapita: number | undefined): 1 | 2 | 3 | 4 {
    if (!gdpPerCapita || gdpPerCapita < 1136) return 4;
    if (gdpPerCapita < 4496) return 3;
    if (gdpPerCapita < 13936) return 2;
    return 1;
}

const TIER_LABELS: Record<number, string> = {
    1: 'Global Sovereign',
    2: 'Strategic Contender',
    3: 'Development-Driven Specialist',
    4: 'Essential Customer',
};

const TIER_GNI: Record<number, string> = {
    1: '> $13,935',
    2: '$4,496 – $13,935',
    3: '$1,136 – $4,495',
    4: '< $1,136',
};

// ── Dominant cohort from median age ──────────────────────────────────────────
function dominantCohort(medianAge: number | null): 'A' | 'B' | 'C' {
    if (!medianAge || medianAge < 22) return 'A';
    if (medianAge < 42) return 'B';
    return 'C';
}

// ── SKM distribution estimation ──────────────────────────────────────────────
// Derived from trust levels + internet penetration + press freedom
function estimateSKM(d: any): { opponents_pct: number; neutral_pct: number; supporters_pct: number } {
    const sciTrust = d.trust?.science_trust || 'unknown';
    const instTrust = d.trust?.institutional_trust || 'unknown';
    const internetPct = d.internet?.users_pct || 30;
    const pressFreedom = d.communication_environment?.press_freedom_score || 40;

    // Base: most populations are neutral-leaning
    let opponents = 15;
    let supporters = 25;

    // High science trust → more supporters
    if (sciTrust === 'high') { supporters += 15; opponents -= 5; }
    else if (sciTrust === 'low') { opponents += 10; supporters -= 10; }

    // Low institutional trust → more opponents
    if (instTrust === 'low') { opponents += 8; supporters -= 5; }
    else if (instTrust === 'high') { supporters += 5; opponents -= 3; }

    // Low press freedom → more skepticism
    if (pressFreedom < 35) { opponents += 5; }

    // High internet → more awareness (fewer unaware neutrals, more decided)
    if (internetPct > 75) { supporters += 5; }
    else if (internetPct < 35) { opponents += 5; }

    // Clamp
    opponents = Math.max(5, Math.min(40, opponents));
    supporters = Math.max(10, Math.min(55, supporters));
    const neutral = 100 - opponents - supporters;

    return { opponents_pct: opponents, neutral_pct: neutral, supporters_pct: supporters };
}

// ── TEITAS priority by tier ──────────────────────────────────────────────────
function teitasPriority(tier: number, d: any): string[] {
    const instTrust = d.trust?.institutional_trust || 'unknown';
    if (tier === 1) return ['Transparency', 'Accountability', 'Sustainability'];
    if (tier === 2) return ['Tangible', 'Transparency', 'Inclusion'];
    if (tier === 3) return ['Tangible', 'Equity', 'Inclusion'];
    // Tier 4
    return ['Equity', 'Inclusion', 'Tangible'];
}

// ── Stakeholder actors from existing dossier data ────────────────────────────
function buildActors(iso3: string, d: any, tier: number): any[] {
    const actors: any[] = [];

    // Space agency (from audited data)
    if (d.space_capability?.agency_name) {
        actors.push({
            name: d.space_capability.agency_name,
            type: 'space_agency',
            relevance: 'primary',
            engagement_phase: 1,
            skm_box_primary: 9, // Champions by definition
            note: d.space_capability.agency_established
                ? `Established ${d.space_capability.agency_established}`
                : undefined,
        });
    }

    // Government (always present)
    actors.push({
        name: `Government of ${iso3}`,
        type: 'government',
        relevance: 'primary',
        engagement_phase: 1,
        skm_box_primary: d.trust?.institutional_trust === 'high' ? 6 : 5,
        note: `Institutional trust: ${d.trust?.institutional_trust || 'unknown'}`,
    });

    // Academia sector
    if (tier <= 2 || d.space_capability?.capability_tier?.includes('1') || d.space_capability?.capability_tier?.includes('2')) {
        actors.push({
            name: 'National Research & University Sector',
            type: 'academia',
            relevance: tier <= 2 ? 'primary' : 'secondary',
            engagement_phase: 2,
            skm_box_primary: 8,
            note: d.trust?.science_trust === 'high' ? 'High science trust — strong messenger potential' : undefined,
        });
    }

    // Private sector (Tier 1 & 2 have meaningful private space industries)
    if (tier <= 2) {
        actors.push({
            name: 'Private Space & Tech Sector',
            type: 'private_sector',
            relevance: 'secondary',
            engagement_phase: 2,
            skm_box_primary: 6,
        });
    }

    // NGO/Civil Society (all tiers, higher relevance in Tier 3-4)
    actors.push({
        name: 'Civil Society & NGOs',
        type: 'ngo',
        relevance: tier >= 3 ? 'primary' : 'secondary',
        engagement_phase: 1,
        skm_box_primary: tier >= 3 ? 2 : 5,
        note: tier >= 3 ? 'Critical for grassroots trust-building in developing contexts' : undefined,
    });

    // International institutions (higher relevance in Tier 3-4)
    if (tier >= 3) {
        actors.push({
            name: 'UNOOSA / International Bodies',
            type: 'international_institution',
            relevance: 'primary',
            engagement_phase: 1,
            skm_box_primary: 8,
            note: 'Key capacity-building partner for emerging space nations',
        });
    }

    return actors;
}

// ── Applicable strategies from Excel matrix (hard-coded subset) ──────────────
// Instead of bundling 91 rows, we filter to the 3-5 most applicable per tier
const STRATEGY_BANK: any[] = [
    // Phase 1 — All Tiers
    { phase: 'Phase 1: Awareness', stakeholder: 'Government', tool: 'National Space Communication Strategy', timeline: 'Year 1', benefit: 'Establishes unified national narrative', skm_boxes: [1,2,5], media: 'Policy documents; government media', tier_filter: 'all' },
    { phase: 'Phase 1: Awareness', stakeholder: 'NGO', tool: 'Social Media Platform Selection Toolkit', timeline: 'Year 1', benefit: 'Extends reach to excluded communities', skm_boxes: [1,2], media: 'Facebook; Instagram; WhatsApp; TikTok', tier_filter: 'all' },
    { phase: 'Phase 1: Awareness', stakeholder: 'NGO', tool: 'Trusted Voices Identification & Cultivation', timeline: 'Year 1–2', benefit: 'Community-rooted voices build authentic engagement', skm_boxes: [1,2], media: 'Community media; local radio; social media', tier_filter: 'all' },
    { phase: 'Phase 1: Awareness', stakeholder: 'All Stakeholders', tool: '"Why Space Matters" Campaign Toolkit', timeline: 'Year 1–2', benefit: 'Connects space exploration to everyday concerns', skm_boxes: [2,3], media: 'Community media; local broadcast; social media', tier_filter: 'all' },
    { phase: 'Phase 1: Awareness', stakeholder: 'All Stakeholders', tool: 'Transparency, Inclusivity & Sustainability Principles', timeline: 'Year 1', benefit: 'Builds trust with marginalised communities', skm_boxes: [1,4], media: 'NGO channels; policy documents; local events', tier_filter: 'all' },

    // Phase 1 — Tier 1 & 2 specific
    { phase: 'Phase 1: Awareness', stakeholder: 'Private Companies', tool: 'Company Profile Segmentation (Upstream/Midstream/Downstream)', timeline: 'Year 1', benefit: 'Tailors communication to actual role in space value chain', skm_boxes: [2,3], media: 'Industry reports; LinkedIn; professional networks', tier_filter: '1_2' },
    { phase: 'Phase 1: Awareness', stakeholder: 'Private Companies', tool: 'Signaling Theory Framework', timeline: 'Year 1–2', benefit: 'Builds institutional credibility and transparency', skm_boxes: [4,5], media: 'LinkedIn; industry reports; investor communications', tier_filter: '1_2' },
    { phase: 'Phase 1: Awareness', stakeholder: 'Space Agencies', tool: 'Storytelling & Narrative Design Framework', timeline: 'Year 1–2', benefit: 'Creates emotional connection to space missions', skm_boxes: [2,3,5,6], media: 'Documentary; social media; TV/streaming', tier_filter: '1_2' },

    // Phase 2 — All Tiers
    { phase: 'Phase 2: Education & Outreach', stakeholder: 'Academia', tool: 'University Partnership & Co-Creation Toolkit', timeline: 'Year 2–5', benefit: 'Leverages academic credibility for public education', skm_boxes: [3,5,6], media: 'Conferences; open-access journals; university media', tier_filter: 'all' },
    { phase: 'Phase 2: Education & Outreach', stakeholder: 'Space Agencies', tool: 'Open Data & Citizen Science Portal', timeline: 'Year 2–5', benefit: 'Demonstrates transparency and invites public participation', skm_boxes: [5,6,8], media: 'Web platforms; apps; social media', tier_filter: 'all' },
    { phase: 'Phase 2: Education & Outreach', stakeholder: 'Government', tool: 'National Space Education Curriculum Integration', timeline: 'Year 2–5', benefit: 'Embeds space literacy into formal education system', skm_boxes: [2,3], media: 'School curricula; teacher training; educational apps', tier_filter: 'all' },

    // Phase 2 — Tier 3 & 4 specific
    { phase: 'Phase 2: Education & Outreach', stakeholder: 'International Institutions', tool: 'UNOOSA Capacity-Building Fellowship', timeline: 'Year 2–5', benefit: 'Provides direct technical and institutional support', skm_boxes: [2,3,5], media: 'UN platforms; training programs; regional workshops', tier_filter: '3_4' },
    { phase: 'Phase 2: Education & Outreach', stakeholder: 'NGO', tool: 'Community Space Benefits Mapping', timeline: 'Year 2–4', benefit: 'Connects satellite data to local agricultural/health needs', skm_boxes: [1,2,3], media: 'Community radio; local events; mobile messaging', tier_filter: '3_4' },

    // Phase 3 — All Tiers
    { phase: 'Phase 3: Long-Term Support', stakeholder: 'Government', tool: 'National Space Policy Review & Update Cycle', timeline: 'Year 5+', benefit: 'Institutionalises continuous policy improvement', skm_boxes: [7,8,9], media: 'Policy documents; parliamentary briefings', tier_filter: 'all' },
    { phase: 'Phase 3: Long-Term Support', stakeholder: 'All Stakeholders', tool: 'MEAL Framework (Monitoring, Evaluation, Accountability, Learning)', timeline: 'Year 5+', benefit: 'Ensures long-term accountability and evidence-based iteration', skm_boxes: [7,8,9], media: 'Annual reports; dashboards; stakeholder forums', tier_filter: 'all' },

    // Phase 3 — Tier 1 & 2 specific
    { phase: 'Phase 3: Long-Term Support', stakeholder: 'Private Companies + Investors', tool: 'ESG & Space Sustainability Reporting Framework', timeline: 'Year 5+', benefit: 'Aligns space industry with global sustainability standards', skm_boxes: [4,5,7,8], media: 'Investor reports; ESG platforms; professional conferences', tier_filter: '1_2' },
];

function filterStrategies(tier: number): any[] {
    return STRATEGY_BANK.filter(s => {
        if (s.tier_filter === 'all') return true;
        if (s.tier_filter === '1_2' && tier <= 2) return true;
        if (s.tier_filter === '3_4' && tier >= 3) return true;
        return false;
    }).map(s => ({
        phase: s.phase,
        stakeholder: s.stakeholder,
        tool: s.tool,
        timeline: s.timeline,
        benefit: s.benefit,
        skm_boxes: s.skm_boxes,
        media: s.media,
    }));
}

// ── MAIN COMPILATION ─────────────────────────────────────────────────────────
const result: Record<string, any> = {};
let count = 0;

for (const [iso3, d] of Object.entries(auditedDB)) {
    const gdp = d.gdp_per_capita;
    const tier = classifyTier(gdp);
    
    // Extract median age
    const ageNote = d.demographics?.age_profile_note || '';
    const medianMatch = ageNote.match(/median age (\d+\.?\d*)/i);
    const medianAge = medianMatch ? parseFloat(medianMatch[1]) : null;

    const profile = {
        archetype: {
            tier,
            tier_label: TIER_LABELS[tier],
            gni_bracket: TIER_GNI[tier],
            skm_distribution: estimateSKM(d),
            dominant_cohort: dominantCohort(medianAge),
            teitas_priority: teitasPriority(tier, d),
        },
        actors: buildActors(iso3, d, tier),
        applicable_strategies: filterStrategies(tier),
        confidence: (d.trust && d.space_capability ? 'moderate' : 'limited') as string,
    };

    result[iso3] = profile;
    count++;
}

fs.writeFileSync(OUT_PATH, JSON.stringify(result, null, 0), 'utf-8');
const sizeKB = Math.round(fs.statSync(OUT_PATH).size / 1024);
console.log(`✓ Compiled ${count} stakeholder profiles → stakeholder_dump.json (${sizeKB} KB)`);

// Spot check
['USA', 'BRA', 'EGY', 'RWA', 'DZA'].forEach(iso => {
    const p = result[iso];
    console.log(`  ${iso}: Tier ${p.archetype.tier} (${p.archetype.tier_label}), ${p.actors.length} actors, ${p.applicable_strategies.length} strategies, cohort ${p.archetype.dominant_cohort}`);
});
