/**
 * ── STRATEGY BREAKDOWN DASHBOARD v4 ──────────────────────────────────────────
 * Overview of the 91 play ROADMAP communication framework.
 *
 * Design: matches the Data Quality and Analytics pages. White rounded cards on a
 * #F6F8FC field, a centered max width column, muted uppercase card labels, and a
 * single clean header (eyebrow, title, subtitle). No emojis, no hyphens or dashes
 * in visible copy, color only for data differentiation.
 */

'use client';

import React, { useMemo, useState, useEffect } from 'react';
import {
    ResponsiveContainer, Tooltip,
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';
import { STRATEGY_DATABASE, type StrategyEntry, type PhaseKey, type StakeholderTarget } from '@/lib/strategyEngine';
import { ChevronDown, ChevronRight } from 'lucide-react';

// ── DESIGN TOKENS ────────────────────────────────────────────────────────────
const S = {
    ink: '#0B1220',
    sub: '#334155',
    body: '#475569',
    slate: '#5A729A',
    label: '#64748B',
    tag: '#8597B3',
    muted: '#94A3B8',
    faint: '#A9B6CC',
    border: '#E8EDF6',
    divider: '#EEF2FA',
    bg: '#FFFFFF',
    wash: '#F6F8FC',
    paper: '#F6F8FC',
};

// Card shell and label styles shared with the Data Quality page.
const CARD: React.CSSProperties = {
    background: S.bg,
    border: `1px solid ${S.border}`,
    borderRadius: 16,
    boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
    padding: '18px 20px',
};
const CARD_LABEL: React.CSSProperties = {
    fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', color: S.tag,
};
const CARD_DESC: React.CSSProperties = {
    fontSize: 12, color: S.label, lineHeight: 1.5, margin: '6px 0 14px', maxWidth: 760,
};

// Muted, institutional palette — only 3 phase colors + neutral
const PHASE_COLORS: Record<PhaseKey, string> = {
    awareness: '#0F172A',
    education_outreach: '#2563EB',
    long_term_support: '#0F766E',
};

const PHASE_LABELS: Record<PhaseKey, string> = {
    awareness: 'Phase 1: Awareness',
    education_outreach: 'Phase 2: Education and outreach',
    long_term_support: 'Phase 3: Long term support',
};

const PHASE_TIMELINES: Record<PhaseKey, string> = {
    awareness: 'Years 1 to 2',
    education_outreach: 'Years 2 to 7',
    long_term_support: 'Year 5 onward',
};

const STAKEHOLDER_LABELS: Record<string, string> = {
    government: 'Government',
    space_agencies: 'Space Agencies',
    private_companies: 'Private Companies',
    academia: 'Academia',
    international_institutions: "Int'l Institutions",
    ngo: 'NGOs',
    investors: 'Investors',
    all_stakeholders: 'All stakeholders (crosscutting)',
};

const STAKEHOLDER_ORDER: StakeholderTarget[] = [
    'space_agencies', 'government', 'academia',
    'international_institutions', 'private_companies', 'ngo', 'investors', 'all_stakeholders',
];

const TEITAS_PILLARS = ['Tangibility', 'Equity', 'Inclusion', 'Transparency', 'Accountability', 'Sustainability'] as const;
const TEITAS_DISPLAY: Record<string, string> = {
    Inclusion: 'Inclusion', Tangibility: 'Tangibility', Tangible: 'Tangibility',
    Equity: 'Equity', Transparency: 'Transparency',
    Accountability: 'Accountability', Sustainability: 'Sustainability',
};

const SKM_LABELS: Record<number, string> = {
    1: 'Hostile, uninformed', 2: 'Neutral, uninformed', 3: 'Supportive, uninformed',
    4: 'Hostile, informed', 5: 'Neutral, informed', 6: 'Supportive, informed',
    7: 'Hostile, expert', 8: 'Neutral, expert', 9: 'Supportive, expert',
};

const SKM_SHORT_NAMES: Record<number, string> = {
    1: 'Opp.', 2: 'Unaware', 3: 'Believer',
    4: 'Skeptic', 5: 'Undecided', 6: 'Enthus.',
    7: 'Critic', 8: 'Academic', 9: 'Champion',
};

// ── HELPERS ──────────────────────────────────────────────────────────────────
function extractCohorts(media: string): string[] {
    const cohorts: string[] = [];
    if (/cohort\s*a/i.test(media)) cohorts.push('Cohort A');
    if (/cohort\s*b/i.test(media)) cohorts.push('Cohort B');
    if (/cohort\s*c/i.test(media)) cohorts.push('Cohort C');
    return cohorts;
}

// ── KPI CELL ─────────────────────────────────────────────────────────────────
// The number always renders at its FINAL value - never mid-count - so a
// screenshot can never capture a wrong figure (audit issue 6). The entrance is a
// pure fade/rise on the card, skipped entirely under prefers-reduced-motion.
interface KpiDatum { label: string; value: number; sub: string; accent: string; phase: PhaseKey | null }

function KpiCard({ kpi, isActive, onClick, showRightBorder }: { kpi: KpiDatum; isActive: boolean; onClick: () => void; showRightBorder: boolean }) {
    const interactive = kpi.phase !== null;
    const numColor = kpi.phase ? kpi.accent : S.ink;
    return (
        <div
            onClick={onClick}
            className="kpi-card-enter"
            style={{
                padding: '16px 12px', textAlign: 'center', minWidth: 0,
                cursor: interactive ? 'pointer' : 'default',
                background: isActive ? '#F1F5FB' : 'transparent',
                borderRight: showRightBorder ? `1px solid ${S.divider}` : 'none',
                transition: 'background 0.18s',
            }}
        >
            <div style={{ fontSize: 9, fontWeight: 600, color: S.tag, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>{kpi.label}</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: numColor, lineHeight: 1, letterSpacing: '-0.025em' }}>{kpi.value}</div>
            <div style={{ fontSize: 10, color: S.tag, marginTop: 8 }}>{kpi.sub}</div>
            <style>{`
                .kpi-card-enter { animation: kpi-enter 300ms ease-out; }
                @keyframes kpi-enter { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
                @media (prefers-reduced-motion: reduce) { .kpi-card-enter { animation: none; } }
            `}</style>
        </div>
    );
}

// ── TOOLTIP ──────────────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
        <div style={{
            background: S.bg, border: `1px solid ${S.border}`, borderRadius: 10,
            padding: '10px 14px', boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
            fontFamily: 'var(--font-display), system-ui, sans-serif', fontSize: 11,
        }}>
            {label && <div style={{ fontWeight: 700, color: S.ink, marginBottom: 6, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</div>}
            {payload.map((p: any, i: number) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, color: S.sub, padding: '2px 0' }}>
                    <span style={{ width: 10, height: 3, background: p.color || p.fill, flexShrink: 0 }} />
                    <span>{p.name || p.dataKey}: <strong style={{ color: S.ink }}>{p.value}</strong></span>
                </div>
            ))}
        </div>
    );
};

// ── SECTION LABEL ────────────────────────────────────────────────────────────
function SectionLabel({ title, description }: { title: string; description?: string }) {
    return (
        <div style={{ margin: '8px 2px 12px' }}>
            <div style={{ ...CARD_LABEL, letterSpacing: '0.12em' }}>{title}</div>
            {description && <p style={{ margin: '6px 0 0', fontSize: 12, color: S.label, lineHeight: 1.5, maxWidth: 820 }}>{description}</p>}
        </div>
    );
}

// ── EXPANDABLE STRATEGY LIST ─────────────────────────────────────────────────
function StrategyListSection({ title, strategies, accent }: { title: string; strategies: StrategyEntry[]; accent: string }) {
    const [expanded, setExpanded] = useState(false);
    const [openStrategy, setOpenStrategy] = useState<number | null>(null);

    return (
        <div style={{ marginBottom: 10, borderRadius: 12, overflow: 'hidden', border: `1px solid ${S.border}` }}>
            <button
                onClick={() => setExpanded(!expanded)}
                style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '11px 14px', background: S.wash, border: 'none',
                    cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
                    borderLeft: `3px solid ${accent}`,
                }}
            >
                <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: S.ink, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{title}</span>
                    <span style={{ fontSize: 11, color: S.label, marginLeft: 8 }}>{strategies.length} plays</span>
                </div>
                <ChevronDown size={14} style={{ color: S.muted, transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>

            {expanded && (
                <div style={{ borderTop: `1px solid ${S.border}` }}>
                    {strategies.map((s, i) => (
                        <div key={s.id} style={{ borderBottom: i < strategies.length - 1 ? `1px solid ${S.divider}` : 'none' }}>
                            <button
                                onClick={() => setOpenStrategy(openStrategy === s.id ? null : s.id)}
                                style={{
                                    width: '100%', display: 'flex', alignItems: 'baseline', gap: 10,
                                    padding: '10px 14px', background: openStrategy === s.id ? S.wash : 'transparent',
                                    border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                                    transition: 'background 0.15s',
                                }}
                            >
                                <ChevronRight size={10} style={{
                                    color: S.muted, flexShrink: 0, marginTop: 2,
                                    transform: openStrategy === s.id ? 'rotate(90deg)' : 'none',
                                    transition: 'transform 0.15s',
                                }} />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: S.ink }}>{s.strategy_name}</span>
                                    <span style={{ fontSize: 11, color: S.label }}> · {s.tangible_benefit}</span>
                                </div>
                                <span style={{ fontSize: 10, color: S.muted, flexShrink: 0 }}>{s.timeline}</span>
                            </button>
                            {openStrategy === s.id && (
                                <div style={{ padding: '8px 14px 16px 34px', borderTop: `1px solid ${S.divider}`, background: '#FBFCFE' }}>
                                    {s.detailed_description && (
                                        <p style={{ margin: '8px 0 12px', fontSize: 12, color: S.sub, lineHeight: 1.7 }}>
                                            {s.detailed_description}
                                        </p>
                                    )}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 11 }}>
                                        <div>
                                            <span style={{ fontWeight: 700, color: S.tag, textTransform: 'uppercase', fontSize: 9, letterSpacing: '0.07em' }}>Channels</span>
                                            <div style={{ color: S.sub, marginTop: 3 }}>{s.communication_media}</div>
                                        </div>
                                        <div>
                                            <span style={{ fontWeight: 700, color: S.tag, textTransform: 'uppercase', fontSize: 9, letterSpacing: '0.07em' }}>TEITAS pillars</span>
                                            <div style={{ color: S.sub, marginTop: 3 }}>{s.teitas_pillars.join(', ')}</div>
                                        </div>
                                        <div>
                                            <span style={{ fontWeight: 700, color: S.tag, textTransform: 'uppercase', fontSize: 9, letterSpacing: '0.07em' }}>Audience segments</span>
                                            <div style={{ color: S.sub, marginTop: 3 }}>{s.skm_boxes.map(b => SKM_LABELS[Number(b)] || `Box ${b}`).join(', ')}</div>
                                        </div>
                                        <div>
                                            <span style={{ fontWeight: 700, color: S.tag, textTransform: 'uppercase', fontSize: 9, letterSpacing: '0.07em' }}>Tier scope</span>
                                            <div style={{ color: S.sub, marginTop: 3 }}>{s.tier_filter === 'all' ? 'All tiers' : s.tier_filter.replace(/_/g, ' ').replace('tier', 'Tier')}</div>
                                        </div>
                                    </div>
                                    {s.notes && (
                                        <div style={{ marginTop: 10, fontSize: 11, color: S.muted }}>
                                            Note: {s.notes}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function StrategyDashboard({ generated }: { generated?: import('@/lib/strategyComposer').ComposedStrategy }) {
    const db = STRATEGY_DATABASE;
    const [activePhase, setActivePhase] = useState<PhaseKey | null>(null);

    // "Your strategy" composition (when a strategy has been generated) — honest counts vs the database.
    const yours = generated ? (() => {
        const plays = generated.phases.flatMap(p => p.plays);
        const pillars = new Set(plays.flatMap(p => (p.teitas_pillars || []).map((x: string) => TEITAS_DISPLAY[x] || x)));
        const stakeholders = new Set(plays.flatMap(p => (p.stakeholder_targets || []).filter((t: string) => t !== 'all_stakeholders')));
        return {
            name: generated.countryName,
            total: plays.length,
            perPhase: generated.phases.map(p => ({ n: p.phaseNumber, label: PHASE_LABELS[p.phaseKey], count: p.plays.length })),
            pillars: pillars.size,
            stakeholders: stakeholders.size,
        };
    })() : null;

    // ── COMPUTED STATS ───────────────────────────────────────────────────────
    const stats = useMemo(() => {
        const phases: Record<PhaseKey, StrategyEntry[]> = {
            awareness: [], education_outreach: [], long_term_support: [],
        };
        const stakeholderPhase: Record<string, Record<PhaseKey, number>> = {};
        const teitasCounts: Record<string, number> = {};
        const teitasPhase: Record<string, Record<PhaseKey, number>> = {};
        const tierCounts: Record<string, number> = { all: 0, tier_1_2: 0, tier_3_4: 0 };
        const skmCounts: Record<number, number> = {};
        const cohortCounts: Record<string, number> = { 'Cohort A': 0, 'Cohort B': 0, 'Cohort C': 0 };
        const heatmap: Record<string, Record<PhaseKey, number>> = {};

        for (const s of db) {
            phases[s.phase].push(s);
            if (s.tier_filter === 'all') tierCounts.all++;
            else if (s.tier_filter === 'tier_1_2' || s.tier_filter === 'tier_1' || s.tier_filter === 'tier_2') tierCounts.tier_1_2++;
            else tierCounts.tier_3_4++;

            for (const st of s.stakeholder_targets) {
                if (!stakeholderPhase[st]) stakeholderPhase[st] = { awareness: 0, education_outreach: 0, long_term_support: 0 };
                stakeholderPhase[st][s.phase]++;
                if (!heatmap[st]) heatmap[st] = { awareness: 0, education_outreach: 0, long_term_support: 0 };
                heatmap[st][s.phase]++;
            }

            for (const p of s.teitas_pillars) {
                const normalized = TEITAS_DISPLAY[p] || p;
                teitasCounts[normalized] = (teitasCounts[normalized] || 0) + 1;
                if (!teitasPhase[normalized]) teitasPhase[normalized] = { awareness: 0, education_outreach: 0, long_term_support: 0 };
                teitasPhase[normalized][s.phase]++;
            }

            for (const box of s.skm_boxes) skmCounts[box] = (skmCounts[box] || 0) + 1;
            const cohorts = extractCohorts(s.communication_media);
            for (const c of cohorts) cohortCounts[c]++;
        }

        // Headline count = real stakeholder groups. 'all_stakeholders' is a
        // crosscutting bucket (plays aimed at everyone), not an eighth group -
        // the report counts 7 (audit issue 7a).
        const uniqueStakeholders = new Set<string>();
        for (const s of db) for (const st of s.stakeholder_targets) if (st !== 'all_stakeholders') uniqueStakeholders.add(st);

        return { total: db.length, phases, stakeholderPhase, teitasCounts, teitasPhase, tierCounts, skmCounts, cohortCounts, heatmap, uniqueStakeholders: uniqueStakeholders.size, uniquePillars: Object.keys(teitasCounts).length };
    }, [db]);

    const universalPct = Math.round((stats.tierCounts.all / stats.total) * 100);

    // Chart data
    const stakeholderBars = STAKEHOLDER_ORDER.filter(st => stats.stakeholderPhase[st]).map(st => ({
        name: STAKEHOLDER_LABELS[st] || st, key: st,
        'Phase 1': stats.stakeholderPhase[st]?.awareness || 0,
        'Phase 2': stats.stakeholderPhase[st]?.education_outreach || 0,
        'Phase 3': stats.stakeholderPhase[st]?.long_term_support || 0,
        total: (stats.stakeholderPhase[st]?.awareness || 0) + (stats.stakeholderPhase[st]?.education_outreach || 0) + (stats.stakeholderPhase[st]?.long_term_support || 0),
    }));

    const teitasRadar = TEITAS_PILLARS.map(p => ({ pillar: p, count: stats.teitasCounts[p] || 0 }));
    const teitasEvolution = TEITAS_PILLARS.map(p => ({
        pillar: p,
        'Phase 1': stats.teitasPhase[p]?.awareness || 0,
        'Phase 2': stats.teitasPhase[p]?.education_outreach || 0,
        'Phase 3': stats.teitasPhase[p]?.long_term_support || 0,
    }));

    const skmBars = Array.from({ length: 9 }, (_, i) => ({
        name: `Box ${i + 1}`, label: SKM_LABELS[i + 1],
        value: stats.skmCounts[i + 1] || 0,
    }));

    // Filtered strategies for the strategy browser
    const filteredStrategies = activePhase ? db.filter(s => s.phase === activePhase) : db;

    const kpis: KpiDatum[] = [
        { label: 'Total plays', value: stats.total, sub: 'Fifteen year framework', accent: S.ink, phase: null },
        { label: 'Phase 1: Awareness', value: stats.phases.awareness.length, sub: PHASE_TIMELINES.awareness, accent: PHASE_COLORS.awareness, phase: 'awareness' },
        { label: 'Phase 2: Education', value: stats.phases.education_outreach.length, sub: PHASE_TIMELINES.education_outreach, accent: PHASE_COLORS.education_outreach, phase: 'education_outreach' },
        { label: 'Phase 3: Long term', value: stats.phases.long_term_support.length, sub: PHASE_TIMELINES.long_term_support, accent: PHASE_COLORS.long_term_support, phase: 'long_term_support' },
        { label: 'Stakeholder groups', value: stats.uniqueStakeholders, sub: 'Distinct targets', accent: '#475569', phase: null },
        { label: 'TEITAS pillars', value: stats.uniquePillars, sub: 'Ethical dimensions', accent: '#64748B', phase: null },
    ];

    return (
        <div style={{ overflowY: 'auto', height: '100%', background: S.paper, fontFamily: 'var(--font-display), system-ui, sans-serif', color: S.ink }}>
            <div className="page-enter" style={{ maxWidth: 1160, margin: '0 auto', padding: '32px 24px 72px' }}>

                {/* ── HEADER ──────────────────────────────────────────────── */}
                <header style={{ marginBottom: 22 }}>
                    <div style={{ fontSize: 10, fontWeight: 600, color: S.tag, textTransform: 'uppercase', letterSpacing: '0.18em', marginBottom: 8 }}>
                        Strategy framework
                    </div>
                    <h1 style={{ margin: 0, fontSize: 26, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1, color: S.ink }}>
                        Communication Roadmap
                    </h1>
                    <p style={{ margin: '10px 0 0', fontSize: 13, color: S.slate, lineHeight: 1.6, maxWidth: 760 }}>
                        The full library of 91 plays that compose a fifteen year space communication roadmap, shown across six dimensions: phase, stakeholder, tier applicability, the TEITAS ethical pillars, age cohort, and the Space Knowledge Model. Every number is read directly from the strategy database.
                    </p>
                    {activePhase && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 14, padding: '5px 12px', background: S.ink, color: '#fff', fontSize: 9, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', borderRadius: 999 }}>
                            Filtered: {PHASE_LABELS[activePhase]} ({stats.phases[activePhase].length} plays)
                            <button onClick={() => setActivePhase(null)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', cursor: 'pointer', padding: '2px 7px', fontSize: 9, fontWeight: 700, borderRadius: 999 }}>Clear</button>
                        </div>
                    )}
                </header>

                {/* ── YOUR STRATEGY (when generated) ──────────────────────── */}
                {yours && (
                    <div style={{ ...CARD, borderLeft: '3px solid #2563EB', marginBottom: 16 }}>
                        <div style={{ ...CARD_LABEL, marginBottom: 14 }}>Your strategy · {yours.name}</div>
                        <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                            {[
                                { v: yours.total, sub: `plays of ${stats.total}` },
                                { v: yours.stakeholders, sub: `of ${stats.uniqueStakeholders} stakeholder groups` },
                                { v: yours.pillars, sub: `of ${stats.uniquePillars} TEITAS pillars` },
                            ].map((x, i) => (
                                <div key={i}>
                                    <div style={{ fontSize: 24, fontWeight: 600, color: S.ink, lineHeight: 1, letterSpacing: '-0.02em' }}>{x.v}</div>
                                    <div style={{ fontSize: 10, color: S.tag, marginTop: 5 }}>{x.sub}</div>
                                </div>
                            ))}
                            <div style={{ marginLeft: 'auto', display: 'flex', gap: 16 }}>
                                {yours.perPhase.map(p => (
                                    <div key={p.n} style={{ textAlign: 'center' }}>
                                        <div style={{ fontSize: 16, fontWeight: 700, color: PHASE_COLORS[(['awareness', 'education_outreach', 'long_term_support'] as PhaseKey[])[p.n - 1]], lineHeight: 1 }}>{p.count}</div>
                                        <div style={{ fontSize: 8, fontWeight: 700, color: S.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 4 }}>Phase {p.n}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* ── KPI STRIP ───────────────────────────────────────────── */}
                <div style={{ ...CARD, padding: 0, overflow: 'hidden', marginBottom: 16, display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)' }}>
                    {kpis.map((kpi, i) => {
                        const isActive = kpi.phase !== null && activePhase === kpi.phase;
                        return (
                            <KpiCard
                                key={i}
                                kpi={kpi}
                                isActive={isActive}
                                showRightBorder={i < kpis.length - 1}
                                onClick={() => { if (kpi.phase) setActivePhase(isActive ? null : kpi.phase); }}
                            />
                        );
                    })}
                </div>

                {/* ── STAKEHOLDER DISTRIBUTION + TIER ─────────────────────── */}
                <SectionLabel title="Stakeholder distribution" description="How the 91 plays allocate across the seven stakeholder groups, plus a crosscutting All stakeholders bucket for plays aimed at everyone. Each bar is segmented by phase to show where the emphasis falls over time." />
                <div style={{ display: 'grid', gridTemplateColumns: '2.4fr 1fr', gap: 16, marginBottom: 8 }}>
                    {/* Stakeholder bars */}
                    <div style={CARD}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {stakeholderBars.map((st) => {
                                const max = Math.max(...stakeholderBars.map(s => s.total));
                                return (
                                    <div key={st.key} style={{ display: 'grid', gridTemplateColumns: '140px 1fr 30px', alignItems: 'center', gap: 12, padding: '7px 4px' }}>
                                        <div style={{ fontSize: 11, fontWeight: 600, color: S.sub }}>{st.name}</div>
                                        <div style={{ display: 'flex', height: 14, overflow: 'hidden', background: '#F1F5FB', borderRadius: 3 }}>
                                            {(['Phase 1', 'Phase 2', 'Phase 3'] as const).map((phase, pi) => {
                                                const val = (st as any)[phase] as number;
                                                const pct = (val / max) * 100;
                                                const colors = [PHASE_COLORS.awareness, PHASE_COLORS.education_outreach, PHASE_COLORS.long_term_support];
                                                return <div key={phase} style={{ width: `${pct}%`, background: colors[pi], minWidth: val > 0 ? 12 : 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{val > 0 && <span style={{ fontSize: 7, fontWeight: 700, color: '#fff' }}>{val}</span>}</div>;
                                            })}
                                        </div>
                                        <div style={{ fontSize: 11, fontWeight: 700, color: S.ink, textAlign: 'right' }}>{st.total}</div>
                                    </div>
                                );
                            })}
                        </div>
                        <div style={{ display: 'flex', gap: 20, marginTop: 14, paddingTop: 12, borderTop: `1px solid ${S.divider}` }}>
                            {Object.entries(PHASE_COLORS).map(([key, color]) => (
                                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: S.label }}>
                                    <span style={{ width: 14, height: 4, background: color, borderRadius: 2 }} />
                                    {PHASE_LABELS[key as PhaseKey]}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Tier applicability */}
                    <div style={CARD}>
                        <div style={CARD_LABEL}>Tier applicability</div>
                        <div style={{ textAlign: 'center', margin: '16px 0' }}>
                            <div style={{ fontSize: 40, fontWeight: 700, color: S.ink, lineHeight: 1, letterSpacing: '-0.03em' }}>{universalPct}%</div>
                            <div style={{ fontSize: 10, color: S.tag, marginTop: 6 }}>of plays apply to all tiers</div>
                        </div>
                        <div style={{ width: '100%', display: 'flex', height: 8, overflow: 'hidden', marginBottom: 14, borderRadius: 999 }}>
                            <div style={{ width: `${(stats.tierCounts.all / stats.total) * 100}%`, background: S.ink }} />
                            <div style={{ width: `${(stats.tierCounts.tier_1_2 / stats.total) * 100}%`, background: '#94A3B8' }} />
                            <div style={{ width: `${(stats.tierCounts.tier_3_4 / stats.total) * 100}%`, background: '#CBD5E1' }} />
                        </div>
                        {[
                            { label: 'Universal, all tiers', value: stats.tierCounts.all, color: S.ink, desc: 'Applies regardless of national space capability' },
                            { label: 'Tier 1 and 2 only', value: stats.tierCounts.tier_1_2, color: '#94A3B8', desc: 'Advanced spacefaring nations' },
                            { label: 'Tier 3 and 4 only', value: stats.tierCounts.tier_3_4, color: '#CBD5E1', desc: 'Emerging and nascent nations' },
                        ].map((t, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: `1px solid ${S.divider}` }}>
                                <span style={{ width: 10, height: 10, background: t.color, flexShrink: 0, borderRadius: 2 }} />
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: 11, color: S.sub, fontWeight: 600 }}>{t.label}</div>
                                    <div style={{ fontSize: 10, color: S.muted }}>{t.desc}</div>
                                </div>
                                <span style={{ fontSize: 14, fontWeight: 700, color: S.ink }}>{t.value}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── TEITAS FRAMEWORK ────────────────────────────────────── */}
                <SectionLabel title="TEITAS ethical framework" description="The TEITAS framework names six ethical pillars that guide every play: Tangibility, Equity, Inclusion, Transparency, Accountability and Sustainability. Each play is coded against the pillars it serves." />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 16, marginBottom: 8 }}>
                    <div style={CARD}>
                        <div style={CARD_LABEL}>Pillar coverage</div>
                        <div style={{ height: 168, marginTop: 8 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="50%" outerRadius="60%" data={teitasRadar}>
                                    <PolarGrid stroke={S.border} strokeWidth={1} />
                                    <PolarAngleAxis dataKey="pillar" tick={{ fontSize: 9, fill: S.sub, fontWeight: 600 }} />
                                    <PolarRadiusAxis tick={{ fontSize: 7, fill: S.muted }} />
                                    <Radar name="Plays" dataKey="count" stroke={S.ink} fill={S.ink} fillOpacity={0.04} strokeWidth={1} dot={{ r: 2, fill: S.ink, stroke: S.bg, strokeWidth: 1 }} />
                                    <Tooltip content={<ChartTooltip />} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginTop: 8, paddingTop: 12, borderTop: `1px solid ${S.divider}` }}>
                            {TEITAS_PILLARS.map(p => (
                                <div key={p} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', fontSize: 11, color: S.sub }}>
                                    <span>{p}</span>
                                    <span style={{ fontWeight: 700, color: S.ink }}>{stats.teitasCounts[p] || 0}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div style={CARD}>
                        <div style={CARD_LABEL}>Pillar emphasis by phase</div>
                        <p style={{ ...CARD_DESC, margin: '6px 0 8px' }}>
                            How the ethical emphasis shifts across the roadmap. Inclusion leads in Phase 1, while Accountability rises in Phase 3 as the work moves from building a narrative to institutional governance.
                        </p>
                        <div style={{ height: 168 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={teitasEvolution} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="2 2" stroke="#F1F5FB" vertical={false} strokeWidth={1} />
                                    <XAxis dataKey="pillar" tick={{ fontSize: 8, fill: S.label, fontWeight: 600 }} />
                                    <YAxis tick={{ fontSize: 8, fill: S.muted }} width={24} />
                                    <Tooltip content={<ChartTooltip />} />
                                    <Legend wrapperStyle={{ fontSize: 9, paddingTop: 6 }} />
                                    <Bar dataKey="Phase 1" fill={PHASE_COLORS.awareness} radius={[2, 2, 0, 0]} />
                                    <Bar dataKey="Phase 2" fill={PHASE_COLORS.education_outreach} radius={[2, 2, 0, 0]} />
                                    <Bar dataKey="Phase 3" fill={PHASE_COLORS.long_term_support} radius={[2, 2, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* ── CROSS DIMENSIONAL ───────────────────────────────────── */}
                <SectionLabel title="Cross dimensional view" description="Play density at each stakeholder and phase intersection, demographic reach by age cohort, and audience segmentation by the Space Knowledge Model, which maps sentiment against knowledge level." />
                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.7fr 1fr', gap: 16, marginBottom: 8 }}>
                    {/* Heatmap */}
                    <div style={CARD}>
                        <div style={{ ...CARD_LABEL, marginBottom: 12 }}>Density: phase by stakeholder</div>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                            <thead>
                                <tr style={{ borderBottom: `2px solid ${S.ink}` }}>
                                    <th style={{ textAlign: 'left', padding: '6px 8px', fontSize: 8, color: S.tag, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Stakeholder</th>
                                    <th style={{ textAlign: 'center', padding: '6px 6px', fontSize: 8, color: PHASE_COLORS.awareness, fontWeight: 700 }}>P1</th>
                                    <th style={{ textAlign: 'center', padding: '6px 6px', fontSize: 8, color: PHASE_COLORS.education_outreach, fontWeight: 700 }}>P2</th>
                                    <th style={{ textAlign: 'center', padding: '6px 6px', fontSize: 8, color: PHASE_COLORS.long_term_support, fontWeight: 700 }}>P3</th>
                                    <th style={{ textAlign: 'center', padding: '6px 6px', fontSize: 8, color: S.ink, fontWeight: 700 }}>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {STAKEHOLDER_ORDER.filter(st => stats.heatmap[st]).map((st) => {
                                    const row = stats.heatmap[st];
                                    const total = row.awareness + row.education_outreach + row.long_term_support;
                                    const globalMax = Math.max(...STAKEHOLDER_ORDER.filter(s => stats.heatmap[s]).flatMap(s => Object.values(stats.heatmap[s])));
                                    const cellBg = (val: number) => val > 0 ? `rgba(15, 23, 42, ${Math.max(0.05, (val / globalMax) * 0.4)})` : 'transparent';
                                    return (
                                        <tr key={st} style={{ borderBottom: `1px solid ${S.divider}` }}>
                                            <td style={{ padding: '7px 8px', fontWeight: 600, color: S.sub, fontSize: 11 }}>{STAKEHOLDER_LABELS[st]}</td>
                                            <td style={{ textAlign: 'center', padding: '7px 6px', background: cellBg(row.awareness), fontWeight: 700, color: row.awareness > 0 ? S.ink : S.muted }}>{row.awareness}</td>
                                            <td style={{ textAlign: 'center', padding: '7px 6px', background: cellBg(row.education_outreach), fontWeight: 700, color: row.education_outreach > 0 ? S.ink : S.muted }}>{row.education_outreach}</td>
                                            <td style={{ textAlign: 'center', padding: '7px 6px', background: cellBg(row.long_term_support), fontWeight: 700, color: row.long_term_support > 0 ? S.ink : S.muted }}>{row.long_term_support}</td>
                                            <td style={{ textAlign: 'center', padding: '7px 6px', fontWeight: 700, color: S.ink, fontSize: 12 }}>{total}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Age Cohort */}
                    <div style={CARD}>
                        <div style={{ ...CARD_LABEL, marginBottom: 12 }}>Age cohort reach</div>
                        {[
                            { name: 'Cohort A', age: 'Ages 1 to 18', desc: 'Digital natives, reached through TikTok, Instagram Reels, YouTube Shorts and school curricula.', value: stats.cohortCounts['Cohort A'] },
                            { name: 'Cohort B', age: 'Ages 19 to 60', desc: 'Active workforce and voters, the primary economic and political decision makers.', value: stats.cohortCounts['Cohort B'] },
                            { name: 'Cohort C', age: 'Ages 60 and over', desc: 'Print and broadcast audiences, with high institutional trust and high voter turnout.', value: stats.cohortCounts['Cohort C'] },
                        ].map((c, i) => {
                            const max = Math.max(stats.cohortCounts['Cohort A'], stats.cohortCounts['Cohort B'], stats.cohortCounts['Cohort C']);
                            const pct = (c.value / max) * 100;
                            return (
                                <div key={i} style={{ marginBottom: 16 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                        <div><span style={{ fontSize: 11, fontWeight: 700, color: S.ink }}>{c.name}</span> <span style={{ fontSize: 9, color: S.muted }}>{c.age}</span></div>
                                        <span style={{ fontSize: 14, fontWeight: 700, color: S.ink }}>{c.value}</span>
                                    </div>
                                    <div style={{ height: 6, background: '#F1F5FB', overflow: 'hidden', borderRadius: 999 }}>
                                        <div style={{ height: '100%', width: `${pct}%`, background: S.ink, borderRadius: 999, transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)' }} />
                                    </div>
                                    <div style={{ fontSize: 10, color: S.muted, marginTop: 4, lineHeight: 1.4 }}>{c.desc}</div>
                                </div>
                            );
                        })}
                    </div>

                    {/* SKM */}
                    <div style={CARD}>
                        <div style={{ ...CARD_LABEL, marginBottom: 6 }}>Audience segments</div>
                        <p style={{ margin: '0 0 12px', fontSize: 10, color: S.muted, lineHeight: 1.45 }}>
                            The Space Knowledge Model maps nine audience segments by sentiment, from hostile to supportive, and knowledge, from uninformed to expert. Higher boxes mark more favourable starting positions.
                        </p>
                        {skmBars.map((box, i) => {
                            const boxNum = i + 1;
                            const max = Math.max(...skmBars.map(x => x.value));
                            const pct = max > 0 ? (box.value / max) * 100 : 0;
                            const sentimentColor = [1, 4, 7].includes(boxNum) ? '#DC2626' : [2, 5, 8].includes(boxNum) ? '#D97706' : '#059669';
                            return (
                                <div key={i} style={{ display: 'grid', gridTemplateColumns: '54px 1fr 24px', alignItems: 'center', gap: 8, padding: '3px 0' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                        <span style={{ fontSize: 9, fontWeight: 700, color: S.sub }}>{box.name}</span>
                                        <span style={{ fontSize: 7, color: S.muted, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{SKM_SHORT_NAMES[boxNum]}</span>
                                    </div>
                                    <div style={{ height: 8, background: '#F1F5FB', overflow: 'hidden', position: 'relative', borderRadius: 999 }} title={box.label}>
                                        <div style={{ height: '100%', width: `${pct}%`, background: sentimentColor, opacity: 0.7, borderRadius: 999, transition: 'width 0.6s' }} />
                                    </div>
                                    <div style={{ fontSize: 10, fontWeight: 700, color: S.ink, textAlign: 'right' }}>{box.value}</div>
                                </div>
                            );
                        })}
                        <div style={{ display: 'flex', gap: 12, marginTop: 10, paddingTop: 8, borderTop: `1px solid ${S.divider}`, fontSize: 8, color: S.label }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 4, background: '#DC2626', opacity: 0.7 }} /> Hostile</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 4, background: '#D97706', opacity: 0.7 }} /> Neutral</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 4, background: '#059669', opacity: 0.7 }} /> Supportive</span>
                        </div>
                    </div>
                </div>

                {/* ── STRATEGY BROWSER ────────────────────────────────────── */}
                <SectionLabel title="Play browser" description={`Browse all ${filteredStrategies.length} plays by phase. Expand any row to read its full description, channel assignments, TEITAS pillars and Space Knowledge Model targets.`} />
                <div style={{ ...CARD, marginBottom: 16 }}>
                    <StrategyListSection title="Phase 1: Awareness" strategies={activePhase === null || activePhase === 'awareness' ? stats.phases.awareness : []} accent={PHASE_COLORS.awareness} />
                    <StrategyListSection title="Phase 2: Education and outreach" strategies={activePhase === null || activePhase === 'education_outreach' ? stats.phases.education_outreach : []} accent={PHASE_COLORS.education_outreach} />
                    <StrategyListSection title="Phase 3: Long term support" strategies={activePhase === null || activePhase === 'long_term_support' ? stats.phases.long_term_support : []} accent={PHASE_COLORS.long_term_support} />
                </div>

                {/* ── FOOTER ──────────────────────────────────────────────── */}
                <div style={{ borderTop: `1px solid ${S.border}`, paddingTop: 16, marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ fontSize: 10, color: S.muted }}>Source: ROADMAP Project · {stats.total} plays · deterministic engine, no AI generation</div>
                    <div style={{ fontSize: 10, color: S.muted }}>ROADMAP Project</div>
                </div>
            </div>
        </div>
    );
}
