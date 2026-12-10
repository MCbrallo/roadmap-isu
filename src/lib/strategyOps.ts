// ── STRATEGY OPERATIONS LAYER ────────────────────────────────────────────────
// Pure, deterministic functions that turn a ComposedStrategy (narrative) into the
// OPERATIONAL artefacts the audit found missing: a launch-readiness gate, a set of
// prioritized quick wins, and a consolidated channel roadmap. No data is invented —
// everything is derived from the strategy the engine already produced.

import type { ComposedStrategy } from '@/lib/strategyComposer';
import type { StrategyEntry } from '@/lib/strategyEngine';

// ── READINESS GATE ───────────────────────────────────────────────────────────
// Replaces the silent "assume moderate trust and proceed" behaviour with an explicit
// go / validate / hold verdict, so a user never launches on unacknowledged defaults.

export interface ReadinessCheck { label: string; ok: boolean; critical: boolean; detail: string }
export interface Readiness {
    score: number;
    verdict: 'ready' | 'validate' | 'hold';
    label: string;
    summary: string;
    checks: ReadinessCheck[];
    blockers: string[];
}

export function assessReadiness(s: ComposedStrategy, opts?: { measuredChannels?: boolean }): Readiness {
    const intel = s.intelligence;
    const measuredChannels = !!opts?.measuredChannels;
    const totalClaims = (intel.totalVerified + intel.totalUnavailable) || 1;
    const dataPct = Math.round((intel.totalVerified / totalClaims) * 100);
    const verifiedStakeholders = s.stakeholderActivation?.length ?? 0;
    const criticalUnknowns = s.firstYear.validationItems.filter(v => v.urgency === 'critical').length;
    const trustKnown = intel.trustEnvironment?.level === 'verified';

    const checks: ReadinessCheck[] = [
        {
            label: 'Evidence base',
            ok: s.confidenceScore >= 60,
            critical: false,
            detail: `${s.confidenceScore}/100 confidence · ${dataPct}% of signals verified`,
        },
        {
            label: 'Verified stakeholders',
            ok: verifiedStakeholders >= 4,
            critical: true,
            detail: verifiedStakeholders >= 4
                ? `${verifiedStakeholders} named partners indexed`
                : `${verifiedStakeholders} indexed — map 4+ before launch`,
        },
        {
            label: 'Trust signal',
            ok: trustKnown,
            critical: false,
            detail: trustKnown
                ? 'Institutional trust is measured for this country'
                : 'Trust unmeasured — messenger choice rests on a default assumption',
        },
        {
            label: 'Critical unknowns cleared',
            ok: criticalUnknowns === 0,
            critical: true,
            detail: criticalUnknowns === 0
                ? 'No blocking validation items'
                : `${criticalUnknowns} critical item${criticalUnknowns > 1 ? 's' : ''} to validate first`,
        },
        {
            // Execution data is modelled everywhere today (reach from global benchmarks,
            // cost indexed to GDP). This stays an honest caveat until per-country media
            // and cost data are ingested — it never silently reads as "measured".
            label: 'Execution data',
            ok: measuredChannels,
            critical: false,
            detail: measuredChannels
                ? 'Platform-for-news mix is measured (Reuters DNR); cost is GDP-indexed — validate cost locally.'
                : 'Reach is modelled from global benchmarks; cost is indexed to local GDP. Measure both locally before committing budget.',
        },
    ];

    // Readiness reflects the evidence and stakeholder base AND whether the environment is workable.
    // The feasibility score (CFI) is weighted in so a constricted market cannot read as fully ready.
    const cfi = s.keyFigures?.cfiScore ?? 50;
    const score = Math.round(
        s.confidenceScore * 0.22 +
        (Math.min(verifiedStakeholders, 4) / 4) * 100 * 0.22 +
        cfi * 0.34 +
        (trustKnown ? 100 : 40) * 0.12 +
        (criticalUnknowns === 0 ? 100 : 30) * 0.10
    );

    const criticalFail = checks.some(c => c.critical && !c.ok);
    let verdict: Readiness['verdict'];
    if (verifiedStakeholders === 0 || score < 45) verdict = 'hold';
    else if (score >= 72 && !criticalFail && cfi >= 45) verdict = 'ready';
    else verdict = 'validate';

    const label = verdict === 'ready' ? 'Ready to plan'
        : verdict === 'validate' ? 'Validate before launch'
        : 'Groundwork needed first';

    const summary = verdict === 'ready'
        ? 'The evidence and stakeholder base support moving into execution.'
        : verdict === 'validate'
        ? 'Strong enough to plan, but close the items below before committing budget.'
        : 'Key inputs are missing. Treat this as a planning hypothesis, not a launch plan.';

    const blockers = checks.filter(c => !c.ok && c.critical).map(c => c.detail);
    return { score, verdict, label, summary, checks, blockers };
}

// ── QUICK WINS ───────────────────────────────────────────────────────────────
// Surfaces the highest-leverage, fastest, lowest-cost plays from across all 15 years
// so the user sees what to start now instead of scanning 60+ equally-weighted plays.

export interface QuickWin { play: StrategyEntry; phaseNumber: number; why: string }

function quickWinWhy(play: StrategyEntry, phaseNumber: number): string {
    const media = (play.communication_media || '').toLowerCase();
    const bits = [`Phase ${phaseNumber}`, play.timeline];
    if (/social|whatsapp|facebook|instagram|tiktok|linkedin|\bx\b/.test(media)) bits.push('low-cost digital');
    else if (/radio|community|grassroots|local/.test(media)) bits.push('high-reach offline');
    return bits.filter(Boolean).join(' · ');
}

export function pickQuickWins(s: ComposedStrategy, limit = 5): QuickWin[] {
    const scored: { play: StrategyEntry; phaseNumber: number; score: number }[] = [];
    s.phases.forEach(p => {
        p.plays.forEach(play => {
            const tl = (play.timeline || '').toLowerCase();
            let score = 0;
            // Earliness — the sooner it can start, the better a quick win
            if (/year 1[–-]2/.test(tl)) score += 2.5;
            else if (/year 1\b/.test(tl)) score += 3;
            else if (/year 2/.test(tl)) score += 1.5;
            // Phase weight
            score += p.phaseNumber === 1 ? 2 : p.phaseNumber === 2 ? 1 : 0;
            // Channel cost/reach profile
            const media = (play.communication_media || '').toLowerCase();
            if (/social|whatsapp|facebook|instagram|tiktok|radio|community|grassroots/.test(media)) score += 2;
            if (/broadcast|\btv\b|print/.test(media)) score -= 1;
            scored.push({ play, phaseNumber: p.phaseNumber, score });
        });
    });

    // Dedupe by play name (the database repeats plays across stakeholder targets), keep best.
    const byName = new Map<string, { play: StrategyEntry; phaseNumber: number; score: number }>();
    for (const it of scored) {
        const k = it.play.strategy_name;
        const prev = byName.get(k);
        if (!prev || prev.score < it.score) byName.set(k, it);
    }

    return [...byName.values()]
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(it => ({ play: it.play, phaseNumber: it.phaseNumber, why: quickWinWhy(it.play, it.phaseNumber) }));
}

// ── 30-DAY ACTION BRIEF ──────────────────────────────────────────────────────
// A delegatable, non-narrative handoff of the immediate moves: numbered tasks, the
// first contact, the validation gate, and success metrics. Copyable to plain text so
// a team can paste it into Slack / email / a task board.

export interface ActionBrief {
    tasks: { n: number; action: string; timeline: string }[];
    contact: string | null;
    gate: string | null;
    metrics: string[];
}

export function buildActionBrief(s: ComposedStrategy): ActionBrief {
    const tasks = s.firstYear.immediateMoves.slice(0, 6).map((m, i) => ({ n: i + 1, action: m.action, timeline: m.timeline }));
    const contact = s.firstYear.firstActors.find(a => a.actor)?.actor?.name ?? null;
    const critical = s.firstYear.validationItems.filter(v => v.urgency === 'critical').map(v => v.item);
    const gate = critical.length ? critical.join('; ') : null;
    const metrics = s.firstYear.successIndicators.slice(0, 4);
    return { tasks, contact, gate, metrics };
}

export function actionBriefText(s: ComposedStrategy): string {
    const b = buildActionBrief(s);
    const lines: string[] = [];
    lines.push(`${s.countryName.toUpperCase()} — 30-DAY ACTION BRIEF`);
    lines.push(`${s.actorLabel} · ${s.objectivesLabels.join(', ')}`);
    lines.push('');
    lines.push('IMMEDIATE MOVES');
    b.tasks.forEach(t => lines.push(`${t.n}. [${t.timeline}] ${t.action}`));
    if (b.contact) { lines.push(''); lines.push(`First contact: ${b.contact}`); }
    if (b.gate) { lines.push(''); lines.push(`Validation gate (clear before scaling): ${b.gate}`); }
    if (b.metrics.length) { lines.push(''); lines.push('SUCCESS INDICATORS'); b.metrics.forEach(m => lines.push(`- ${m}`)); }
    lines.push('');
    lines.push(`Generated by ROADMAP Project · ${s.generatedAt}`);
    return lines.join('\n');
}

// ── CHANNEL ROADMAP ──────────────────────────────────────────────────────────
// Consolidates the per-phase channel calls into one channels × phases matrix, so the
// user can see at a glance which channels own which years (today this is scattered).

export type ChannelRole = 'primary' | 'secondary' | 'avoid' | 'none';
export interface ChannelRoadmap { channels: string[]; roles: Record<string, ChannelRole[]> }

export function buildChannelRoadmap(s: ComposedStrategy): ChannelRoadmap {
    // Case-insensitive dedupe, keep first-seen display form.
    const display = new Map<string, string>();
    const add = (c: string) => { const k = c.trim().toLowerCase(); if (k && !display.has(k)) display.set(k, c.trim()); };
    s.phases.forEach(p => {
        p.channels.primary.forEach(add);
        p.channels.secondary.forEach(add);
        p.channels.deprioritize.forEach(add);
    });

    const roleOf = (p: ComposedStrategy['phases'][number], keyLower: string): ChannelRole => {
        const has = (arr: string[]) => arr.some(c => c.trim().toLowerCase() === keyLower);
        if (has(p.channels.primary)) return 'primary';
        if (has(p.channels.secondary)) return 'secondary';
        if (has(p.channels.deprioritize)) return 'avoid';
        return 'none';
    };

    // Order channels by how prominently they feature (primary appearances first).
    const weight = (keyLower: string) =>
        s.phases.reduce((acc, p) => {
            const r = roleOf(p, keyLower);
            return acc + (r === 'primary' ? 3 : r === 'secondary' ? 1 : 0);
        }, 0);

    const channels = [...display.keys()]
        .sort((a, b) => weight(b) - weight(a) || display.get(a)!.localeCompare(display.get(b)!))
        .map(k => display.get(k)!);

    const roles: Record<string, ChannelRole[]> = {};
    channels.forEach(ch => {
        const keyLower = ch.toLowerCase();
        roles[ch] = s.phases.map(p => roleOf(p, keyLower));
    });

    return { channels, roles };
}

// ── ASK CONTEXT ──────────────────────────────────────────────────────────────
// A compact, faithful text rendering of a ComposedStrategy so the grounded "Ask"
// assistant can answer questions about THIS roadmap (its phases, channels,
// messengers, plays, risks, stakeholders and first moves). No data is invented —
// every line is read from the strategy the engine already produced.

export function strategyToAskContext(s: ComposedStrategy): string {
    const L: string[] = [];
    L.push(`STRATEGY FOR ${s.countryName} (${s.iso3}).`);
    L.push(`Classification: Tier ${s.tier} ${s.tierLabel}, archetype "${s.archetypeLabel}".`);
    L.push(`Activating actor: ${s.actorLabel}. Objectives: ${s.objectivesLabels.join(', ')}. Ambition: ${s.ambition}. Risk tolerance: ${s.riskTolerance}. Localization depth: ${s.localization}.`);
    L.push(`Evidence confidence: ${s.confidenceScore}/100 (${s.confidenceLabel}).`);
    L.push(`Thesis: ${s.thesis}`);

    const kf = s.keyFigures;
    const kfBits: string[] = [kf.cfiScore == null ? 'CFI: no reliable data' : `CFI ${kf.cfiScore} (${kf.cfiTier.name})`];
    if (kf.internetPenetration != null) kfBits.push(`internet ${kf.internetPenetration}%`);
    if (kf.institutionalTrust) kfBits.push(`institutional trust ${kf.institutionalTrust}`);
    if (kf.agencyName) kfBits.push(`space agency ${kf.agencyName}${kf.agencyEstablished ? ` (est. ${kf.agencyEstablished})` : ''}`);
    if (kf.medianAge != null) kfBits.push(`median age ${kf.medianAge}`);
    if (kf.gdpPerCapita != null) kfBits.push(`GDP per capita ${Math.round(kf.gdpPerCapita)} USD`);
    L.push(`Key figures: ${kfBits.join(', ')}.`);

    s.phases.forEach(p => {
        L.push('');
        L.push(`PHASE ${p.phaseNumber} — ${p.title} (${p.timeline}). Goal: ${p.goal}`);
        if (p.channels.primary.length) L.push(`  Lead channels: ${p.channels.primary.join(', ')}.`);
        if (p.channels.secondary.length) L.push(`  Support channels: ${p.channels.secondary.join(', ')}.`);
        if (p.channels.deprioritize.length) L.push(`  Avoid here: ${p.channels.deprioritize.join(', ')}.`);
        if (p.messengers.types.length) L.push(`  Messenger types: ${p.messengers.types.join(', ')}.`);
        const namedMsg = p.messengers.named.map(a => a.name).slice(0, 3);
        if (namedMsg.length) L.push(`  Named messengers: ${namedMsg.join(', ')}.`);
        if (p.risks.length) L.push(`  Phase risks: ${p.risks.slice(0, 3).join('; ')}.`);
        // Full play detail — so the assistant can explain how each tactic works, not just name it.
        if (p.plays.length) {
            L.push(`  PLAYS (the specific tactics deployed in this phase):`);
            const seen = new Set<string>();
            p.plays.forEach(pl => {
                if (seen.has(pl.strategy_name)) return;
                seen.add(pl.strategy_name);
                if (seen.size > 7) return;
                L.push(`    * ${pl.strategy_name} [${pl.timeline}]`);
                if (pl.tangible_benefit) L.push(`        Benefit: ${pl.tangible_benefit}.`);
                if (pl.detailed_description) L.push(`        How it works: ${pl.detailed_description.slice(0, 600)}`);
                if (pl.communication_media) L.push(`        Deployed via: ${pl.communication_media}.`);
                if (pl.notes) L.push(`        Note: ${pl.notes}.`);
            });
        }
    });

    L.push('');
    L.push('FIRST 12 MONTHS:');
    s.firstYear.immediateMoves.slice(0, 5).forEach(m => L.push(`  - [${m.timeline}] ${m.action}`));
    const contacts = s.firstYear.firstActors.filter(a => a.actor).map(a => a.actor!.name).slice(0, 4);
    if (contacts.length) L.push(`  First contacts: ${contacts.join(', ')}.`);

    const stake = s.stakeholderActivation.slice(0, 6).map(sa => sa.actor.name);
    if (stake.length) { L.push(''); L.push(`KEY STAKEHOLDERS: ${stake.join(', ')}.`); }

    if (s.whyThisStrategy.length) { L.push(''); L.push('WHY THIS STRATEGY:'); s.whyThisStrategy.slice(0, 5).forEach(w => L.push(`  - ${w}`)); }
    if (s.dataGaps.length) { L.push(''); L.push('DATA GAPS / CAVEATS:'); s.dataGaps.slice(0, 4).forEach(g => L.push(`  - ${g}`)); }

    return L.join('\n');
}
