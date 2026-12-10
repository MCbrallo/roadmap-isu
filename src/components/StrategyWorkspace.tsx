/**
 * ── STRATEGY WORKSPACE v3 ────────────────────────────────────────────────────
 * Premium workspace for ROADMAP STRATEGY. Swiss Editorial design.
 * Strict 2-state evidence model: verified or unavailable.
 * 
 * Left panel: Refined configuration (editorial, not form-like)
 * Right panel: Full strategy output with 7 sections
 */

'use client';

import React, { useState, useCallback, useEffect } from 'react';
import {
    ArrowLeft, FileDown, ExternalLink,
    Milestone, ChevronDown,
    Layers, Users, Radio, ArrowLeftCircle, Copy, Check
} from 'lucide-react';
import Link from 'next/link';
import {
    composeStrategy, ACTOR_LABELS, OBJECTIVE_LABELS,
    type StrategyInputs, type ActorType, type StrategicObjective,
    type AmbitionLevel, type RiskTolerance, type LocalizationDepth,
    type ComposedStrategy,
} from '@/lib/strategyComposer';
import { Gauge, Timeline, Radar, HBars, Donut, StanceBar } from '@/components/report/figures';
import { computeRisk } from '@/lib/riskModel';
import { reachByChannel, fmtReach } from '@/lib/reachModel';
import { priorityScore, fmtUsd } from '@/lib/costModel';
import { computeConfidence } from '@/lib/confidence';
import { getStakeholderProfile } from '@/lib/stakeholderResolver';
import { resolveCountryDossier } from '@/lib/dossierResolver';
import { color as RTOK, riskColor } from '@/lib/design/tokens';
import { assessReadiness, pickQuickWins, buildChannelRoadmap, buildActionBrief, actionBriefText, strategyToAskContext, type ChannelRole } from '@/lib/strategyOps';
import AskLauncher from '@/components/AskLauncher';
import StrategyReport from '@/components/StrategyReport';
import StrategyDashboard from '@/components/StrategyDashboard';
import { getMediaConsumption } from '@/lib/mediaConsumption';
import { getMediaOutlets } from '@/lib/mediaOutlets';
import { GLOSSARY, glossaryForLabel, SKM_BOX_LABELS } from '@/lib/glossary';
import { InfoTip } from '@/components/ui/primitives';

const RISK_SHORT_S: Record<string, string> = { censorship: 'Censorship', pushback: 'Distrust', reach_gap: 'Reach gap', economic: 'Economy', data_confidence: 'Evidence' };

// ── DESIGN TOKENS ────────────────────────────────────────────────────────────
const C = {
    ink: '#0B1220',
    sub: '#334155',
    label: '#64748B',
    muted: '#8597B3',
    divider: '#E8EDF6',
    surface: '#FFFFFF',
    wash: '#F6F8FC',
    accent: '#0F172A',
    accentLight: '#2563EB',
    verified: '#059669',
    verifiedBg: '#ECFDF5',
    verifiedBorder: '#A7F3D0',
    unavailable: '#D97706',
    unavailableBg: '#FFFBEB',
    unavailableBorder: '#FDE68A',
    danger: '#DC2626',
    dangerBg: '#FEF2F2',
    dangerBorder: '#FECACA',
    blue: '#1D4ED8',
    blueBg: '#EFF6FF',
    blueBorder: '#BFDBFE',
};

// ── STRATEGY OUTPUT ──────────────────────────────────────────────────────────

function ActionBriefCard({ s }: { s: ComposedStrategy }) {
    const [copied, setCopied] = useState(false);
    const brief = buildActionBrief(s);
    const copy = () => {
        try {
            navigator.clipboard.writeText(actionBriefText(s));
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch { /* clipboard unavailable */ }
    };
    if (brief.tasks.length === 0) return null;
    return (
        <div style={{ border: `1px solid ${C.divider}`, borderRadius: 12, background: C.wash, padding: '16px 18px', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: (brief.contact || brief.gate) ? 11 : 0 }}>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: C.ink }}>30-Day Action Brief</div>
                <button onClick={copy} className="no-print" type="button" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 11px', background: copied ? C.verifiedBg : C.surface, border: `1px solid ${copied ? C.verifiedBorder : C.divider}`, borderRadius: 7, fontSize: 10, fontWeight: 700, color: copied ? C.verified : C.label, cursor: 'pointer', transition: 'all 140ms' }}>
                    {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy brief</>}
                </button>
            </div>
            {(brief.contact || brief.gate) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {brief.contact && <div style={{ fontSize: 11, color: C.label }}><b style={{ color: C.ink }}>First contact:</b> {brief.contact}</div>}
                    {brief.gate && <div style={{ fontSize: 11, color: C.danger, lineHeight: 1.5 }}><b>Gate before scaling:</b> {brief.gate}</div>}
                </div>
            )}
            <div style={{ fontSize: 10, color: C.muted, marginTop: (brief.contact || brief.gate) ? 9 : 9 }}>The numbered moves are in the table below. Copy brief exports the full thirty day checklist.</div>
        </div>
    );
}

function StrategyOutput({ strategy: s, onPrint }: { strategy: ComposedStrategy; onPrint: () => void }) {
    const intel = s.intelligence;
    const kf = s.keyFigures;
    const allRisks = [...new Set(s.phases.flatMap(p => p.risks))].slice(0, 8);
    const flagUrl = `https://flagcdn.com/w80/${s.iso2.toLowerCase()}.png`;

    // Engine figures (risk / reach / confidence / stakeholder stance)
    const rDoss = resolveCountryDossier(s.iso3);
    const rRisk = computeRisk(s.iso3, rDoss);
    const rReach = reachByChannel(rDoss, s.iso3);
    const rPrio = priorityScore(rDoss, kf.cfiScore ?? 0, rReach);
    const rConf = computeConfidence(s.iso3, rDoss);
    const rSp = getStakeholderProfile(s.iso3);
    const rReachItems = rReach.channels.filter((c: any) => c.reach != null).map((c: any) => ({ label: c.label, value: c.reach as number }));

    // Operational layer (audit fix): readiness gate, quick wins, channel roadmap.
    const mediaUse = getMediaConsumption(s.iso3);
    const outletsData = getMediaOutlets(s.iso3);
    const readiness = assessReadiness(s, { measuredChannels: !!mediaUse });
    const quickWins = pickQuickWins(s, 5);
    const channelPlan = buildChannelRoadmap(s);
    const readinessTone = readiness.verdict === 'ready' ? { fg: C.verified, bg: C.verifiedBg, bd: C.verifiedBorder }
        : readiness.verdict === 'validate' ? { fg: C.unavailable, bg: C.unavailableBg, bd: C.unavailableBorder }
        : { fg: C.danger, bg: C.dangerBg, bd: C.dangerBorder };
    const roleTone: Record<ChannelRole, { bg: string; fg: string; label: string }> = {
        primary: { bg: C.accentLight, fg: '#FFFFFF', label: 'Primary' },
        secondary: { bg: C.blueBg, fg: C.blue, label: 'Also' },
        avoid: { bg: C.dangerBg, fg: C.danger, label: 'Avoid' },
        none: { bg: 'transparent', fg: C.muted, label: '·' },
    };
    const navItems = [
        { id: 'sec-readiness', label: 'Readiness' },
        { id: 'sec-first12', label: 'First 12 mo' },
        ...(quickWins.length ? [{ id: 'sec-quickwins', label: 'Quick wins' }] : []),
        { id: 'sec-roadmap', label: 'Roadmap' },
        ...(channelPlan.channels.length ? [{ id: 'sec-channels', label: 'Channels' }] : []),
        ...(s.stakeholderActivation.length ? [{ id: 'sec-stakeholders', label: 'Stakeholders' }] : []),
    ];

    // Collect all verified claims for the Country Dossier
    const dossierClaims = [
        intel.pressFreedom, intel.internetFreedom, intel.digitalMaturity,
        intel.internetPenetration, intel.trustEnvironment, intel.scienceTrust,
        intel.mediaTrust, intel.languages, intel.localizationBurden,
        intel.youthDemographic, intel.urbanization, intel.spaceCapability,
        intel.broadcastEnvironment,
    ].filter(c => c.level === 'verified');

    // Format large numbers
    const fmtPop = (n: number | null) => {
        if (!n) return null;
        if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
        if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
        if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
        return n.toString();
    };
    const fmtGdp = (n: number | null) => {
        if (!n) return null;
        if (n >= 1000) return `$${(n / 1000).toFixed(1)}K`;
        return `$${n}`;
    };

    return (
        <div className="strategy-print-container" style={{ overflowY: 'auto', padding: '40px 44px 80px', maxWidth: 880, margin: '0 auto', background: '#F6F8FC' }}>

            {/* ── ROADMAP NAVIGATOR (jump links; screen only) ─────────── */}
            <nav className="no-print strategy-jumpnav" aria-label="Jump to section" style={{ position: 'fixed', right: 16, top: '50%', transform: 'translateY(-50%)', zIndex: 25, display: 'flex', flexDirection: 'column', gap: 1, background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', border: `1px solid ${C.divider}`, borderRadius: 11, padding: 5, boxShadow: '0 10px 34px -10px rgba(15,23,42,0.22)' }}>
                {navItems.map(it => (
                    <button key={it.id} type="button" onClick={() => document.getElementById(it.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'right', padding: '6px 10px', borderRadius: 7, fontSize: 10, fontWeight: 700, color: C.label, letterSpacing: '0.02em', whiteSpace: 'nowrap', transition: 'all 130ms' }}
                        onMouseEnter={e => { e.currentTarget.style.background = C.wash; e.currentTarget.style.color = C.ink; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = C.label; }}>
                        {it.label}
                    </button>
                ))}
            </nav>

            {/* ── ACTIONS (fixed, always reachable; screen only) ───────── */}
            <div className="no-print" style={{ position: 'sticky', top: 0, zIndex: 40, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 13px', background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', color: C.label, border: `1px solid ${C.divider}`, borderRadius: 8, fontSize: 10, fontWeight: 700, textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap', boxShadow: '0 6px 20px -8px rgba(15,23,42,0.25)' }}>
                    <ArrowLeft size={13} /> Map
                </Link>
                <button onClick={onPrint} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 15px', background: C.ink, color: '#FFF', border: 'none', borderRadius: 8, fontSize: 10, fontWeight: 700, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap', boxShadow: '0 6px 20px -8px rgba(15,23,42,0.4)' }}>
                    <FileDown size={13} /> Export PDF
                </button>
            </div>

            {/* ── HEADER ───────────────────────────────────────────────── */}
            <div className="print-header" style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', minWidth: 0 }}>
                        <img src={flagUrl} alt={s.countryName} style={{ width: 46, height: 'auto', borderRadius: 3, border: `1px solid ${C.divider}`, marginTop: 3, objectFit: 'cover' }} />
                        <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 5 }}>
                                Tier {s.tier} · {s.archetypeLabel} · {s.actorLabel}
                            </div>
                            <h1 style={{ fontSize: 28, fontWeight: 600, color: C.ink, margin: 0, letterSpacing: '-0.025em', lineHeight: 1.05 }}>
                                {s.countryName}
                            </h1>
                            <div style={{ fontSize: 12, color: C.label, marginTop: 5 }}>
                                {s.objectivesLabels.join(', ')} · {s.ambition} ambition · Confidence {s.confidenceScore}/100
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── INTRODUCTION ─────────────────────────────────────────── */}
            <div className="print-section bare" style={{ marginBottom: 14 }}>
                <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.7, margin: 0, maxWidth: 780 }}>
                    {s.thesis}
                </p>
            </div>

            {/* ── DECISION · the answer up front ───────────────────────── */}
            <div className="print-section bare" style={{ marginBottom: 16 }}>
                <div style={{ border: `1px solid ${readinessTone.bd}`, background: readinessTone.bg, borderRadius: 14, padding: '16px 20px', borderLeft: `4px solid ${readinessTone.fg}` }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                        <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: '-0.01em', color: readinessTone.fg, textTransform: 'uppercase' }}>{readiness.label}</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: readinessTone.fg, opacity: 0.85 }}>Readiness {readiness.score}/100</div>
                    </div>
                    <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.6, marginTop: 6, maxWidth: 740 }}>{readiness.summary}</div>
                    {s.firstYear.immediateMoves.length > 0 && (
                        <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${readinessTone.bd}` }}>
                            <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 9 }}>Start with these three</div>
                            <div style={{ display: 'grid', gap: 9 }}>
                                {s.firstYear.immediateMoves.slice(0, 3).map((m, i) => (
                                    <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                                        <span style={{ fontSize: 11, fontWeight: 700, color: readinessTone.fg, flexShrink: 0, minWidth: 13 }}>{i + 1}</span>
                                        <span style={{ fontSize: 12, color: C.ink, fontWeight: 600, flex: 1, lineHeight: 1.4 }}>{m.action}</span>
                                        <span style={{ fontSize: 10, color: C.accentLight, fontWeight: 700, flexShrink: 0, whiteSpace: 'nowrap' }}>{m.timeline}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ── KEY METRICS · one consistent strip ───────────────────── */}
            <div className="print-section bare" style={{ marginBottom: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', background: C.surface, border: `1px solid ${C.divider}`, borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 3px rgba(15,23,42,0.04)' }}>
                    {[
                        { l: 'Feasibility', v: kf.cfiScore ?? '—', u: kf.cfiScore == null ? '' : '/100', sub: kf.cfiScore == null ? 'no reliable data' : kf.cfiTier?.name, accent: kf.cfiScore == null ? C.ink : kf.cfiScore >= 50 ? C.verified : kf.cfiScore >= 30 ? C.unavailable : C.danger },
                        { l: 'Confidence', v: s.confidenceScore, u: '/100', sub: `${rConf.coverage}% sourced`, accent: s.confidenceScore >= 80 ? C.verified : s.confidenceScore >= 55 ? C.unavailable : C.danger },
                        { l: 'Risk', v: rRisk.overall, u: '/100', sub: 'lower is better', accent: riskColor(rRisk.overall) },
                        { l: 'Peak reach', v: fmtReach(rReach.peak?.reach), u: '', sub: rReach.peak ? rReach.peak.label : 'no data', accent: C.ink },
                        { l: 'Internet', v: kf.internetPenetration != null ? Math.round(kf.internetPenetration) : 'n/a', u: kf.internetPenetration != null ? '%' : '', sub: '', accent: C.ink },
                        { l: 'Media freedom', v: kf.mediaFreedom != null ? Math.round(kf.mediaFreedom) : 'n/a', u: kf.mediaFreedom != null ? '/100' : '', sub: '', accent: C.ink },
                        { l: 'Trust', v: kf.institutionalTrust || 'n/a', u: '', sub: '', accent: C.ink, cap: true },
                        { l: 'Cost per 1k', v: fmtUsd(rPrio.costPer1k), u: '', sub: 'indexed to GDP', accent: C.ink },
                    ].map((k, i) => (
                        <div key={i} style={{ padding: '13px 10px', textAlign: 'center', minWidth: 0, borderRight: (i % 4 !== 3) ? `1px solid ${C.divider}` : 'none', borderTop: i >= 4 ? `1px solid ${C.divider}` : 'none' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, marginBottom: 5 }}>
                                <span style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{k.l}</span>
                                {glossaryForLabel(k.l)?.short && <InfoTip text={glossaryForLabel(k.l)!.short} size={9} />}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 2 }}>
                                <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', color: k.accent, lineHeight: 1, textTransform: (k as any).cap ? 'capitalize' : 'none' }}>{k.v}</span>
                                {k.u && <span style={{ fontSize: 9, color: C.muted, fontWeight: 600 }}>{k.u}</span>}
                            </div>
                            {k.sub && <div style={{ fontSize: 8, color: C.muted, marginTop: 4, lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.sub}</div>}
                        </div>
                    ))}
                </div>
                <div style={{ fontSize: 9, color: C.muted, fontStyle: 'italic', marginTop: 7, textAlign: 'center' }}>Reach and cost are modelled estimates, indexed to local GDP (World Bank). Validate locally before committing budget.</div>
            </div>

            {/* ── CONTEXT & PROVENANCE ────────────────────────────────── */}
            <div className="print-section" style={{ marginBottom: 22 }}>
                <div style={sectionTitle}>Where this roadmap comes from</div>
                <p style={{ fontSize: 12, color: C.sub, lineHeight: 1.8, margin: '0 0 14px' }}>
                    It is generated deterministically, with no AI and no fabrication, by blending two sourced inputs:
                    {' '}<strong style={{ color: C.ink }}>{s.countryName}</strong>&apos;s classification as a{' '}
                    <strong style={{ color: C.ink }}>Tier {s.tier} {s.archetypeLabel}</strong> profile and its evidence dossier,
                    then configured for the levers you chose: a <strong style={{ color: C.ink }}>{s.actorLabel}</strong> pursuing{' '}
                    <strong style={{ color: C.ink }}>{s.objectivesLabels.join(', ')}</strong> at{' '}
                    <strong style={{ color: C.ink }}>{s.ambition}</strong> ambition and{' '}
                    <strong style={{ color: C.ink }}>{s.riskTolerance}</strong> risk tolerance. Localization depth ({s.localization}) is read from the country&apos;s languages.
                </p>
            </div>

            {/* ── READINESS CHECKS ─────────────────────────────────────── */}
            <div className="print-section" style={{ marginBottom: 22 }}>
                <div id="sec-readiness" /><div style={sectionTitle}>Readiness checks</div>
                <p style={{ fontSize: 11, color: C.label, lineHeight: 1.55, margin: '0 0 12px', maxWidth: 720 }}>The five checks behind the readiness verdict above. Each one is either met or still open.</p>
                <div style={{ display: 'flex', gap: 16, alignItems: 'stretch', flexWrap: 'wrap' }}>
                    <div className="sw-2col" style={{ flex: 1, minWidth: 240, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px', alignContent: 'start' }}>
                        {readiness.checks.map((c, i) => (
                            <div key={i} style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                                <span style={{ width: 16, height: 16, borderRadius: '50%', flexShrink: 0, marginTop: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, background: c.ok ? C.verifiedBg : (c.critical ? C.dangerBg : C.unavailableBg), color: c.ok ? C.verified : (c.critical ? C.danger : C.unavailable) }}>{c.ok ? '✓' : '!'}</span>
                                <div>
                                    <div style={{ fontSize: 11, fontWeight: 700, color: C.ink }}>{c.label}{c.critical && !c.ok && <span style={{ color: C.danger }}> · required</span>}</div>
                                    <div style={{ fontSize: 11, color: C.label, lineHeight: 1.45 }}>{c.detail}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                {readiness.blockers.length > 0 && (
                    <div style={{ marginTop: 14, fontSize: 11, color: C.danger, lineHeight: 1.6 }}>
                        <span style={{ fontWeight: 700 }}>Before launch: </span>{readiness.blockers.join(' · ')}
                    </div>
                )}
            </div>

            {/* ── FIRST 12 MONTHS ─────────────────────────────────────── */}
            <div className="print-section" style={{ marginBottom: 22 }}>
                <div id="sec-first12" /><div style={sectionTitle}>First 12 Months</div>
                <ActionBriefCard s={s} />
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                    <thead>
                        <tr style={{ borderBottom: `2px solid ${C.ink}` }}>
                            <th style={{ ...thStyle, width: '50%' }}>Action</th>
                            <th style={{ ...thStyle, width: '35%' }}>Rationale</th>
                            <th style={{ ...thStyle, width: '15%', textAlign: 'right' }}>Timeline</th>
                        </tr>
                    </thead>
                    <tbody>
                        {s.firstYear.immediateMoves.map((m, i) => (
                            <tr key={i} style={{ borderBottom: `1px solid ${C.divider}` }}>
                                <td style={{ ...tdStyle, fontWeight: 600, color: C.ink }}>{m.action}</td>
                                <td style={{ ...tdStyle, color: C.label, lineHeight: 1.5 }}>{m.rationale}</td>
                                <td style={{ ...tdStyle, textAlign: 'right', fontSize: 10, color: C.accentLight, fontWeight: 700 }}>{m.timeline}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Priority contacts */}
                {s.firstYear.firstActors.filter(a => a.actor).length > 0 && (
                    <div style={{ marginTop: 14, fontSize: 11, color: C.sub, lineHeight: 1.7 }}>
                        <span style={{ fontWeight: 700, color: C.ink }}>Priority contacts: </span>
                        {s.firstYear.firstActors.filter(a => a.actor).map((a, i, arr) => (
                            <span key={i}>
                                {a.actor!.name} <span style={{ color: C.muted, fontSize: 9 }}>({a.typeNeeded.replace(/_/g, ' ')})</span>
                                {i < arr.length - 1 ? ' · ' : ''}
                            </span>
                        ))}
                    </div>
                )}

                {/* Actors not found — gaps */}
                {s.firstYear.firstActors.filter(a => a.isGap).length > 0 && (
                    <div style={{ marginTop: 8, fontSize: 10, color: C.muted, lineHeight: 1.6, fontStyle: 'italic' }}>
                        <span style={{ fontWeight: 700, fontStyle: 'normal', color: C.label }}>Gaps to fill: </span>
                        {s.firstYear.firstActors.filter(a => a.isGap).map((a, i, arr) => (
                            <span key={i}>{a.typeNeeded.replace(/_/g, ' ')}: {a.whyFirst}{i < arr.length - 1 ? '; ' : '.'}</span>
                        ))}
                    </div>
                )}

                {/* Validation items */}
                {s.firstYear.validationItems.length > 0 && (
                    <div style={{ marginTop: 14, fontSize: 11, color: C.label, lineHeight: 1.65 }}>
                        <span style={{ fontWeight: 700, color: C.ink }}>Validate before execution: </span>
                        {s.firstYear.validationItems.map(v => v.item).join(' · ')}
                    </div>
                )}

                {/* Success indicators */}
                {s.firstYear.successIndicators.length > 0 && (
                    <div style={{ marginTop: 10, fontSize: 11, color: C.label, lineHeight: 1.65 }}>
                        <span style={{ fontWeight: 700, color: C.ink }}>Success indicators: </span>
                        {s.firstYear.successIndicators.join(' · ')}
                    </div>
                )}
            </div>

            {/* ── QUICK WINS ──────────────────────────────────────────── */}
            {quickWins.length > 0 && (
                <div className="print-section" style={{ marginBottom: 22 }}>
                    <div id="sec-quickwins" /><div style={sectionTitle}>Quick wins to start now</div>
                    <div style={{ fontSize: 11, color: C.label, lineHeight: 1.6, margin: '-8px 0 14px' }}>
                        The plays with the most impact, the fastest and the lowest cost, pulled from across the fifteen year plan.
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
                        {quickWins.map((qw, i) => (
                            <div key={i} style={{ border: `1px solid ${C.divider}`, borderRadius: 12, padding: '13px 15px', background: C.surface, boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
                                    <span style={{ width: 20, height: 20, borderRadius: 6, background: C.accent, color: '#fff', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</span>
                                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: C.accentLight }}>{qw.why}</span>
                                </div>
                                <div style={{ fontSize: 13, fontWeight: 700, color: C.ink, lineHeight: 1.3 }}>{qw.play.strategy_name}</div>
                                <div style={{ fontSize: 11, color: C.label, lineHeight: 1.5, marginTop: 4 }}>{qw.play.tangible_benefit}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ── 15-YEAR ROADMAP ──────────────────────────────────────── */}
            <div className="print-section" style={{ marginBottom: 22 }}>
                <div id="sec-roadmap" /><div style={sectionTitle}>The fifteen year roadmap</div>

                <div style={{ marginBottom: 24 }}>
                    <Timeline phases={s.phases.map(p => ({ number: p.phaseNumber, title: p.title, timeline: p.timeline }))} />
                </div>

                {s.phases.map((p, i) => (
                    <div key={i} className="print-phase" style={{ border: `1px solid ${C.divider}`, borderRadius: 12, padding: '16px 18px', marginBottom: i < s.phases.length - 1 ? 14 : 0 }}>
                        {/* Phase header */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#fff', background: C.ink, borderRadius: 999, width: 22, height: 22, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{p.phaseNumber}</span>
                            <span style={{ fontSize: 13, fontWeight: 700, color: C.ink, letterSpacing: '-0.01em' }}>{p.title}</span>
                            <span style={{ fontSize: 10, color: C.muted, marginLeft: 'auto', fontWeight: 600 }}>{p.timeline}</span>
                        </div>

                        <PhaseBlock label="Why this phase">
                            <div style={{ fontSize: 12, color: C.sub, lineHeight: 1.65 }}>{p.whyThisPhaseHere}</div>
                        </PhaseBlock>

                        <PhaseBlock label="Goal">
                            <div style={{ fontSize: 12, color: C.sub, lineHeight: 1.65 }}>{p.goal}</div>
                        </PhaseBlock>

                        {p.priorities.length > 0 && (
                            <PhaseBlock label="Priorities">
                                <ul style={{ margin: 0, paddingLeft: 16 }}>
                                    {p.priorities.map((pr, k) => <li key={k} style={{ fontSize: 11, color: C.sub, lineHeight: 1.5, marginBottom: 3 }}>{pr}</li>)}
                                </ul>
                            </PhaseBlock>
                        )}

                        <PhaseBlock label="Channels">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {p.channels.primary.length > 0 && <ChipRow label="Lead" items={p.channels.primary} role="primary" />}
                                {p.channels.secondary.length > 0 && <ChipRow label="Also" items={p.channels.secondary} role="also" />}
                                {p.channels.deprioritize.length > 0 && <ChipRow label="Avoid" items={p.channels.deprioritize} role="avoid" />}
                            </div>
                            {p.channels.rationale && <div style={{ fontSize: 10, color: C.muted, lineHeight: 1.55, marginTop: 8 }}>{p.channels.rationale}</div>}
                        </PhaseBlock>

                        <PhaseBlock label="Messengers">
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                                {p.messengers.types.map((t, k) => <span key={k} style={TYPE_CHIP}>{t}</span>)}
                            </div>
                            {p.messengers.named.length > 0 && <div style={{ fontSize: 11, color: C.sub, marginTop: 7 }}><span style={{ fontWeight: 700, color: C.ink }}>Named: </span>{p.messengers.named.map(n => n.name).join(', ')}</div>}
                            {p.messengers.rationale && <div style={{ fontSize: 10, color: C.muted, lineHeight: 1.55, marginTop: 6 }}>{p.messengers.rationale}</div>}
                        </PhaseBlock>

                        {p.leadStakeholders.filter(sl => sl.actor).length > 0 && (
                            <PhaseBlock label="Lead stakeholders">
                                <div style={{ fontSize: 11, color: C.sub, lineHeight: 1.6 }}>
                                    {p.leadStakeholders.filter(sl => sl.actor).map((sl, j, arr) => (
                                        <span key={j}>{sl.actor!.name} <span style={{ color: C.muted }}>({sl.roleDescription.length > 60 ? sl.roleDescription.slice(0, 57) + '...' : sl.roleDescription})</span>{j < arr.length - 1 ? ' · ' : ''}</span>
                                    ))}
                                </div>
                            </PhaseBlock>
                        )}

                        {p.risks.length > 0 && (
                            <PhaseBlock label="Risks">
                                <ul style={{ margin: 0, paddingLeft: 16 }}>
                                    {p.risks.map((r, k) => <li key={k} style={{ fontSize: 11, color: C.sub, lineHeight: 1.5, marginBottom: 3 }}>{r}</li>)}
                                </ul>
                            </PhaseBlock>
                        )}

                        {p.validationNeeds.length > 0 && (
                            <PhaseBlock label="Validation">
                                <div style={{ fontSize: 10, color: C.muted, lineHeight: 1.55 }}>{p.validationNeeds.join(' · ')}</div>
                            </PhaseBlock>
                        )}

                        <PhaseBlock label="Plays in this phase">
                            <div>
                                {p.plays.map((play, j) => (
                                    <StrategyPlayRow key={j} play={play} isLast={j === p.plays.length - 1} />
                                ))}
                            </div>
                        </PhaseBlock>

                        <div style={{ background: C.wash, borderLeft: `3px solid ${C.accent}`, borderRadius: 6, padding: '9px 12px', marginTop: 4 }}>
                            <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 3 }}>Expected outcome</div>
                            <div style={{ fontSize: 11, color: C.sub, lineHeight: 1.55 }}>{p.expectedOutcome}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── CHANNEL ROADMAP ─────────────────────────────────────── */}
            {channelPlan.channels.length > 0 && (
                <div className="print-section" style={{ marginBottom: 22 }}>
                    <div id="sec-channels" /><div style={sectionTitle}>Channel Roadmap</div>
                    <div style={{ fontSize: 11, color: C.label, lineHeight: 1.6, margin: '-8px 0 14px' }}>
                        Which channels lead in each phase, at a glance.
                    </div>
                    <div style={{ border: `1px solid ${C.divider}`, borderRadius: 12, overflow: 'hidden' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1fr', background: C.wash, borderBottom: `1px solid ${C.divider}` }}>
                            <div style={{ padding: '9px 14px', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: C.muted }}>Channel</div>
                            {s.phases.map((p, i) => (
                                <div key={i} style={{ padding: '9px 10px', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: C.muted, textAlign: 'center' }}>Phase {p.phaseNumber}</div>
                            ))}
                        </div>
                        {channelPlan.channels.map((ch, ri) => (
                            <div key={ch} style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1fr', borderBottom: ri < channelPlan.channels.length - 1 ? `1px solid ${C.divider}` : 'none', alignItems: 'center' }}>
                                <div style={{ padding: '8px 14px', fontSize: 12, fontWeight: 600, color: C.ink, textTransform: 'capitalize' }}>{ch}</div>
                                {channelPlan.roles[ch].map((role, ci) => {
                                    const t = roleTone[role];
                                    return (
                                        <div key={ci} style={{ padding: '7px 8px', display: 'flex', justifyContent: 'center' }}>
                                            {role === 'none'
                                                ? <span style={{ color: C.muted, fontSize: 12 }}>·</span>
                                                : <span style={{ fontSize: 9, fontWeight: 700, padding: '3px 9px', borderRadius: 5, background: t.bg, color: t.fg, textTransform: 'uppercase', letterSpacing: '0.03em' }}>{t.label}</span>}
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                    <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 10, color: C.label }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 9, height: 9, borderRadius: 3, background: C.accentLight }} />Primary</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 9, height: 9, borderRadius: 3, background: C.blueBg, border: `1px solid ${C.blueBorder}` }} />Also used</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 9, height: 9, borderRadius: 3, background: C.dangerBg, border: `1px solid ${C.dangerBorder}` }} />Avoid</span>
                    </div>
                </div>
            )}

            {/* ── MEASURED CHANNEL EVIDENCE (Reuters DNR) ─────────────── */}
            {(mediaUse || (outletsData && outletsData.trusted.length > 0)) && (
                <div className="print-section" style={{ marginBottom: 22 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ ...sectionTitle, borderBottom: 'none', marginBottom: 0, paddingBottom: 0 }}>Measured Channel Evidence</div>
                        <span style={{ fontSize: 8, fontWeight: 700, color: C.verified, background: C.verifiedBg, border: `1px solid ${C.verifiedBorder}`, padding: '1px 6px', borderRadius: 4, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Measured</span>
                    </div>
                    <div style={{ borderBottom: `1px solid ${C.ink}`, marginBottom: 14, paddingBottom: 6 }} />
                    <div style={{ fontSize: 11, color: C.label, lineHeight: 1.6, margin: '-8px 0 14px' }}>
                        Real audience behaviour for {s.countryName} (Reuters Institute Digital News Report). Use this to ground the modelled channel plan above.
                    </div>
                    <div className="sw-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                        {mediaUse && (
                            <div>
                                <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 9 }}>Platforms used for news</div>
                                {mediaUse.forNews.slice(0, 6).map(p => {
                                    const max = mediaUse.forNews[0].pct || 1;
                                    return (
                                        <div key={p.key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                            <span style={{ width: 70, fontSize: 11, fontWeight: 600, color: C.ink, flexShrink: 0 }}>{p.name}</span>
                                            <div style={{ flex: 1, height: 7, background: C.divider, borderRadius: 999, overflow: 'hidden' }}>
                                                <div style={{ width: `${(p.pct / max) * 100}%`, height: '100%', background: C.accentLight, borderRadius: 999 }} />
                                            </div>
                                            <span style={{ width: 28, textAlign: 'right', fontSize: 11, fontWeight: 700, color: C.ink }}>{p.pct}%</span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        {outletsData && outletsData.trusted.length > 0 && (
                            <div>
                                <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 9 }}>Most trusted outlets (candidate messengers)</div>
                                {outletsData.trusted.slice(0, 6).map((o, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', borderBottom: i < 5 ? `1px solid ${C.divider}` : 'none' }}>
                                        <span style={{ width: 14, fontSize: 10, fontWeight: 700, color: C.muted, flexShrink: 0 }}>{i + 1}</span>
                                        <span style={{ flex: 1, fontSize: 11, fontWeight: 600, color: C.ink, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.name}</span>
                                        {o.net != null && <span style={{ fontSize: 10, fontWeight: 700, color: o.net >= 30 ? C.verified : C.sub, flexShrink: 0 }}>{o.net > 0 ? '+' : ''}{o.net}</span>}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div style={{ fontSize: 9, color: C.muted, marginTop: 12, fontStyle: 'italic' }}>Source: Reuters Institute Digital News Report 2025 (CC BY 4.0). Net trust is the percent who trust minus the percent who distrust.</div>
                </div>
            )}

            {/* ── SUPPORTING EVIDENCE · appendix ──────────────────────── */}
            <div className="print-section bare" style={{ marginBottom: 28, paddingTop: 16, borderTop: `2px solid ${C.divider}` }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.ink, textTransform: 'uppercase', letterSpacing: '0.12em' }}>Supporting evidence and detail</div>
                <div style={{ fontSize: 11, color: C.label, marginTop: 5, lineHeight: 1.55, maxWidth: 560 }}>The full country profile and the risk and reach analysis the plan above is built on. Read it for the underlying numbers, or skip ahead if you only need the plan.</div>
            </div>

            {/* ── COUNTRY DOSSIER ──────────────────────────────────────── */}
            <div className="print-section" style={{ marginBottom: 22 }}>
                <div style={sectionTitle}>Country Dossier</div>
                <p style={{ fontSize: 12, color: C.sub, lineHeight: 1.75, margin: '0 0 14px' }}>
                    Communication Feasibility Index: <strong>{kf.cfiScore == null ? 'no reliable data' : `${kf.cfiScore}/100`}</strong>{kf.cfiScore != null && <> ({kf.cfiTier.label}, {kf.cfiTier.name})</>}.<br/>
                    {intel.environmentSummary}
                </p>

                {/* Space capability */}
                {kf.agencyName && (
                    <div style={{ marginBottom: 14, fontSize: 11, color: C.sub, lineHeight: 1.7 }}>
                        <span style={{ fontWeight: 700, color: C.ink }}>Space agency: </span>
                        {kf.agencyName}{kf.agencyEstablished ? ` (est. ${kf.agencyEstablished})` : ''}.
                        {kf.keyMissions.length > 0 && (
                            <span> Key missions: {kf.keyMissions.join('; ')}.</span>
                        )}
                    </div>
                )}

                {/* Trust findings */}
                {kf.trustFindings.length > 0 && (
                    <div style={{ marginBottom: 14 }}>
                        <div style={{ fontSize: 9, fontWeight: 700, color: C.ink, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Trust Environment</div>
                        {kf.trustFindings.map((f, i) => (
                            <div key={i} style={{ fontSize: 11, color: C.sub, lineHeight: 1.6, paddingLeft: 12, borderLeft: `1px solid ${C.divider}`, marginBottom: 4 }}>{f}</div>
                        ))}
                    </div>
                )}

                {/* Intelligence grid */}
                {dossierClaims.length > 0 && (
                    <div className="sw-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 28px' }}>
                        {dossierClaims.map((c, i) => (
                            <div key={i} style={{ padding: '7px 0', borderBottom: `1px solid ${C.divider}`, fontSize: 11, lineHeight: 1.5 }}>
                                <span style={{ color: C.ink, fontWeight: 600 }}>{c.claim}</span>
                                {c.source && <span style={{ color: C.muted, fontSize: 9, marginLeft: 4 }}>({c.source})</span>}
                            </div>
                        ))}
                    </div>
                )}

                {/* Internet note */}
                {kf.mobileNote && (
                    <div style={{ marginTop: 10, fontSize: 10, color: C.label, lineHeight: 1.6, fontStyle: 'italic' }}>
                        {kf.mobileNote}
                    </div>
                )}

                {s.dataGaps.length > 0 && (
                    <div style={{ marginTop: 12, fontSize: 10, color: C.muted, lineHeight: 1.6 }}>
                        <span style={{ fontWeight: 700, color: C.label }}>Data gaps: </span>
                        {s.dataGaps.join(' · ')}
                    </div>
                )}
            </div>

            {/* ── COMMUNICATION RISK & REACH (figures) ─────────────────── */}
            <div className="print-section" style={{ marginBottom: 22 }}>
                <div style={sectionTitle}>Communication Risk & Reach</div>
                <div style={{ display: 'flex', gap: 24, alignItems: 'center', marginBottom: 16 }}>
                    <Radar axes={rRisk.dimensions.map((x: any) => ({ label: RISK_SHORT_S[x.key] || x.label, value: x.score }))} size={196} />
                    <div style={{ flex: 1 }}>
                        {rRisk.dimensions.map((dim: any) => (
                            <div key={dim.key} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0' }}>
                                <span style={{ width: '46%', fontSize: 10, color: C.sub }}>{dim.label}</span>
                                <div style={{ flex: 1, height: 6, background: '#EEF2FA', borderRadius: 999 }}><div style={{ width: `${dim.score}%`, height: '100%', background: riskColor(dim.score), borderRadius: 999 }} /></div>
                                <span style={{ width: 22, textAlign: 'right', fontSize: 10, fontWeight: 700, color: riskColor(dim.score) }}>{dim.score}</span>
                            </div>
                        ))}
                        <div style={{ fontSize: 9, color: C.muted, marginTop: 6 }}>Overall communication risk index <strong style={{ color: riskColor(rRisk.overall) }}>{rRisk.overall}/100</strong>.</div>
                    </div>
                </div>
                {rReachItems.length > 0 && (
                    <>
                        <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '10px 0 6px' }}>Modelled reach by channel</div>
                        <HBars items={rReachItems} fmt={fmtReach} />
                        <div style={{ fontSize: 8, color: C.muted, fontStyle: 'italic', marginTop: 4 }}>{rReach.reachBasis}. Cost {rReach.costBasis.replace(/^Modelled · /, 'modelled, ').toLowerCase()}. These are not measured figures, so validate locally before budgeting.</div>
                    </>
                )}
            </div>

            {/* ── STAKEHOLDER MAP ──────────────────────────────────────── */}
            {s.stakeholderActivation.length > 0 && (
                <div className="print-section" style={{ marginBottom: 22 }}>
                    <div id="sec-stakeholders" /><div style={sectionTitle}>Stakeholder Map</div>
                    {rSp && (
                        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 14 }}>
                            <Donut size={104} centerTop={`${rSp.archetype.skm_distribution.supporters_pct}%`} centerSub="SUPPORT"
                                segments={[{ value: rSp.archetype.skm_distribution.supporters_pct, color: RTOK.success, label: 'Support' }, { value: rSp.archetype.skm_distribution.neutral_pct, color: RTOK.faint, label: 'Neutral' }, { value: rSp.archetype.skm_distribution.opponents_pct, color: RTOK.danger, label: 'Oppose' }]} />
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: C.muted, marginBottom: 6 }}>Public stance distribution</div>
                                <StanceBar segments={[{ value: rSp.archetype.skm_distribution.supporters_pct, color: RTOK.success }, { value: rSp.archetype.skm_distribution.neutral_pct, color: RTOK.faint }, { value: rSp.archetype.skm_distribution.opponents_pct, color: RTOK.danger }]} />
                                <div style={{ fontSize: 9, color: C.muted, marginTop: 5 }}>{rSp.archetype.skm_distribution.supporters_pct}% supportive · {rSp.archetype.skm_distribution.neutral_pct}% neutral · {rSp.archetype.skm_distribution.opponents_pct}% opposed</div>
                            </div>
                        </div>
                    )}
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
                        <thead>
                            <tr style={{ borderBottom: `2px solid ${C.ink}` }}>
                                <th style={thStyle}>Organization</th>
                                <th style={thStyle}>Type</th>
                                <th style={thStyle}>Strategic Role</th>
                                <th style={{ ...thStyle, textAlign: 'right' }}>Link</th>
                            </tr>
                        </thead>
                        <tbody>
                            {s.stakeholderActivation.map((sa, i) => (
                                <tr key={i} style={{ borderBottom: `1px solid ${C.divider}` }}>
                                    <td style={{ ...tdStyle, fontWeight: 600, color: C.ink }}>{sa.actor.name}</td>
                                    <td style={{ ...tdStyle, color: C.muted, fontSize: 9, textTransform: 'uppercase' }}>{sa.actor.type.replace(/_/g, ' ')}</td>
                                    <td style={{ ...tdStyle, color: C.label, lineHeight: 1.5 }}>{sa.whyMatters}</td>
                                    <td style={{ ...tdStyle, textAlign: 'right' }}>
                                        {sa.actor.website ? (
                                            <a href={sa.actor.website} target="_blank" rel="noopener noreferrer" style={{ fontSize: 9, color: C.accentLight, textDecoration: 'none' }}>↗</a>
                                        ) : <span style={{ color: C.muted }}>·</span>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ── RISKS & CONSTRAINTS ─────────────────────────────────── */}
            <div className="print-section" style={{ marginBottom: 22 }}>
                <div style={sectionTitle}>Risks &amp; Constraints</div>
                <p style={{ fontSize: 11, color: C.label, lineHeight: 1.55, margin: '0 0 12px', maxWidth: 720 }}>The constraints that shape this plan, pulled together from across the three phases.</p>
                {allRisks.length > 0 && (
                    <div style={{ display: 'grid', gap: 8, marginBottom: allRisks.length && s.antiPatterns.length ? 18 : 0 }}>
                        {allRisks.map((r, i) => (
                            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 11, color: C.sub, lineHeight: 1.55, background: C.wash, border: `1px solid ${C.divider}`, borderRadius: 9, padding: '9px 12px' }}>
                                <span style={{ width: 6, height: 6, borderRadius: '50%', background: C.unavailable, flexShrink: 0, marginTop: 5 }} />
                                <span>{r.replace(/[.\s]+$/, '')}.</span>
                            </div>
                        ))}
                    </div>
                )}
                {s.antiPatterns.length > 0 && (
                    <>
                        <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>What to avoid</div>
                        <div style={{ display: 'grid', gap: 7 }}>
                            {s.antiPatterns.slice(0, 5).map((ap, i) => (
                                <div key={i} style={{ fontSize: 11, color: C.sub, lineHeight: 1.5, borderLeft: `3px solid ${C.danger}`, background: C.dangerBg, borderRadius: '0 8px 8px 0', padding: '8px 13px' }}>
                                    <strong style={{ color: C.danger }}>{ap.condition.replace(/[.:\s]+$/, '')}.</strong> {ap.guidance.replace(/[.\s]+$/, '')}.
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>

            {/* ── EVIDENCE & CONFIDENCE ───────────────────────────────── */}
            <div className="print-section" style={{ marginBottom: 22 }}>
                <div style={sectionTitle}>Evidence & Confidence</div>
                <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
                    <Donut size={108} centerTop={String(rConf.score)} centerSub="CONFIDENCE"
                        segments={[{ value: rConf.breakdown.direct, color: RTOK.direct, label: 'Direct' }, { value: rConf.breakdown.proxy, color: RTOK.proxy, label: 'Proxy' }, { value: rConf.breakdown.gap, color: RTOK.gap, label: 'Gap' }]} />
                    <div style={{ flex: 1, fontSize: 10, color: C.sub, lineHeight: 1.6 }}>
                        <div><span style={{ color: RTOK.direct, fontWeight: 700 }}>● Direct evidence</span> {rConf.breakdown.direct} fields measured directly by an official or survey source.</div>
                        <div><span style={{ color: RTOK.proxy, fontWeight: 700 }}>● Proxy / inference</span> {rConf.breakdown.proxy} fields from regional or indirect data.</div>
                        <div><span style={{ color: RTOK.gap, fontWeight: 700 }}>● Honest gap</span> {rConf.breakdown.gap} fields with no authoritative source.</div>
                        <div style={{ marginTop: 5, color: C.muted }}>Sourced coverage {rConf.coverage}% of the checked fields.</div>
                    </div>
                </div>
            </div>

            {/* ── REFERENCES (APA) ───────────────────────────────────── */}
            <div className="print-section" style={{ borderTop: `1px solid ${C.divider}`, paddingTop: 16 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>
                    References
                </div>
                <div style={{ columns: '2', columnGap: 28 }}>
                    {s.evidenceSources.map((src, i) => (
                        <div key={i} style={{ fontSize: 9, color: C.muted, lineHeight: 1.5, marginBottom: 4, breakInside: 'avoid' }}>
                            <sup style={{ fontSize: 6, fontWeight: 700, marginRight: 2 }}>{i + 1}</sup>
                            {src.label}{src.year ? ` (${src.year}).` : '.'} <em>{src.type}.</em>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── FOOTER ──────────────────────────────────────────────── */}
            <div style={{ marginTop: 16, paddingTop: 10, textAlign: 'center' }}>
                <div style={{ fontSize: 8, color: C.muted }}>
                    Generated {new Date(s.generatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} · {intel.totalVerified} verified / {intel.totalUnavailable} unavailable · Deterministic engine · v3.0
                </div>
            </div>
        </div>
    );
}

// ── TABLE STYLES ─────────────────────────────────────────────────────────────

const sectionTitle: React.CSSProperties = {
    fontSize: 10, fontWeight: 600, color: '#8597B3', textTransform: 'uppercase',
    letterSpacing: '0.1em', marginBottom: 14,
};

const thStyle: React.CSSProperties = {
    padding: '6px 8px', fontSize: 9, fontWeight: 700, color: C.muted,
    textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'left',
};

const tdStyle: React.CSSProperties = {
    padding: '8px 8px', fontSize: 11, verticalAlign: 'top',
};

// ── EMPTY STATE ──────────────────────────────────────────────────────────────

function EmptyState() {
    const items = [
        { icon: Layers, title: 'Three phases over 15 years', desc: 'Awareness, education and long term support, sequenced over time.' },
        { icon: Users, title: 'Named stakeholders', desc: 'Plays mapped to space agencies, government, academia and more.' },
        { icon: Radio, title: 'Channel-matched', desc: 'Media drawn from the country’s real communication matrix.' },
    ];
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', boxSizing: 'border-box', padding: '48px 40px' }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: C.wash, border: `1px solid ${C.divider}`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
                <Milestone size={24} strokeWidth={1.5} color={C.accentLight} />
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.025em', color: C.ink, margin: '0 0 8px', textAlign: 'center' }}>
                Your roadmap starts here
            </h2>
            <p style={{ fontSize: 13, color: C.label, maxWidth: 400, lineHeight: 1.6, margin: 0, textAlign: 'center' }}>
                Pick a country on the map, open its dossier and choose <strong style={{ color: C.ink }}>Build strategy</strong>. The engine then composes a personalized fifteen year communication roadmap grounded in verified evidence.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 28, width: '100%', maxWidth: 440 }}>
                {items.map((it, i) => {
                    const Icon = it.icon;
                    return (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 13, padding: '13px 15px', background: C.surface, border: `1px solid ${C.divider}`, borderRadius: 12, boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
                            <div style={{ width: 34, height: 34, borderRadius: 9, background: C.wash, border: `1px solid ${C.divider}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <Icon size={15} strokeWidth={1.8} color={C.accentLight} />
                            </div>
                            <div>
                                <div style={{ fontSize: 13, fontWeight: 700, color: C.ink }}>{it.title}</div>
                                <div style={{ fontSize: 12, color: C.label, lineHeight: 1.45, marginTop: 1 }}>{it.desc}</div>
                            </div>
                        </div>
                    );
                })}
            </div>
            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 24, fontSize: 12, fontWeight: 700, color: C.ink, textDecoration: 'none', padding: '8px 16px', border: `1px solid ${C.divider}`, borderRadius: 9, background: C.surface }}>
                <ArrowLeftCircle size={14} strokeWidth={1.8} /> Back to the map
            </Link>
        </div>
    );
}

// A small labelled line inside an expanded play.
function PlayLine({ label, children, muted }: { label: string; children: React.ReactNode; muted?: boolean }) {
    return (
        <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>{label}</div>
            <div style={{ fontSize: 11, color: muted ? C.muted : C.sub, lineHeight: 1.6 }}>{children}</div>
        </div>
    );
}

const PLAY_CHIP: React.CSSProperties = { fontSize: 9, fontWeight: 600, color: C.accentLight, background: '#EFF4FF', border: '1px solid #DCE6FB', borderRadius: 999, padding: '2px 8px', whiteSpace: 'nowrap' };

// A labelled block inside a phase card.
function PhaseBlock({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div style={{ marginBottom: 11 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 5 }}>{label}</div>
            {children}
        </div>
    );
}

// Channel role colors: green lead, blue also, red avoid.
const CH_ROLE: Record<string, { c: string; bg: string; bd: string }> = {
    primary: { c: C.verified, bg: C.verifiedBg, bd: C.verifiedBorder },
    also: { c: C.accentLight, bg: '#EFF4FF', bd: '#DCE6FB' },
    avoid: { c: C.danger, bg: C.dangerBg, bd: C.dangerBorder },
};
function ChipRow({ label, items, role }: { label: string; items: string[]; role: keyof typeof CH_ROLE }) {
    const t = CH_ROLE[role];
    return (
        <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', minWidth: 34, flexShrink: 0 }}>{label}</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {items.map((c, i) => <span key={i} style={{ fontSize: 9, fontWeight: 600, color: t.c, background: t.bg, border: `1px solid ${t.bd}`, borderRadius: 999, padding: '2px 9px', whiteSpace: 'nowrap' }}>{c}</span>)}
            </div>
        </div>
    );
}
const TYPE_CHIP: React.CSSProperties = { fontSize: 9, fontWeight: 600, color: C.sub, background: C.wash, border: `1px solid ${C.divider}`, borderRadius: 999, padding: '2px 9px', whiteSpace: 'nowrap' };

function StrategyPlayRow({ play, isLast }: { play: any; isLast: boolean }) {
    const [expanded, setExpanded] = useState(false);
    const pillars: string[] = Array.isArray(play.teitas_pillars) ? play.teitas_pillars : [];
    const skm: (string | number)[] = Array.isArray(play.skm_boxes) ? play.skm_boxes : [];
    const hasFrameworks = pillars.length > 0 || skm.length > 0;

    return (
        <div style={{ borderBottom: isLast ? 'none' : `1px solid ${C.divider}` }}>
            <div
                onClick={() => setExpanded(!expanded)}
                style={{
                    display: 'flex', gap: 10, padding: '8px 0', cursor: 'pointer',
                    alignItems: 'baseline'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 64 }}>
                    <ChevronDown size={12} style={{ color: C.muted, transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                    <span style={{ fontSize: 9, color: C.muted, fontWeight: 600, textTransform: 'uppercase' }}>{play.timeline}</span>
                </div>
                <div style={{ flex: 1, fontSize: 11 }}>
                    <span style={{ fontWeight: 600, color: C.ink }}>{play.strategy_name}</span>
                    <span style={{ color: C.label }}>: {play.tangible_benefit}</span>
                </div>
            </div>

            <div className="play-details" style={{ padding: '2px 0 14px 74px', animation: 'fadeIn 0.2s ease-in', display: expanded ? 'block' : 'none' }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 3 }}>What it is</div>
                <div style={{ fontSize: 11, color: C.sub, lineHeight: 1.6, marginBottom: 10, background: C.wash, padding: '10px 14px', borderRadius: 6, borderLeft: `2px solid ${C.accent}` }}>
                    {play.detailed_description || 'A full guide for this play is not yet written.'}
                </div>
                {play.communication_media && <PlayLine label="How it is run">{play.communication_media}</PlayLine>}
                {play.notes && <PlayLine label="Note" muted>{play.notes}</PlayLine>}

                {hasFrameworks && (
                    <div style={{ marginTop: 4, paddingTop: 10, borderTop: `1px solid ${C.divider}` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
                            <span style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Frameworks this play applies</span>
                            <InfoTip text={`${GLOSSARY.teitas.term}. ${GLOSSARY.teitas.whatItIs} ${GLOSSARY.skm.term}. ${GLOSSARY.skm.whatItIs}`} size={10} />
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {pillars.map((p, i) => <span key={`p${i}`} style={PLAY_CHIP}>{p}</span>)}
                            {skm.map((b, i) => <span key={`s${i}`} style={{ ...PLAY_CHIP, color: C.muted, background: C.wash, border: `1px solid ${C.divider}` }}>{SKM_BOX_LABELS[Number(b)] || `SKM box ${b}`}</span>)}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// ── MAIN ─────────────────────────────────────────────────────────────────────

export default function StrategyWorkspace({ initialIso3, initialInputs }: { initialIso3?: string; initialInputs?: Partial<StrategyInputs> }) {
    const [inputs] = useState<Partial<StrategyInputs>>({
        iso3: initialIso3 || '', ambition: 'standard', riskTolerance: 'balanced', localization: 'medium', notes: '',
        ...initialInputs
    });
    const [strategy, setStrategy] = useState<ComposedStrategy | null>(null);
    const [generating, setGenerating] = useState(false);

    const handleGenerate = useCallback(() => {
        if (!inputs.iso3 || !inputs.actorType || !inputs.objectives || inputs.objectives.length === 0) return;
        setGenerating(true);
        setTimeout(() => {
            setStrategy(composeStrategy({
                iso3: inputs.iso3!, actorType: inputs.actorType!, objectives: inputs.objectives!,
                ambition: inputs.ambition || 'standard', riskTolerance: inputs.riskTolerance || 'balanced',
                localization: inputs.localization || 'medium', notes: inputs.notes || '',
            }));
            setGenerating(false);
        }, 300);
    }, [inputs]);

    useEffect(() => {
        if (initialInputs?.iso3 && initialInputs?.actorType && initialInputs?.objectives && initialInputs.objectives.length > 0 && !strategy && !generating) {
            handleGenerate();
        }
    }, [initialInputs, strategy, generating, handleGenerate]);

    return (
        <div className="strategy-workspace-root" style={{ display: 'flex', height: '100%', fontFamily: 'var(--font-display), system-ui, sans-serif' }}>
            <div className="strategy-workspace-column" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                {/* ── CONTENT · only the generated strategy; configuration now lives in the right-side onboarding ── */}
                <div className="print-full-width" style={{ flex: 1, overflowY: 'auto', background: strategy ? C.surface : C.wash }}>
                    {generating ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 14 }}>
                            <div style={{ width: 26, height: 26, borderRadius: '50%', border: `2px solid ${C.divider}`, borderTopColor: C.ink, animation: 'spin 0.7s linear infinite' }} />
                            <span style={{ fontSize: 12, fontWeight: 600, color: C.label }}>Composing the roadmap…</span>
                        </div>
                    ) : strategy ? (
                        <StrategyOutput strategy={strategy} onPrint={() => window.print()} />
                    ) : (
                        <StrategyDashboard generated={strategy || undefined} />
                    )}
                </div>
            </div>
            {/* Ask · grounded assistant that can answer about THIS generated strategy */}
            {strategy && (
                <div className="no-print">
                    <AskLauncher strategyContext={strategyToAskContext(strategy)} />
                </div>
            )}
            {/* Branded, print-grade report · hidden on screen, swapped in for the PDF export */}
            <div className="strategy-report-print">{strategy && <StrategyReport strategy={strategy} />}</div>
            <style>{`
                .strategy-report-print { display: none; }
                @media print {
                    /* Differentiate web vs PDF: hide the interactive view, print the branded report. */
                    .strategy-workspace-column { display: none !important; }
                    .strategy-report-print { display: block !important; }
                }
            `}</style>
            <style>{`@keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
                .strategy-print-container { font-variant-numeric: tabular-nums; }
                .strategy-print-container .print-section:not(.bare) { background: #FFFFFF; border: 1px solid #E8EDF6; border-radius: 16px; box-shadow: 0 1px 3px rgba(15,23,42,0.04); padding: 22px 24px; margin-bottom: 16px !important; }
                .strategy-print-container [id^="sec-"] { scroll-margin-top: 60px; }
                @media (max-width: 1080px) { .strategy-jumpnav { display: none !important; } }
                @media (max-width: 768px) {
                    .strategy-print-container .print-section:not(.bare) { padding: 16px 16px; }
                    .strategy-workspace-root { flex-direction: column; height: auto; min-height: 100vh; }
                    #config-side-panel { width: 100% !important; height: auto !important; max-height: 58vh; border-right: none !important; border-bottom: 1px solid #1E293B; }
                    .strategy-workspace-column { min-height: 60vh; }
                    .strategy-print-container { padding: 24px 16px 64px !important; max-width: 100% !important; }
                    .sw-2col { grid-template-columns: 1fr !important; }
                }
                @media print {
                    /* ── Hide all UI chrome ── */
                    #main-app-container, .no-print, #config-side-panel, nav, header, button { display: none !important; }
                    
                    /* ── Page setup ── */
                    @page { margin: 20mm 18mm 16mm 18mm; size: A4; }
                    @page :first { margin-top: 14mm; }
                    html, body { background: white !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; height: auto !important; }
                    
                    /* ── Typography — editorial serif ── */
                    body {
                        font-family: Georgia, 'Times New Roman', serif !important;
                        font-size: 9pt !important;
                        line-height: 1.5 !important;
                        color: #0B1220 !important;
                        -webkit-print-color-adjust: exact;
                        color-adjust: exact;
                    }
                    
                    /* ── Layout resets ── */
                    #main-app-container, .no-print, #config-side-panel, nav, header, button, #print-container-wrapper { display: none !important; }
                    .strategy-overlay { position: static !important; inset: auto !important; height: auto !important; display: block !important; overflow: visible !important; min-height: 0 !important; }
                    .strategy-workspace-root { display: block !important; height: auto !important; overflow: visible !important; position: static !important; min-height: 0 !important; }
                    /* The interactive web view is never printed; the branded StrategyReport is printed instead. */
                    .strategy-workspace-column { display: none !important; }
                    .strategy-report-print { display: block !important; }
                    
                    /* ── Section control ── */
                    .print-section { 
                        page-break-inside: avoid; 
                        break-inside: avoid; 
                        margin-bottom: 12pt !important; 
                    }
                    .print-phase {
                        page-break-before: always;
                        padding-top: 10pt;
                    }
                    
                    /* ── Watermark header ── */
                    .print-header::before {
                        content: 'ROADMAP STRATEGY  ·  CONFIDENTIAL';
                        display: block;
                        font-size: 6pt;
                        letter-spacing: 0.3em;
                        text-transform: uppercase;
                        color: #999;
                        border-bottom: 0.3pt solid #ccc;
                        padding-bottom: 3mm;
                        margin-bottom: 4mm;
                        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif !important;
                        font-weight: 300;
                    }
                    
                    /* ── Title ── */
                    h1 {
                        font-size: 18pt !important;
                        font-weight: 400 !important;
                        line-height: 1.1 !important;
                        font-family: Georgia, 'Times New Roman', serif !important;
                        color: #111 !important;
                    }
                    
                    /* ── Flag ── */
                    .print-header img {
                        width: 32px !important;
                        border: 0.25pt solid #ddd !important;
                        border-radius: 1px !important;
                    }
                    
                    /* ── Tables — clean editorial ── */
                    .strategy-print-container table { font-size: 7.5pt !important; border-collapse: collapse !important; }
                    .strategy-print-container th {
                        font-size: 6pt !important;
                        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif !important;
                        font-weight: 600 !important;
                        text-transform: uppercase !important;
                        letter-spacing: 0.08em !important;
                        color: #666 !important;
                        padding: 3px 5px !important;
                    }
                    .strategy-print-container td { font-size: 7.5pt !important; padding: 4px 5px !important; line-height: 1.35 !important; }
                    
                    /* ── Section titles ── */
                    .print-section > div:first-child {
                        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif !important;
                    }
                    
                    /* ── Key figures row — centered stats ── */
                    .print-section[style*="space-between"] {
                        border-top: 0.3pt solid #ccc !important;
                        border-bottom: 0.3pt solid #ccc !important;
                        padding: 8pt 0 !important;
                        margin-bottom: 12pt !important;
                    }
                    .print-section[style*="space-between"] > div > div:first-child {
                        font-size: 14pt !important;
                        font-family: Georgia, serif !important;
                        color: #111 !important;
                    }
                    .print-section[style*="space-between"] > div > div:last-child {
                        font-size: 5.5pt !important;
                        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif !important;
                        color: #888 !important;
                    }
                    
                    /* ── Compact inline text ── */
                    p, div { orphans: 3; widows: 3; }
                    
                    /* ── Phase page breaks ── */
                    .print-section:nth-child(n+6) { page-break-before: auto; }
                    
                    /* ── Links ── */
                    a { color: #111 !important; text-decoration: none !important; }
                    a::after { content: '' !important; }
                    
                    /* ── No UI backgrounds in print (but keep border rules) ── */
                    .strategy-print-container > div { background: transparent !important; }
                    
                    /* ── Resolving White Space Animation Bug ── */
                    * { animation: none !important; transition: none !important; }
                    .play-details { display: block !important; padding: 4px 0 12px 14px !important; margin-left: 18px !important; border-left: 0.5pt solid #ddd !important; }
                    .play-details-box { background: transparent !important; padding: 0 !important; border: none !important; color: #333 !important; font-family: Georgia, 'Times New Roman', serif !important; font-size: 9pt !important; line-height: 1.6 !important; margin-bottom: 8px !important; }
                    
                    /* ── Border left on trust findings ── */
                    div[style*="borderLeft"] { border-left-color: #ccc !important; }
                    
                    /* ── Grid columns for intelligence ── */
                    .strategy-print-container div[style*="gridTemplateColumns"] { gap: 1px 16px !important; }
                    .strategy-print-container div[style*="gridTemplateColumns"] > div { font-size: 7pt !important; padding: 3px 0 !important; }
                    
                    /* ── Footer ── */
                    .strategy-print-container > div:last-child {
                        font-size: 6pt !important;
                        color: #aaa !important;
                        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif !important;
                        border-top: 0.3pt solid #ddd !important;
                        padding-top: 4mm !important;
                        margin-top: 6mm !important;
                    }
                    
                    /* ── References column ── */
                    .strategy-print-container div[style*="columns"] { column-gap: 20px !important; }
                    .strategy-print-container div[style*="columns"] > div { font-size: 6pt !important; margin-bottom: 1.5pt !important; }
                }
            `}</style>
        </div>
    );
}

// ── ATOMS ────────────────────────────────────────────────────────────────────

const subH: React.CSSProperties = {
    fontSize: 9, fontWeight: 700, color: '#0B1220',
    textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8,
};
