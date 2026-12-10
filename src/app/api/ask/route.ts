import { NextResponse } from 'next/server';
import { generateGrounded } from '@/lib/geminiClient';
import globalDB from '@/lib/database/audited_dump.json';
import { resolveByISO3, getMacroRegion } from '@/lib/countryRegistry';
import { calculateCFI, getCFITier } from '@/lib/cfiCalculator';

/* ══════════════════════════════════════════════════════════════
   Natural-language "Ask" search — grounded, anti-fabrication.

   Gemini is used ONLY as a language layer: it answers from a DATA block built
   from ROADMAP's own sourced dossier (audited_dump.json) plus the computed
   Communication Feasibility Index, with Google Search OFF and temperature 0,
   and must return strict JSON {answer, iso3s}. The returned ISO3s are filtered
   to real, indexed countries, so a hallucinated code can never reach the UI.
   No outside facts, no invented numbers · the same discipline as the rest of
   the platform: an honest gap beats a fabricated value.

   Honest states: { status:'ok', answer, iso3s } · { status:'not-configured' }
   when GEMINI_API_KEY is unset · { status:'unavailable' } on any other failure.
   ══════════════════════════════════════════════════════════════ */

export const maxDuration = 30;

/* ── Minimal in-memory rate limit · per-IP, best effort ─────────────── */
const HITS = new Map<string, number[]>();
function rateLimited(key: string, limit = 12, windowMs = 60_000): boolean {
    const now = Date.now();
    const arr = (HITS.get(key) ?? []).filter(t => now - t < windowMs);
    arr.push(now);
    HITS.set(key, arr);
    return arr.length > limit;
}
function clientKey(req: Request): string {
    const f = req.headers.get('x-forwarded-for');
    return (f ? f.split(',')[0] : '') || req.headers.get('x-real-ip') || 'anon';
}

/* The grounded dataset · built once and module-cached. One compact line per
 * indexed country with the most queryable facts (CFI, reach, press, trust,
 * space capability, demographics). */
let DATASET: string | null = null;
let VALID_ISOS: Set<string> | null = null;

function pct(n: unknown): string { const v = Number(n); return Number.isFinite(v) && v > 0 ? `${Math.round(v)}%` : 'unknown'; }
function human(n: unknown): string {
    const v = Number(n);
    if (!Number.isFinite(v) || v <= 0) return 'unknown';
    if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
    if (v >= 1e3) return `${(v / 1e3).toFixed(0)}k`;
    return String(v);
}

function buildDataset(): string {
    if (DATASET) return DATASET;
    const lines: string[] = [];
    const isos = new Set<string>();
    for (const [iso3, raw] of Object.entries(globalDB as Record<string, any>)) {
        if (!raw || iso3.startsWith('_') || typeof raw !== 'object') continue;
        const reg = resolveByISO3(iso3);
        const name = reg?.name ?? raw.name ?? iso3;
        isos.add(iso3);
        const cfi = calculateCFI(iso3, raw);
        const tier = getCFITier(cfi);
        const parts: string[] = [`${iso3} ${name} (${getMacroRegion(iso3)})`];
        parts.push(cfi === null ? 'CFI: no reliable data' : `CFI ${cfi} (${tier.name})`);
        parts.push(`internet reach: ${pct(raw.internet?.users_pct)}`);
        const press = raw.communication_environment?.press_freedom_tier;
        const pscore = Number(raw.communication_environment?.press_freedom_score);
        parts.push(`press freedom: ${press ? press.replace(/_/g, ' ') : 'unknown'}${Number.isFinite(pscore) ? ` (${pscore.toFixed(0)}/100)` : ''}`);
        parts.push(`science trust: ${raw.trust?.science_trust ?? 'unknown'}`);
        if (raw.trust?.institutional_trust) parts.push(`institutional trust: ${raw.trust.institutional_trust}`);
        if (raw.trust?.media_trust) parts.push(`media trust: ${raw.trust.media_trust}`);
        const capTier = raw.space_capability?.capability_tier;
        if (capTier) parts.push(`space capability: ${capTier.replace(/_/g, ' ')}`);
        if (raw.space_capability?.agency_name) parts.push(`space agency: ${raw.space_capability.agency_name}`);
        if (raw.population?.youth_share_pct != null) parts.push(`youth share: ${pct(raw.population.youth_share_pct)}`);
        parts.push(`population: ${human(raw.population?.total)}`);
        if (raw.gdp_per_capita) parts.push(`GDP per capita: ${human(raw.gdp_per_capita)} USD`);
        if (raw.national_strategy?.status) parts.push(`national space strategy: ${raw.national_strategy.status}`);
        const langs = raw.languages?.official;
        if (Array.isArray(langs) && langs.length) parts.push(`official languages: ${langs.slice(0, 4).join(', ')}`);
        lines.push(parts.join(' | '));
    }
    VALID_ISOS = isos;
    DATASET = lines.join('\n');
    return DATASET;
}

/* A faithful, code-grounded description of the tool itself, so the assistant can EXPLAIN
 * anything a user sees in ROADMAP (metrics, indices, dossier sections, the strategy engine,
 * the sections) and not only look up country facts. Kept accurate to the engines in /lib. */
const PLATFORM_REFERENCE = `ROADMAP is a sourced intelligence platform for planning space communication and public outreach across countries. Its discipline: every number comes from a cited source or is shown as an honest gap, and nothing is invented.

MAP VIEWS (the metric toggles and the legend):
- Space Capability: a country's space programme on five tiers, Tier 1 Leading, Tier 2 Advanced, Tier 3 Emerging, Tier 4 Nascent, and Tier 5 Minimal or No Agency.
- Media Freedom: press freedom from the Reporters Without Borders (RSF) World Press Freedom Index 2026, in bands good, satisfactory, problematic, difficult and very serious.
- Connectivity: the share of the population that uses the internet.
- Trust in Science: public trust in scientists and science, as high, moderate or low.

CORE INDICES:
- CFI, the Communication Feasibility Index (0 to 100): how easily a space message lands in a country. It blends internet reach (up to 30 points), youth share (up to 20), press freedom (up to 30) and trust in science (up to 20). Bands: 75 and above Highly Receptive, 50 to 74 Accessible but Nuanced, 30 to 49 Friction Heavy, and below 30 Severely Constricted.
- Evidence Confidence (0 to 100): how much of a country profile is measured from sources rather than inferred. Every field is direct evidence, a proxy or inference, or an honest gap; the score is the share of fields that are sourced, lowered as more of them rely on proxies. It tells you how far to trust the other numbers.
- Communication Risk (0 to 100): the headwind a campaign faces. It combines censorship and media control, audience distrust, the digital reach gap (people offline), political and economic friction, and thin evidence. Higher means harder.
- Modelled reach and cost: reach is estimated from population and per channel penetration; for the markets the Reuters Institute Digital News Report covers, social and short video reach is measured rather than modelled. Cost per thousand people reached is indexed to local GDP. Reach and cost are modelled estimates and are always labelled as such.
- Stakeholder stance: the public split into supporters, neutral and opponents toward space, alongside named indexed organisations.

COUNTRY DOSSIER (the report you open from a country and can export to PDF): an Executive Snapshot with a bottom line verdict and headline figures; Audience and Access with population, connectivity, modelled reach by channel and the measured platforms people use for news; Trust and Information Environment with institutional, science and media trust, press and internet freedom, and the most trusted news outlets; a Communication Risk Register; Space Posture and Stakeholders with the capability tier, agency, missions, the public support split, named stakeholders and the research base; a Recommended Approach playbook of lead and support channels, trusted messengers, how far to localise and the openings and cautions; and Methodology and Sources.

STRATEGY (a 15-year communication roadmap): built from the country's classifier archetype plus its dossier. In the onboarding you set four levers, the activating actor who runs it, the objectives, the ambition (how many plays run per phase) and the risk tolerance; localization depth is read from the country's languages. The roadmap runs three phases: Phase 1 Foundation and Legitimacy (Years 1 to 3), Phase 2 Expansion and Public Embedding (Years 4 to 8), and Phase 3 Institutionalization and Cultural Permanence (Years 9 to 15). Each phase carries plays (concrete tactics from a strategy matrix, each with a benefit, a how it works description, the channels it deploys through and a timeline), lead and support channels, messenger types and named messengers, phase risks and validation needs, plus a first 12 months plan and named stakeholders. Plays are tagged with the TEITAS pillars: Tangibility, Equity, Inclusion, Transparency, Accountability and Sustainability. TISA is a play family that builds Transparency, Inclusivity, Sustainability and Accountability into every communication so narratives reflect genuine commitment rather than image.

SECTIONS: Map explores countries by metric; Analytics and Data Quality cover the data and its source coverage; Strategy builds and reads a roadmap; Campaign collects several countries into one report; and Ask is this assistant.`;

const SYSTEM = `You are the assistant for ROADMAP, a sourced intelligence platform for global space communication and outreach strategy.
You do two things:
1. Answer questions about countries using the DATA block (one country per line, covering a Communication Feasibility Index, internet reach, press freedom, trust in science/institutions/media, space capability tier, space agency, demographics and national space strategy).
2. Explain the platform itself: what any metric, index, score, tier, dossier section, strategy concept or part of the tool means and how it works, using the PLATFORM REFERENCE block.
Hard rules:
- Use ONLY the provided blocks (PLATFORM REFERENCE, DATA, and STRATEGY when present). Never use outside knowledge and never invent facts or numbers. If a detail is not in the blocks, say so plainly.
- "unknown" and absent fields are honest gaps. Do not guess past them. An honest gap is always better than a fabricated value.
- For a country fact lookup, answer in 1 to 3 specific, neutral sentences and state counts when relevant. When the user asks what something means or how it works (a metric, score, tier, section, the strategy, or any part of the tool), give a clear and complete explanation from the PLATFORM block; a short paragraph is fine. Do not pad.
- No hyphens or dashes.
- Return STRICT JSON only: {"answer": string, "iso3s": string[]}. iso3s are the ISO3 codes your answer is about, most relevant first, at most 30. Use [] for explanations that are not about specific countries.`;

export async function POST(request: Request) {
    if (rateLimited(`ask:${clientKey(request)}`)) {
        return NextResponse.json({ error: 'Rate limit exceeded. Please slow down.' }, { status: 429, headers: { 'Retry-After': '30' } });
    }

    let body: { question?: unknown; history?: unknown; strategy?: unknown };
    try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }
    const question = String(body?.question ?? '').trim().slice(0, 300);
    if (!question) return NextResponse.json({ error: 'Empty question' }, { status: 400 });
    // Optional: a serialized strategy the user is currently viewing, so the model can answer about it.
    const strategyCtx = String(body?.strategy ?? '').trim().slice(0, 22000);

    /* Conversation context · the last few turns so follow-ups work ("and which
     * of those have high science trust?"). The data block, not the history, is
     * the source of truth. */
    const history = Array.isArray(body?.history)
        ? (body.history as Array<{ role?: unknown; text?: unknown }>)
            .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string')
            .slice(-6)
            .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${String(m.text).slice(0, 400)}`)
        : [];

    if (!process.env.GEMINI_API_KEY) {
        return NextResponse.json({ status: 'not-configured' }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
    }

    const convo = history.length ? `\n\nEarlier in this conversation:\n${history.join('\n')}` : '';
    const stratBlock = strategyCtx ? `\n\nSTRATEGY (the 15-year roadmap the user is currently viewing):\n${strategyCtx}` : '';
    const sys = strategyCtx
        ? `${SYSTEM}

STRATEGY MODE: A GENERATED STRATEGY block is present. The user is viewing this 15-year roadmap and may ask about it. Answer directly and specifically from the STRATEGY block: its phases, its plays (each play carries a "How it works" description, a "Benefit", the channels it is "Deployed via", and a timeline), lead and support channels, messengers, risks, stakeholders, first moves and rationale. Relate it to the country DATA where useful.
For strategy questions you may write a short, specific paragraph (up to about six sentences) when the question needs depth; never pad a short answer.
Answer the EXACT question asked. If the user asks HOW a play works, explain its mechanism and where and how it is deployed using its "How it works" text, its channels and its timeline, not just its definition. When a follow-up asks for "more", "how", or "why", do NOT restate what you already said; add new, concrete detail (mechanism, channels, timing, benefit, risks). Never repeat a previous answer.
Still invent nothing beyond the two blocks; if a detail is genuinely absent, say so plainly. For strategy questions, iso3s should be the strategy's own country or [].`
        : SYSTEM;
    const prompt = `PLATFORM REFERENCE (use this to explain the tool, its metrics and sections):\n${PLATFORM_REFERENCE}\n\nDATA (one country per line):\n${buildDataset()}${stratBlock}${convo}\n\nQUESTION: ${question}`;
    try {
        const rawText = await generateGrounded(prompt, sys, strategyCtx ? 0.4 : 0);
        let parsed: { answer?: string; iso3s?: unknown };
        try { parsed = JSON.parse(rawText); }
        catch { const m = rawText.match(/\{[\s\S]*\}/); parsed = m ? JSON.parse(m[0]) : {}; }
        const answer = String(parsed.answer ?? '').trim();
        const iso3s = Array.isArray(parsed.iso3s)
            ? parsed.iso3s.map(s => String(s).toUpperCase()).filter(s => VALID_ISOS?.has(s)).slice(0, 30)
            : [];
        if (!answer) {
            return NextResponse.json({ status: 'unavailable' }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
        }
        return NextResponse.json({ status: 'ok', answer, iso3s }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
    } catch (e) {
        const msg = (e as Error)?.message || '';
        if (/GEMINI_API_KEY/.test(msg)) {
            return NextResponse.json({ status: 'not-configured' }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
        }
        return NextResponse.json({ status: 'unavailable' }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
    }
}
