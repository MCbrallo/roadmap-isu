/**
 * Shared glossary. The single source of truth for every term, score and framework
 * the product shows the reader, so the online dossier, the country PDF and the
 * strategy PDF never drift. Each entry carries a one line definition for tooltips
 * and short "what it is" plus "how to use it" text for the printed glossary pages
 * and the per play explanation blocks.
 *
 * Copy rule for this file: simple, natural, professional language. No hyphens or
 * dashes in visible text.
 */

export interface GlossaryEntry {
    /** Canonical display name. */
    term: string;
    /** Full expansion when the term is an acronym, otherwise omitted. */
    expansion?: string;
    /** One line, plain language. Used for hover tooltips and micro hints. */
    short: string;
    /** A sentence or two on what it actually is. */
    whatItIs: string;
    /** How the reader should use or read it. */
    howToUse: string;
    /** Where it comes from, when relevant. */
    source?: string;
}

// Keyed by a lowercase slug so callers can match a metric label or a play name.
export const GLOSSARY: Record<string, GlossaryEntry> = {
    cfi: {
        term: 'Communication Feasibility Index',
        expansion: 'CFI',
        short: 'How feasible space communication is here, from 0 to 100, where higher is easier.',
        whatItIs: 'A single 0 to 100 score that combines four things a campaign depends on: internet reach, the share of young people, press freedom, and public trust in science. When an input is not covered by its source, the score is computed over the available inputs and rescaled to 100; it is never treated as the worst band. Countries with too few sourced inputs show no reliable data and carry no band.',
        howToUse: 'Read it as the starting difficulty. A high score means the ground is favourable, a low score means you will need to lean on offline channels and trust building first. The bands read as fractions of the scale: T1 means three quarters or more, T2 more than half, T3 under half but above a third, T4 below that. A score marked as partial inputs rests on fewer components and should be read with more caution.',
        source: 'ROADMAP Communication Feasibility Index, built from World Bank and ITU data, the Reporters Without Borders World Press Freedom Index 2026, and survey data.',
    },
    feasibility: {
        term: 'Feasibility',
        short: 'The same thing as the CFI score, from 0 to 100, where higher is easier.',
        whatItIs: 'The headline label for the Communication Feasibility Index on the cover and KPI strips.',
        howToUse: 'Higher is easier. Pair it with the risk score, which moves the other way.',
        source: 'ROADMAP Communication Feasibility Index.',
    },
    confidence: {
        term: 'Confidence',
        short: 'How much of this is backed by measured data rather than estimates.',
        whatItIs: 'The share of the underlying country data that comes from a direct measured source, as opposed to a regional proxy or an honest gap.',
        howToUse: 'High confidence means you can act on the numbers. Low confidence means validate locally before you commit budget.',
    },
    readiness: {
        term: 'Readiness',
        short: 'Whether the evidence and stakeholders support launching now.',
        whatItIs: 'A go or wait verdict based on five checks: the evidence base, verified stakeholders, a trust signal, whether the critical unknowns are cleared, and the available execution data.',
        howToUse: 'Read the verdict first, then the blockers. Ready means you can begin, Validate first means close the gaps shown, Not yet means hold.',
    },
    risk: {
        term: 'Communication risk',
        short: 'How likely censorship, distrust or reach problems are, from 0 to 100, where higher is worse.',
        whatItIs: 'A 0 to 100 composite of four dimensions: censorship and media restriction, public distrust, gaps in reach, and economic constraints.',
        howToUse: 'Higher is worse, the opposite of feasibility. Use the top driver to see which dimension to manage first.',
    },
    peak_reach: {
        term: 'Peak reach',
        short: 'The largest audience one channel could plausibly reach here.',
        whatItIs: 'A modelled estimate of the biggest single channel audience, based on connectivity and media use.',
        howToUse: 'Treat it as directional, not a guarantee. It is a modelled figure, so confirm in country before planning spend.',
    },
    cost_per_1k: {
        term: 'Cost per 1k',
        short: 'A modelled cost to reach one thousand people, set against local income.',
        whatItIs: 'An estimate of what it costs to reach a thousand people, indexed to local GDP so it is comparable across countries.',
        howToUse: 'Use it to compare relative cost, not as a quote. It is modelled, so validate with local media rates.',
    },
    net_trust: {
        term: 'Net trust',
        short: 'The percent who trust minus the percent who distrust.',
        whatItIs: 'A simple balance of opinion. A positive number means trust outweighs distrust, a negative number means the reverse.',
        howToUse: 'Use it to judge how receptive the public is before you choose messengers and tone.',
    },
    tier: {
        term: 'Tier',
        short: 'The country space capability tier, from 1 (leading) to 4 (nascent).',
        whatItIs: 'A classification of how developed the national space sector is, which sets the strategic starting point.',
        howToUse: 'It decides which plays apply. Tier 1 and 2 nations can run advanced plays; Tier 3 and 4 nations start with foundational ones.',
    },
    archetype: {
        term: 'Archetype',
        short: 'The strategic starting profile the engine assigns from the country data.',
        whatItIs: 'A named profile that captures the country posture toward space communication, used to pick a fitting set of plays.',
        howToUse: 'Read it as the persona the plan is tuned for. It explains why this country gets these plays and not others.',
    },
    play: {
        term: 'Play',
        short: 'A single, repeatable communication tactic with a benefit, a timeline and a channel.',
        whatItIs: 'The concrete thing you actually do: a campaign, a programme or a partnership, with a defined benefit, a timeline and a channel.',
        howToUse: 'Each play is a building block of the roadmap. Expand it to see what it is, why it pays off, and how it is run.',
    },
    anti_pattern: {
        term: 'What to avoid',
        short: 'A known mistake that tends to backfire in this context.',
        whatItIs: 'A common approach that looks reasonable but works against you given this country conditions.',
        howToUse: 'Treat each one as a guardrail. Pair it with the matching mitigation in the risk table.',
    },
    teitas: {
        term: 'TEITAS framework',
        expansion: 'Tangibility, Equity, Inclusion, Transparency, Accountability, Sustainability',
        short: 'A six pillar ethics checklist applied to every play.',
        whatItIs: 'Six ethical pillars, Tangibility, Equity, Inclusion, Transparency, Accountability and Sustainability, that every play is pressure tested against before launch.',
        howToUse: 'The chips on a play show which pillars it serves. Use them to check a tactic is ethically sound, not only effective.',
        source: 'TEITAS ethical framework, ROADMAP Project.',
    },
    skm: {
        term: 'Space Knowledge Model',
        expansion: 'SKM',
        short: 'A nine box grid that maps audience stance against knowledge level.',
        whatItIs: 'A grid of nine audience segments, mapping sentiment, from hostile to supportive, against knowledge, from uninformed to expert.',
        howToUse: 'Use it to target the right cell. An audience that knows little and leans against you needs different handling from one that is well informed and supportive.',
        source: 'Space Knowledge Model, ROADMAP Project.',
    },
    roadmap_framework: {
        term: 'ROADMAP Strategic Communication Framework',
        short: 'The model this whole report is built on.',
        whatItIs: 'The overall method that sequences communication into phases, scores feasibility, and selects plays deterministically from sourced country data.',
        howToUse: 'It is the engine behind every page. Nothing here is generated by AI, every number traces back to a cited source.',
        source: 'ROADMAP Project.',
    },
};

// The nine Space Knowledge Model cells, by stance and knowledge level, so a play's SKM boxes
// render as human labels instead of bare integers.
export const SKM_BOX_LABELS: Record<number, string> = {
    1: 'Hostile, uninformed', 2: 'Neutral, uninformed', 3: 'Supportive, uninformed',
    4: 'Hostile, informed', 5: 'Neutral, informed', 6: 'Supportive, informed',
    7: 'Hostile, expert', 8: 'Neutral, expert', 9: 'Supportive, expert',
};

/** Order used for the printed glossary pages and the online "How to read this" panel. */
export const GLOSSARY_ORDER: (keyof typeof GLOSSARY)[] = [
    'cfi', 'confidence', 'readiness', 'risk', 'peak_reach', 'cost_per_1k',
    'net_trust', 'tier', 'archetype', 'play', 'anti_pattern',
    'teitas', 'skm', 'roadmap_framework',
];

/**
 * Best effort match of a play name or framework mention to a glossary key, so a play
 * that references a framework can show its definition inline.
 */
export function frameworkForPlay(name: string): GlossaryEntry | null {
    if (!name) return null;
    const n = name.toLowerCase();
    if (n.includes('teitas')) return GLOSSARY.teitas;
    if (n.includes('skm') || n.includes('space knowledge')) return GLOSSARY.skm;
    return null;
}

/** Convenience lookup for the metric KPIs by their display label. */
export function glossaryForLabel(label: string): GlossaryEntry | null {
    if (!label) return null;
    const l = label.toLowerCase().trim();
    if (l.startsWith('feasibility')) return GLOSSARY.feasibility;
    if (l.startsWith('cfi') || l.includes('feasibility index')) return GLOSSARY.cfi;
    if (l.startsWith('confidence')) return GLOSSARY.confidence;
    if (l.startsWith('readiness')) return GLOSSARY.readiness;
    if (l.startsWith('risk') || l.includes('comm')) return GLOSSARY.risk;
    if (l.includes('peak reach') || l === 'reach') return GLOSSARY.peak_reach;
    if (l.includes('cost')) return GLOSSARY.cost_per_1k;
    if (l.includes('net trust') || l === 'trust') return GLOSSARY.net_trust;
    if (l.startsWith('tier')) return GLOSSARY.tier;
    if (l.startsWith('archetype')) return GLOSSARY.archetype;
    return null;
}
