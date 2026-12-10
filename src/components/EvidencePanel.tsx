"use client";
import React, { useState, useEffect, Component } from 'react';
import { useLanguage } from '@/components/LanguageProvider';
import T from '@/components/T';

class DossierErrorBoundary extends Component<{ iso3: string; children: React.ReactNode }, { crashed: boolean; error: string }> {
    constructor(props: any) { super(props); this.state = { crashed: false, error: '' }; }
    static getDerivedStateFromError(err: Error) { return { crashed: true, error: err.message }; }
    componentDidUpdate(prev: { iso3: string }) { if (prev.iso3 !== this.props.iso3 && this.state.crashed) this.setState({ crashed: false, error: '' }); }
    render() {
        if (this.state.crashed) return <div style={{ padding: 32, textAlign: 'center', color: '#7C83A1' }}><p style={{ fontWeight: 700, color: '#DC2626', marginBottom: 8 }}>Display error</p><p style={{ fontSize: 12, marginBottom: 16 }}>{this.state.error}</p><button onClick={() => this.setState({ crashed: false })} style={{ padding: '6px 14px', background: '#0B2447', color: '#fff', border: 'none', borderRadius: 0, cursor: 'pointer', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Retry</button></div>;
        return this.props.children;
    }
}

import { X, FileDown, ArrowUpRight, Rocket } from 'lucide-react';
import { resolveCountryDossier } from '@/lib/dossierResolver';
import { resolveByISO3 } from '@/lib/countryRegistry';
import { getRealTemporalHistory } from '@/lib/temporalTrends';
import { LineChart, Line, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import StakeholderTab from '@/components/StakeholderTab';
import { getClassifiedProfile } from '@/lib/profileResolver';
import { calculateCFIDetail, getCFITier } from '@/lib/cfiCalculator';
import { fmtPopulation } from '@/lib/format';

// Human labels for the internal capability tier tokens (tier1_leading, ...).
const CAPABILITY_LABELS: Record<string, string> = {
    tier1_leading: 'Tier 1 · Leading',
    tier2_advanced: 'Tier 2 · Advanced',
    tier3_emerging: 'Tier 3 · Emerging',
    tier4_user: 'Tier 4 · Nascent',
    tier4_nascent: 'Tier 4 · Nascent',
    tier5_no_agency: 'Tier 5 · No agency',
    tier5_minimal: 'Tier 5 · Minimal',
};
import Link from 'next/link';
import SourceBadge from '@/components/SourceBadge';
import { getConnectivity, connectivitySource, accessProfile } from '@/lib/connectivity';
import { getSocioeconomic, giniBand, scienceBase } from '@/lib/socioeconomic';
import { getMediaConsumption, mediaConsumptionSource } from '@/lib/mediaConsumption';
import { getMediaOutlets, mediaOutletsSource } from '@/lib/mediaOutlets';
import { computeConfidence } from '@/lib/confidence';
import { computeRisk } from '@/lib/riskModel';
import { reachByChannel, fmtReach } from '@/lib/reachModel';
import { priorityScore, fmtUsd } from '@/lib/costModel';
import { KpiStat, Meter, InfoTip } from '@/components/ui/primitives';

// Plain-language explanation for each KPI square, keyed by its label.
const STAT_INFO: Record<string, string> = {
    'Feasibility': 'Communication Feasibility Index, 0 to 100. How easily a space message lands here, blending internet reach, youth share, press freedom and trust in science.',
    'Confidence': 'How much of this profile is measured from real sources rather than inferred, 0 to 100. Higher means more trustworthy numbers.',
    'Peak reach': 'The largest audience you could realistically reach on the single best channel. A modelled estimate, not measured.',
    'Cost per 1k': 'Estimated cost to reach one thousand people, modelled and indexed to local income.',
    'Risk': 'Communication risk, 0 to 100. The headwind a campaign faces, from censorship, distrust, reach gaps, the economy and thin evidence.',
    'MEDIAN AGE': 'The age that splits the population in half. A younger median means a larger youth audience.',
    'UNDER 25': 'Share of the population under 25 years old.',
    'LITERACY': 'Adult literacy rate. The share of adults who can read and write a simple statement (World Bank and UNESCO). This is basic literacy, not functional skill.',
    'INTERNET': 'Share of the population that uses the internet (World Bank).',
    'GENDER GAP': 'The gap between women and men on a key measure, in percentage points.',
    'MOBILE SUBS': 'Mobile phone subscriptions per 100 people. Above 100 means more than one subscription per person (World Bank).',
    'FIXED BB': 'Fixed broadband subscriptions per 100 people (World Bank).',
    'TERTIARY ED': 'Enrollment in higher education as a share of the age group that would normally attend (World Bank).',
    'GINI': 'Income inequality, 0 to 100. Higher means income is shared more unequally (World Bank).',
    'WOMEN IN LABOUR': 'Share of working age women who are in the labour force (World Bank).',
    'WOMEN IN PARLIAMENT': 'Share of national parliament seats held by women (World Bank).',
    'SECONDARY PARITY': 'Girls to boys ratio in secondary school. 1.0 means equal enrollment (World Bank).',
};
import { riskColor } from '@/lib/design/tokens';

// Refined editorial palette (softened for a premium feel)
const S = { ink: '#0B1220', label: '#64748B', faint: '#94A3B8', border: '#E8EDF6', line: '#EEF2FA', blue: '#0F172A', green: '#059669', orange: '#D97706', red: '#DC2626', bg: '#FFFFFF', mutbg: '#F8FAFC' };

// LED Status dot logic
function getLedColor(level: string) {
    const l = level.toLowerCase();
    if (l.includes('high') || l.includes('free') || l.includes('tier 1') || l.includes('leading') || l.includes('top')) return S.green;
    if (l.includes('moderate') || l.includes('medium') || l.includes('tier 2') || l.includes('advanced')) return S.orange;
    if (l.includes('low') || l.includes('difficult') || l.includes('tier 3') || l.includes('emerging') || l.includes('not')) return S.red;
    return S.label; // Unknown/Neutral
}

// ── SWISS EDITORIAL COMPONENTS ──

// Renders provenance (source + tier + as-of) for a grounded value via the SourceBadge popover.
// Distinguishes direct evidence (●) from proxy/inference/disputed (◐) and curated note / gap (○).
function ProvBadge({ entry }: { entry?: any }) {
    if (!entry || !entry.source) return null;
    const src = entry.source || {};
    const tier = src.tier || 4;
    const proxyish = !!(entry.weak_citation || entry.inference_note || entry.conflict);
    // 3 user-facing buckets matching the data-quality legend: direct (tier<=2, clean),
    // proxy/inference/disputed (tier3 or weak/inference/conflict), curated/gap (tier4 or honest_gap).
    const evidenceType = entry.method === 'honest_gap' ? 'curated_note'
        : (proxyish || tier === 3) ? 'proxy'
        : tier <= 2 ? 'direct_evidence'
        : 'curated_note';
    const notes: string[] = [];
    if (entry.conflict) notes.push(`Disputed: a source suggests "${entry.conflict.suggested_value}"; current value kept pending review.`);
    if (entry.inference_note) notes.push(`Inference basis: ${entry.inference_note}.`);
    if (entry.finding) notes.push(entry.finding);
    else if (entry.verbatim) notes.push(entry.verbatim);
    if (entry.stale_source) notes.push(`Source dated${(src.year || entry.year) ? ` (${src.year || entry.year})` : ''}; flagged for refresh.`);
    if (!notes.length && entry.fetched_at) notes.push(`As of ${entry.fetched_at}.`);
    return <SourceBadge compact evidenceType={evidenceType as any} source={{
        title: src.title || 'Source', publisher: src.publisher || src.title || '',
        year: src.year || entry.year || null, url: src.url || null, quality_score: tier,
        methodology_note: notes.join(' ') || undefined,
    }} />;
}

// Renders a labelled Freedom House press-freedom proxy (NOT comparable to RSF).
function FhProxyRow({ proxy }: { proxy?: any }) {
    if (!proxy) return null;
    const q = String(proxy.qualitative || 'unknown');
    const color = getLedColor(q);
    return (
        <div style={{ display: 'flex', borderBottom: `1px solid ${S.border}`, padding: '8px 0' }}>
            <div style={{ width: '35%', flexShrink: 0, fontSize: 9, fontWeight: 700, color: S.label, textTransform: 'uppercase', letterSpacing: '0.05em', paddingTop: 2 }}><T>Press (FH proxy)</T></div>
            <div style={{ width: '65%', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: S.ink, fontWeight: 500 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />
                <span><T>{proxy.fiw_status || 'n/a'}</T>{proxy.expression_score != null ? ` · expression ${proxy.expression_score}/16` : ''}</span>
                <span style={{ marginLeft: 'auto' }}>
                    <SourceBadge compact evidenceType={'proxy' as any} source={{
                        title: 'Freedom House, Freedom of Expression and Belief (category D)', publisher: 'Freedom House',
                        year: proxy.edition || null, url: null, quality_score: 2,
                        methodology_note: proxy.note || 'Freedom House proxy; not comparable to the RSF press freedom scale.',
                    }} />
                </span>
            </div>
        </div>
    );
}

const rowLabel = (alert?: boolean): React.CSSProperties => ({ width: '33%', flexShrink: 0, fontSize: 9.5, fontWeight: 700, color: alert ? S.red : S.label, textTransform: 'uppercase', letterSpacing: '0.05em', lineHeight: 1.45, paddingTop: 2, paddingRight: 12 });

function LedRow({ label, value, prov }: { label: string; value: string; prov?: any }) {
    if (!value) return null;
    const isGap = /^(unknown|n\/?a|none|unrated)$/i.test(value.trim());
    const color = isGap ? S.bg : getLedColor(value);
    return (
        <div style={{ display: 'flex', borderBottom: `1px solid ${S.line}`, padding: '11px 2px' }}>
            <div style={rowLabel()}><T>{label}</T></div>
            <div style={{ width: '67%', display: 'flex', alignItems: 'center', gap: 9, fontSize: 13, color: S.ink, fontWeight: 500 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, boxShadow: isGap ? `inset 0 0 0 1px ${S.faint}` : `0 0 0 3px ${color}1a`, flexShrink: 0 }} />
                {isGap
                    ? <span style={{ fontStyle: 'italic', color: S.faint, fontWeight: 400, fontSize: 12.5 }}><T>No reliable data</T></span>
                    : <span style={{ textTransform: 'capitalize' }}><T>{value.replace(/_/g, ' ')}</T></span>}
                {prov && <span style={{ marginLeft: 'auto', flexShrink: 0, paddingLeft: 8 }}><ProvBadge entry={prov} /></span>}
            </div>
        </div>
    );
}

function TextRow({ label, text, italic, alert, prov }: { label: string; text?: string; italic?: boolean; alert?: boolean; prov?: any }) {
    if (!text) return null;
    return (
        <div style={{ display: 'flex', borderBottom: `1px solid ${S.line}`, padding: '12px 2px' }}>
            <div style={rowLabel(alert)}><T>{label}</T></div>
            <div style={{ width: '67%', fontSize: 13, color: alert ? S.ink : '#1E293B', lineHeight: 1.58, fontStyle: italic ? 'italic' : 'normal', fontWeight: alert ? 500 : 400 }}>
                <T>{text}</T>
                {prov && <span style={{ display: 'block', marginTop: 5 }}><ProvBadge entry={prov} /></span>}
            </div>
        </div>
    );
}

function ArrayRow({ label, items, alert }: { label: string; items?: string[] | string; alert?: boolean }) {
    // Some dossier fields (e.g. key_missions) are a string in a few countries, not an array — coerce defensively.
    const list = Array.isArray(items) ? items : (items ? [items] : []);
    if (list.length === 0) return null;
    return (
        <div style={{ display: 'flex', borderBottom: `1px solid ${S.line}`, padding: '12px 2px' }}>
            <div style={rowLabel(alert)}><T>{label}</T></div>
            <div style={{ width: '67%', fontSize: 13, color: '#1E293B', lineHeight: 1.58 }}>
                <ul style={{ margin: 0, paddingLeft: 15 }}>
                    {list.map((item, i) => <li key={i} style={{ marginBottom: 3 }}><T>{item}</T></li>)}
                </ul>
            </div>
        </div>
    );
}

function SectionHeader({ title }: { title: string }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '26px 0 10px' }}>
            <span style={{ fontSize: 10, fontWeight: 800, color: S.ink, letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}><T>{title}</T></span>
            <div style={{ flex: 1, height: 1, background: S.line }} />
        </div>
    );
}

function Sources({ sources }: { sources?: any[] | any }) {
    if (!sources) return null;
    const list: any[] = Array.isArray(sources) ? sources : [sources];
    const unique = list.filter((s: any) => s?.url);
    if (unique.length === 0) return null;
    return (
        <div style={{ marginTop: 9, display: 'flex', flexWrap: 'wrap', gap: '4px 14px', justifyContent: 'flex-end', alignItems: 'center' }}>
            <span style={{ fontSize: 8.5, fontWeight: 700, color: S.faint, textTransform: 'uppercase', letterSpacing: '0.08em', marginRight: 'auto' }}>Sources</span>
            {unique.map((s: any, i: number) => (
                <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 10, fontWeight: 500, color: '#7488A6', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3, transition: 'color 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.color = S.ink} onMouseLeave={e => e.currentTarget.style.color = '#7488A6'}>
                    {s.publisher || s.title}{s.year ? ` ’${String(s.year).slice(-2)}` : ''} <ArrowUpRight size={9} strokeWidth={2.2} style={{ opacity: 0.6 }} />
                </a>
            ))}
        </div>
    );
}

// Groups a set of rows into a titled card. `lead` renders a highlight (e.g. the demographic
// stat strip) between the title and the card; `sources` renders the attribution line below it.
function Section({ title, sources, lead, children }: { title: string; sources?: any[] | any; lead?: React.ReactNode; children: React.ReactNode }) {
    return (
        <div style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '22px 0 9px' }}>
                <span style={{ fontSize: 10, fontWeight: 800, color: S.ink, letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}><T>{title}</T></span>
                <div style={{ flex: 1, height: 1, background: S.line }} />
            </div>
            {lead}
            <div className="dossier-card" style={{ border: `1px solid ${S.border}`, borderRadius: 12, padding: '2px 14px', background: '#FFFFFF', boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
                {children}
            </div>
            {sources && <Sources sources={sources} />}
        </div>
    );
}

    const TABS = ['OVERVIEW', 'SPACE', 'COMMUNICATIONS', 'STAKEHOLDERS', 'TRENDS', 'SOURCES'] as const;
    type TabId = typeof TABS[number];

    export default function EvidencePanel({ data, onClose, onAddToCampaign, onBuildStrategy, onPrint }: { data: any; onClose: () => void; onAddToCampaign: () => void; onBuildStrategy?: () => void; onPrint: () => void }) {
        const { t } = useLanguage();
        const [activeTab, setActiveTab] = useState<TabId>('OVERVIEW');
        const [actionOpen, setActionOpen] = useState(false);
        const [liveSignals, setLiveSignals] = useState<any[]>([]);
        const [signalsLoading, setSignalsLoading] = useState(false);

        const iso3 = data?.iso_code || '';

        useEffect(() => { 
            setActiveTab('OVERVIEW'); 
            
            // Fetch live news on country change
            if (iso3) {
                setSignalsLoading(true);
                fetch(`/api/news?iso3=${iso3}`)
                    .then(res => res.json())
                    .then(data => {
                        if (data.signals) setLiveSignals(data.signals);
                        setSignalsLoading(false);
                    })
                    .catch(() => {
                        setLiveSignals([]);
                        setSignalsLoading(false);
                    });
            }
        }, [iso3]);

        if (!data) return null;
        const iso2 = iso3 ? (resolveByISO3(iso3)?.iso2 || '') : '';
        const d = iso3 ? resolveCountryDossier(iso3) : null;
        const displayName = data._clickedName || data.name || iso3;
        if (!d) return null;
        const isSpecific = d._is_specific;
        const prov: Record<string, any> = (d as any).data_provenance || {};

        const ageNote = d.demographics?.age_profile_note || '';
        const eduNote = d.demographics?.education_note || '';
        const genderNote = d.demographics?.gender_context_note || '';
        const medianAge = ageNote.match(/median age (\d+\.?\d*)/i)?.[1] ?? (d.population?.median_age != null ? String(d.population.median_age) : undefined);
        const youthMatch = ageNote.match(/(?:under.?25[^0-9]*?(\d+)\s*%|(\d+)\s*%.*?under.?25)/i);
        const youthShare = (youthMatch ? (youthMatch[1] || youthMatch[2]) : null) ?? (d.population?.youth_share_pct != null ? String(d.population.youth_share_pct) : undefined);
        
        const literacy = (d.demographics?.literacy_pct != null ? String(d.demographics.literacy_pct) : undefined)
            ?? eduNote.match(/literacy(?:\s+rate)?\s*(?:of\s*|is\s*)?(\d+\.?\d*)%/i)?.[1];
        const internet = d.internet?.users_pct;
        const genderMatch = genderNote.match(/(\d+(?:\.\d+)?)\s*(?:pp|percentage points?|%)/i);
        const genderGap = genderMatch ? genderMatch[1] : undefined;
        
        const popRaw = typeof d.population === 'number' ? d.population : d.population?.total;
        const population = popRaw ? fmtPopulation(popRaw) : undefined;

        // ── Strategic KPIs (engines) ──
        const cfiDetail = calculateCFIDetail(iso3, d);
        const cfiVal = cfiDetail.score;
        const cfiT = getCFITier(cfiVal);
        const conf = computeConfidence(iso3, d);
        const risk = computeRisk(iso3, d);
        const reach = reachByChannel(d, iso3);
        const prio = priorityScore(d, cfiVal ?? 0, reach);
        const kpiTone = (v: number, hi = 60, mid = 40) => v >= hi ? S.green : v >= mid ? S.orange : S.red;
        const strategicKpis = [
            {
                label: 'Feasibility',
                value: cfiVal ?? '—',
                unit: cfiVal === null ? undefined : '/100',
                accent: cfiVal === null ? S.label : kpiTone(cfiVal, 50, 30),
                sub: cfiVal === null ? 'no reliable data' : cfiDetail.renormalised ? `${cfiT.name} · partial inputs` : cfiT.name,
            },
            { label: 'Confidence', value: conf.score, unit: '/100', accent: kpiTone(conf.score, 80, 55), sub: `${conf.coverage}% sourced` },
            { label: 'Peak reach', value: fmtReach(reach.peak?.reach), accent: S.ink, sub: reach.peak ? `${reach.peak.label} · modelled` : 'no data' },
            { label: 'Cost per 1k', value: fmtUsd(prio.costPer1k), accent: S.ink, sub: 'modelled, indexed to GDP' },
            { label: 'Risk', value: risk.overall, unit: '/100', accent: riskColor(risk.overall), sub: risk.dimensions[0]?.label || '' },
        ];

        const stats = [
            { v: medianAge || '--', u: 'YR', l: 'MEDIAN AGE', p: prov['population.total'] },
            { v: youthShare || '--', u: '%', l: 'UNDER 25', p: prov['population.total'] },
            { v: literacy || '--', u: '%', l: 'LITERACY', p: prov['demographics.literacy_pct'] },
            { v: internet !== undefined ? String(internet) : '--', u: '%', l: 'INTERNET', p: prov['internet.users_pct'] },
            { v: genderGap || '--', u: 'PP', l: 'GENDER GAP', p: undefined as any },
        ];

        // Measured indicators (World Bank, CC BY 4.0) — distinct from the modelled engines.
        const connectivity = getConnectivity(iso3);
        const access = accessProfile(connectivity);
        const socio = getSocioeconomic(iso3);
        const gini = giniBand(socio?.gini_index ?? null);
        const science = scienceBase(socio?.rd_pct_gdp ?? null);
        const mediaUse = getMediaConsumption(iso3);
        const outletsData = getMediaOutlets(iso3);
        const hasMeasured = !!(connectivity || socio);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', fontFamily: 'var(--font-display)', background: S.bg }}>
            {/* ── HEADER ── */}
            <div style={{ flexShrink: 0, padding: '16px 24px 0', position: 'relative' }}>
                <div style={{ position: 'absolute', top: 12, right: 14, display: 'flex', gap: 6 }}>
                    <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: S.label, padding: 4, borderRadius: 4, display: 'flex', alignItems: 'center' }}>
                        <X size={16} strokeWidth={1.5} />
                    </button>
                </div>

                {/* Header row — name on the left, the hero KPI strip on the right (wraps
                    below the name on narrow panels so it never crowds). */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 12, paddingRight: 24 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '0 1 auto', minWidth: 0 }}>
                        {iso2 && <img src={`https://flagcdn.com/w80/${iso2.toLowerCase()}.png`} alt="" style={{ width: 32, height: 22, objectFit: 'cover', borderRadius: 3, border: `1px solid ${S.border}`, flexShrink: 0 }} />}
                        <div style={{ minWidth: 0 }}>
                            <h2 style={{ fontSize: 20, fontWeight: 700, color: S.ink, margin: '0 0 3px', lineHeight: 1.05, letterSpacing: '-0.03em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {displayName}
                            </h2>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                                {population && <span style={{ fontSize: 11, fontWeight: 800, color: '#334155', letterSpacing: '0.05em', textTransform: 'uppercase' }}>POP {population}</span>}
                                {population && <span style={{ color: '#CBD5E1', fontSize: 10 }}>•</span>}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
                                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: isSpecific ? S.green : S.orange, flexShrink: 0 }} />
                                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: S.label, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {isSpecific ? t('evidence.specific') : t('evidence.regional')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Strategic KPI strip — compact, to the right of the name; shrinks to stay
                        beside the name and only wraps below on a very narrow (phone) panel. */}
                    <div style={{ flex: '4 1 300px', minWidth: 230, display: 'grid', gridTemplateColumns: `repeat(${strategicKpis.length}, minmax(0, 1fr))`, border: `1px solid ${S.border}`, borderRadius: 10, overflow: 'hidden' }}>
                        {strategicKpis.map((k, i) => (
                            <div key={i} style={{ borderRight: i < strategicKpis.length - 1 ? `1px solid ${S.border}` : 'none', minWidth: 0, overflow: 'hidden' }}>
                                <KpiStat label={k.label} value={k.value} unit={k.unit} accent={k.accent} sub={k.sub} info={STAT_INFO[k.label]} compact />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Tabs */}
                <div className="dossier-tabs" style={{ display: 'flex', gap: 2, marginTop: 12, borderBottom: `1px solid ${S.line}`, overflowX: 'auto', whiteSpace: 'nowrap' }}>
                    {TABS.map(tab => {
                        const active = activeTab === tab;
                        return (
                            <button key={tab} onClick={() => setActiveTab(tab)} style={{
                                flexShrink: 0, position: 'relative',
                                padding: '6px 10px 11px', fontSize: 10, fontWeight: 700, letterSpacing: '0.07em',
                                color: active ? S.ink : S.faint, background: 'transparent', border: 'none', cursor: 'pointer',
                                transition: 'color 160ms ease',
                            }}
                                onMouseEnter={e => { if (!active) e.currentTarget.style.color = S.label; }}
                                onMouseLeave={e => { if (!active) e.currentTarget.style.color = S.faint; }}>
                                <T>{tab}</T>
                                <span style={{ position: 'absolute', left: 8, right: 8, bottom: -1, height: 2, borderRadius: 2, background: active ? S.ink : 'transparent', transition: 'background 160ms ease' }} />
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── CONTENT ── */}
            <DossierErrorBoundary iso3={iso3}>
            <div key={`${iso3}-${activeTab}`} style={{ flex: 1, overflowY: 'auto', padding: '4px 24px 36px' }}>

                {activeTab === 'OVERVIEW' && (<>
                    <Section title="Demographics"
                        sources={[d.population?.source, d.demographics?.source, d.internet?.source]}
                        lead={stats.length > 0 && (
                            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${stats.length}, 1fr)`, border: `1px solid ${S.border}`, borderRadius: 10, overflow: 'hidden', margin: '0 0 10px' }}>
                                {stats.map((s: any, i: number) => (
                                    <div key={i} style={{ padding: '10px 4px', textAlign: 'center', borderRight: i < stats.length - 1 ? `1px solid ${S.border}` : 'none', minWidth: 0 }}>
                                        <div style={{ fontSize: 7.5, fontWeight: 700, color: S.label, letterSpacing: '0.06em', marginBottom: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>{s.l}{STAT_INFO[s.l] && <InfoTip text={STAT_INFO[s.l]} size={9} />}</div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <span style={{ fontSize: 14, fontWeight: 600, color: S.ink, letterSpacing: '-0.02em', lineHeight: 1 }}>{s.v}<span style={{ fontSize: 9, color: S.label, marginLeft: 1 }}>{s.u}</span></span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}>
                        {d.population.total && <TextRow label="Total Population" text={new Intl.NumberFormat('en', { notation: 'compact' }).format(d.population.total)} prov={prov['population.total']} />}
                        <TextRow label="Age Profile" text={d.demographics?.age_profile_note} />
                        <TextRow label="Education" text={d.demographics?.education_note} />
                        <TextRow label="Urban/Rural" text={d.demographics?.urban_rural_split} />
                        <TextRow label="Connectivity" text={d.demographics?.connectivity_profile} />
                        <TextRow label="Gender Gap" text={d.demographics?.gender_context_note} />
                    </Section>

                    {hasMeasured && (() => {
                        const cells = [
                            connectivity?.mobile_subs_per_100 != null && { v: connectivity.mobile_subs_per_100, u: '/100', l: 'MOBILE SUBS' },
                            connectivity?.fixed_bb_per_100 != null && { v: connectivity.fixed_bb_per_100, u: '/100', l: 'FIXED BB' },
                            connectivity?.internet_users_pct != null && { v: connectivity.internet_users_pct, u: '%', l: 'INTERNET' },
                            socio?.tertiary_enrolment_pct != null && { v: socio.tertiary_enrolment_pct, u: '%', l: 'TERTIARY ED' },
                            socio?.gini_index != null && { v: socio.gini_index, u: '', l: 'GINI' },
                        ].filter(Boolean) as { v: number; u: string; l: string }[];
                        if (cells.length === 0) return null;
                        return (
                        <div style={{ marginBottom: 18 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '22px 0 9px' }}>
                                <span style={{ fontSize: 10, fontWeight: 800, color: S.ink, letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Access &amp; Audience</span>
                                <span style={{ fontSize: 8, fontWeight: 700, color: S.green, background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '1px 6px', borderRadius: 4, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Measured</span>
                                <div style={{ flex: 1, height: 1, background: S.line }} />
                            </div>
                            <div className="dossier-card" style={{ border: `1px solid ${S.border}`, borderRadius: 12, padding: '12px 14px', background: '#FFFFFF', boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
                                {(access || gini) && (
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 11, flexWrap: 'wrap' }}>
                                        {access && <span style={{ fontSize: 13, fontWeight: 700, color: S.ink, whiteSpace: 'nowrap' }}>{access.label}</span>}
                                        {access && <span style={{ fontSize: 11.5, color: S.label, lineHeight: 1.4 }}>{access.note}</span>}
                                        {gini && <span style={{ fontSize: 9, fontWeight: 700, color: S.label, background: S.mutbg, border: `1px solid ${S.border}`, padding: '1px 7px', borderRadius: 4, textTransform: 'uppercase', letterSpacing: '0.03em' }}>{gini}</span>}
                                    </div>
                                )}
                                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cells.length}, 1fr)`, border: `1px solid ${S.border}`, borderRadius: 10, overflow: 'hidden' }}>
                                    {cells.map((c, i) => (
                                        <div key={i} style={{ padding: '10px 4px', textAlign: 'center', borderRight: i < cells.length - 1 ? `1px solid ${S.border}` : 'none', minWidth: 0 }}>
                                            <div style={{ fontSize: 7.5, fontWeight: 700, color: S.label, letterSpacing: '0.05em', marginBottom: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>{c.l}{STAT_INFO[c.l] && <InfoTip text={STAT_INFO[c.l]} size={9} />}</div>
                                            <div style={{ fontSize: 14, fontWeight: 600, color: S.ink, letterSpacing: '-0.02em', lineHeight: 1 }}>{c.v}<span style={{ fontSize: 9, color: S.label, marginLeft: 1 }}>{c.u}</span></div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <Sources sources={[connectivity ? connectivitySource(connectivity) : { publisher: 'World Bank Open Data', year: socio?.year ?? null, url: 'https://data.worldbank.org' }]} />
                        </div>
                        );
                    })()}

                    {socio && (socio.female_labor_force_pct != null || socio.women_in_parliament_pct != null || socio.secondary_gpi != null) && (() => {
                        const gCells = [
                            socio.female_labor_force_pct != null && { v: String(socio.female_labor_force_pct), u: '%', l: 'WOMEN IN LABOUR' },
                            socio.women_in_parliament_pct != null && { v: String(socio.women_in_parliament_pct), u: '%', l: 'WOMEN IN PARLIAMENT' },
                            socio.secondary_gpi != null && { v: String(socio.secondary_gpi), u: '', l: 'SECONDARY PARITY' },
                        ].filter(Boolean) as { v: string; u: string; l: string }[];
                        if (!gCells.length) return null;
                        return (
                            <div style={{ marginBottom: 18 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '22px 0 9px' }}>
                                    <span style={{ fontSize: 10, fontWeight: 800, color: S.ink, letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Gender Context</span>
                                    <span style={{ fontSize: 8, fontWeight: 700, color: S.green, background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '1px 6px', borderRadius: 4, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Measured</span>
                                    <div style={{ flex: 1, height: 1, background: S.line }} />
                                </div>
                                <div className="dossier-card" style={{ border: `1px solid ${S.border}`, borderRadius: 12, padding: '12px 14px', background: '#FFFFFF', boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${gCells.length}, 1fr)`, border: `1px solid ${S.border}`, borderRadius: 10, overflow: 'hidden' }}>
                                        {gCells.map((c, i) => (
                                            <div key={i} style={{ padding: '10px 4px', textAlign: 'center', borderRight: i < gCells.length - 1 ? `1px solid ${S.border}` : 'none', minWidth: 0 }}>
                                                <div style={{ fontSize: 7.5, fontWeight: 700, color: S.label, letterSpacing: '0.05em', marginBottom: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>{c.l}{STAT_INFO[c.l] && <InfoTip text={STAT_INFO[c.l]} size={9} />}</div>
                                                <div style={{ fontSize: 14, fontWeight: 600, color: S.ink, letterSpacing: '-0.02em', lineHeight: 1 }}>{c.v}<span style={{ fontSize: 9, color: S.label, marginLeft: 1 }}>{c.u}</span></div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <Sources sources={[{ publisher: 'World Bank Open Data', year: socio.year ?? null, url: 'https://data.worldbank.org' }]} />
                            </div>
                        );
                    })()}

                    <Section title="Societal Structure" sources={[d.languages?.source, ...(d.communities?.sources || [])]}>
                        {(d.languages.official.length > 0 || d.languages.major_spoken.length > 0) && <TextRow label="Languages" text={[...new Set([...d.languages.official, ...d.languages.major_spoken])].join(', ')} />}
                        <TextRow label="Diversity" text={d.languages.diversity_note} />
                        <TextRow label="Minorities" text={d.communities.minorities_note} />
                        <TextRow label="Indigenous" text={d.communities.indigenous_note} />
                        <TextRow label="Summary" text={d.communities.summary} italic />
                    </Section>

                    <Section title="Information Environment" sources={d.communication_environment?.sources}>
                        <LedRow label="Press Freedom" value={d.communication_environment?.press_freedom_tier || 'Unknown'} prov={prov['communication_environment.press_freedom']} />
                        <FhProxyRow proxy={d.communication_environment?.press_freedom_proxy} />
                        <LedRow label="Internet Freedom" value={d.communication_environment?.internet_freedom || 'Unknown'} />
                        <TextRow label="Digital Restrictions" text={d.communication_environment?.digital_restrictions_note} />
                        <TextRow label="Broadcast Environment" text={d.communication_environment?.broadcast_environment_note} />
                    </Section>
                </>)}

                {activeTab === 'SPACE' && (<>
                    <Section title="Institutional Trust" sources={d.trust?.survey_source}>
                        <LedRow label="State Trust" value={d.trust?.institutional_trust || 'Unknown'} prov={prov['trust.institutional_trust']} />
                        <LedRow label="Science Trust" value={d.trust?.science_trust || 'Unknown'} prov={prov['trust.science_trust']} />
                        <LedRow label="Media Trust" value={d.trust?.media_trust || 'Unknown'} prov={prov['trust.media_trust']} />
                        <ArrayRow label="Key Findings" items={d.trust?.key_findings} />
                        <TextRow label="Implications" text={d.trust?.implications_note} />
                    </Section>

                    <Section title="Space Posture" sources={d.space_support?.sources}>
                        <LedRow label="Public Support" value={d.space_support?.support_level_estimate || 'Unknown'} prov={prov['space_support.support_level_estimate']} />
                        <TextRow label="Sentiment" text={d.space_support?.survey_headline} italic prov={prov['space_support.survey_headline']} />
                        <TextRow label="Cultural Signal" text={d.space_support?.proxy_note} prov={prov['space_support.proxy_note']} />
                    </Section>

                    <Section title="Technical Capability" sources={d.space_capability?.source}>
                        <LedRow label="Capability" value={CAPABILITY_LABELS[d.space_capability?.capability_tier ?? ''] || d.space_capability?.capability_tier || 'Unknown'} prov={prov['space_capability.capability_tier'] || prov['space_capability.tier_numeric']} />
                        {d.space_capability?.agency_name && <TextRow label="Agency" text={`${d.space_capability.agency_name} (${d.space_capability.agency_established})`} prov={prov['space_capability.agency_name']} />}
                        <ArrayRow label="Missions" items={d.space_capability?.key_missions} />
                    </Section>

                    {socio && (socio.rd_pct_gdp != null || socio.researchers_per_million != null) && (() => {
                        const sciCells = [
                            socio.rd_pct_gdp != null && { v: String(socio.rd_pct_gdp), u: '%', l: 'R&D / GDP' },
                            socio.researchers_per_million != null && { v: socio.researchers_per_million.toLocaleString(), u: '/M', l: 'RESEARCHERS' },
                        ].filter(Boolean) as { v: string; u: string; l: string }[];
                        return (
                            <div style={{ marginBottom: 18 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '22px 0 9px' }}>
                                    <span style={{ fontSize: 10, fontWeight: 800, color: S.ink, letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Science Base</span>
                                    <span style={{ fontSize: 8, fontWeight: 700, color: S.green, background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '1px 6px', borderRadius: 4, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Measured</span>
                                    <div style={{ flex: 1, height: 1, background: S.line }} />
                                </div>
                                <div className="dossier-card" style={{ border: `1px solid ${S.border}`, borderRadius: 12, padding: '12px 14px', background: '#FFFFFF', boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
                                    {science && (
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 11, flexWrap: 'wrap' }}>
                                            <span style={{ fontSize: 13, fontWeight: 700, color: S.ink, whiteSpace: 'nowrap' }}>{science}</span>
                                            <span style={{ fontSize: 11.5, color: S.label, lineHeight: 1.4 }}>Measured proxy for a country&rsquo;s receptivity to space &amp; science messaging.</span>
                                        </div>
                                    )}
                                    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${sciCells.length}, 1fr)`, border: `1px solid ${S.border}`, borderRadius: 10, overflow: 'hidden' }}>
                                        {sciCells.map((c, i) => (
                                            <div key={i} style={{ padding: '10px 4px', textAlign: 'center', borderRight: i < sciCells.length - 1 ? `1px solid ${S.border}` : 'none', minWidth: 0 }}>
                                                <div style={{ fontSize: 7.5, fontWeight: 700, color: S.label, letterSpacing: '0.05em', marginBottom: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>{c.l}{STAT_INFO[c.l] && <InfoTip text={STAT_INFO[c.l]} size={9} />}</div>
                                                <div style={{ fontSize: 14, fontWeight: 600, color: S.ink, letterSpacing: '-0.02em', lineHeight: 1 }}>{c.v}<span style={{ fontSize: 9, color: S.label, marginLeft: 1 }}>{c.u}</span></div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <Sources sources={[{ publisher: 'World Bank Open Data', year: socio.year ?? null, url: 'https://data.worldbank.org' }]} />
                            </div>
                        );
                    })()}

                    <Section title="Space Culture" sources={d.space_culture?.sources}>
                        <TextRow label="Summary" text={d.space_culture?.summary} italic prov={prov['space_culture.summary']} />
                        {d.country_enrichments?.map((e: any, i: number) => (
                            <TextRow key={i} label={e.title} text={e.description} prov={prov[`country_enrichments[${i}].description`] || prov[`country_enrichments[${i}].title`]} />
                        ))}
                    </Section>
                </>)}

                {activeTab === 'COMMUNICATIONS' && (() => {
                    const internet = d.internet?.users_pct || 0;
                    const median = Number(medianAge || 0);
                    const profile = getClassifiedProfile(iso3);
                    const cfiCommDetail = calculateCFIDetail(iso3, d);
                    const cfiScore = cfiCommDetail.score;
                    const cfiTier = getCFITier(cfiScore);

                    return (
                        <>
                            {/* ── CFI HIGHLIGHT ── */}
                            <div style={{ background: S.mutbg, border: `1px solid ${S.border}`, borderRadius: 6, padding: 16, marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <div style={{ fontSize: 10, fontWeight: 700, color: S.label, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Communication Feasibility Index</div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        {cfiScore === null ? (
                                            <div style={{ fontSize: 15, fontWeight: 500, color: S.label, lineHeight: 1.2 }}>No reliable data</div>
                                        ) : (
                                            <div style={{ fontSize: 24, fontWeight: 300, color: S.ink, lineHeight: 1 }}>{cfiScore}<span style={{ fontSize: 14, color: S.label }}>/100</span></div>
                                        )}
                                        {cfiScore !== null && (
                                        <div style={{ padding: '2px 6px', background: S.bg, border: `1px solid ${S.border}`, borderRadius: 4, fontSize: 10, fontWeight: 600, color: S.ink }}>{cfiTier.label} · {cfiTier.name}</div>
                                        )}
                                    </div>
                                    {cfiScore !== null && cfiCommDetail.renormalised && (
                                        <div style={{ fontSize: 10, color: S.label, marginTop: 6, maxWidth: 300, lineHeight: 1.4 }}>
                                            Scored on available inputs, rescaled to 100. Not covered here: {cfiCommDetail.missing.map(m => m === 'press' ? 'press freedom' : m === 'trust' ? 'science trust' : m === 'youth' ? 'youth share' : 'internet reach').join(', ')}.
                                        </div>
                                    )}
                                </div>
                                <Link href="/analytics" style={{ fontSize: 10, fontWeight: 700, color: S.blue, textTransform: 'uppercase', letterSpacing: '0.05em', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    View Table <ArrowUpRight size={12} />
                                </Link>
                            </div>

                            {/* ── PLATFORMS FOR NEWS (measured · Reuters DNR) ── */}
                            {mediaUse && (
                                <div style={{ marginBottom: 18 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '22px 0 9px' }}>
                                        <span style={{ fontSize: 10, fontWeight: 800, color: S.ink, letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Platforms for News</span>
                                        <span style={{ fontSize: 8, fontWeight: 700, color: S.green, background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '1px 6px', borderRadius: 4, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Measured</span>
                                        <div style={{ flex: 1, height: 1, background: S.line }} />
                                    </div>
                                    <div className="dossier-card" style={{ border: `1px solid ${S.border}`, borderRadius: 12, padding: '13px 15px', background: '#FFFFFF', boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
                                        <div style={{ fontSize: 11, color: S.label, lineHeight: 1.5, marginBottom: 11 }}>Share of people who use each platform <strong style={{ color: S.ink }}>for news</strong>. This is your real digital channel order.</div>
                                        {mediaUse.forNews.slice(0, 6).map((p) => {
                                            const max = mediaUse.forNews[0].pct || 1;
                                            return (
                                                <div key={p.key} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 7 }}>
                                                    <span style={{ width: 78, fontSize: 11.5, fontWeight: 600, color: S.ink, flexShrink: 0 }}>{p.name}</span>
                                                    <div style={{ flex: 1, height: 8, background: S.line, borderRadius: 999, overflow: 'hidden' }}>
                                                        <div style={{ width: `${(p.pct / max) * 100}%`, height: '100%', background: '#2563EB', borderRadius: 999 }} />
                                                    </div>
                                                    <span style={{ width: 30, textAlign: 'right', fontSize: 11.5, fontWeight: 700, color: S.ink, fontVariantNumeric: 'tabular-nums' }}>{p.pct}%</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <Sources sources={[mediaConsumptionSource(mediaUse)]} />
                                </div>
                            )}

                            {/* ── TRUSTED OUTLETS (measured · Reuters DNR) ── */}
                            {outletsData && outletsData.trusted.length > 0 && (
                                <div style={{ marginBottom: 18 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '22px 0 9px' }}>
                                        <span style={{ fontSize: 10, fontWeight: 800, color: S.ink, letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Trusted Outlets</span>
                                        <span style={{ fontSize: 8, fontWeight: 700, color: S.green, background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '1px 6px', borderRadius: 4, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Measured</span>
                                        <div style={{ flex: 1, height: 1, background: S.line }} />
                                    </div>
                                    <div className="dossier-card" style={{ border: `1px solid ${S.border}`, borderRadius: 12, padding: '13px 15px', background: '#FFFFFF', boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
                                        <div style={{ fontSize: 11, color: S.label, lineHeight: 1.5, marginBottom: 11 }}>News outlets with the highest <strong style={{ color: S.ink }}>net trust</strong> (trust minus distrust). These are real candidate messengers.</div>
                                        {outletsData.trusted.slice(0, 5).map((o, i) => (
                                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', borderBottom: i < 4 ? `1px solid ${S.line}` : 'none' }}>
                                                <span style={{ width: 18, fontSize: 11, fontWeight: 700, color: S.faint, flexShrink: 0 }}>{i + 1}</span>
                                                <span style={{ flex: 1, fontSize: 12.5, fontWeight: 600, color: S.ink, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.name}</span>
                                                {o.net != null && <span style={{ fontSize: 11, fontWeight: 700, color: o.net >= 30 ? S.green : o.net >= 0 ? S.ink : S.red, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{o.net > 0 ? '+' : ''}{o.net}</span>}
                                            </div>
                                        ))}
                                    </div>
                                    <Sources sources={[mediaOutletsSource(outletsData)]} />
                                </div>
                            )}

                            {/* ── COMMUNICATION ENVIRONMENT OVERVIEW ── */}
                            {/* Press freedom and trust already live in the Overview and Space tabs, so they are not repeated here. */}

                            <SectionHeader title="Media and channel matrix" />
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1px', background: S.border, border: `1px solid ${S.border}`, margin: '8px 0' }}>
                                {['short_video','broadcast_tv','social_media','radio','print_offline','school_university','policy_briefing','community_led'].map(k => {
                                    if (!d.channel_suitability) return null;
                                    const val = (d.channel_suitability as any)[k]; if (!val) return null;
                                    const isTop = d.channel_suitability.top_channels?.includes(k as any);
                                    const rc = reach.channels.find((c: any) => c.key === k);
                                    return (
                                        <div key={k} style={{ background: isTop ? S.mutbg : S.bg, padding: '9px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: 9, textTransform: 'uppercase', color: S.label, fontWeight: 700 }}><T>{k.replace(/_/g, ' ')}</T></span>
                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontSize: 11, fontWeight: isTop ? 700 : 500, color: isTop ? S.green : S.ink, textTransform: 'capitalize' }}>{val}</div>
                                                {rc && rc.reach != null && <div style={{ fontSize: 8.5, color: S.label }}>~{fmtReach(rc.reach)} reach</div>}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Communication Opportunities */}
                            {profile && profile.strategy.opportunity_notes.length > 0 && (
                                <>
                                    <SectionHeader title="Communication Opportunities" />
                                    {profile.strategy.opportunity_notes.map((o: string, i: number) => (
                                        <div key={i} style={{ fontSize: 12, color: S.ink, lineHeight: 1.5, marginBottom: 6, paddingLeft: 10, borderLeft: `2px solid ${S.green}` }}>
                                            {o}
                                        </div>
                                    ))}
                                </>
                            )}

                            <SectionHeader title="Risks and barriers" />
                            <div style={{ margin: '8px 0' }}>
                                {risk.dimensions.map((dim: any) => (
                                    <div key={dim.key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0' }}>
                                        <span style={{ width: '42%', flexShrink: 0, fontSize: 11, color: S.ink }}><T>{dim.label}</T></span>
                                        <Meter value={dim.score} tone={riskColor(dim.score)} />
                                        <span style={{ width: 30, textAlign: 'right', fontSize: 11, fontWeight: 700, color: riskColor(dim.score) }}>{dim.score}</span>
                                    </div>
                                ))}
                                {risk.key_risks.length > 0 && (
                                    <ul style={{ paddingLeft: 18, fontSize: 12, color: S.ink, margin: '10px 0 0', lineHeight: 1.5 }}>
                                        {risk.key_risks.slice(0, 5).map((r: string, i: number) => <li key={i}><T>{r}</T></li>)}
                                    </ul>
                                )}
                                {risk.data_gaps.length > 0 && (
                                    <div style={{ marginTop: 8, fontSize: 10.5, color: S.label, lineHeight: 1.4 }}>
                                        <span style={{ textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: 9, fontWeight: 700 }}>Known data gaps: </span>
                                        <T>{risk.data_gaps.slice(0, 4).join('; ')}</T>
                                    </div>
                                )}
                                <div style={{ fontSize: 9, color: S.label, marginTop: 8, fontStyle: 'italic' }}>Scored from press freedom, audience trust, digital reach, economy and evidence strength. A higher score means more friction.</div>
                            </div>

                            <SectionHeader title="Recent news" />
                            {signalsLoading ? (
                                <div style={{ fontSize: 12, color: S.label, padding: 12, textAlign: 'center', background: '#F8FAFC', borderRadius: 6, marginTop: 8 }}>
                                    <div style={{ width: 14, height: 14, border: `2px solid ${S.blue}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 8px' }} />
                                    Extracting live data...
                                </div>
                            ) : liveSignals.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                                    {liveSignals.map((sig, i) => (
                                        <a key={i} href={sig.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', display: 'block' }} className="news-card">
                                            <div style={{ borderLeft: `2px solid ${sig.impact === 'High' ? S.red : sig.impact === 'Medium' ? S.orange : S.green}`, paddingLeft: 12, marginBottom: 8, paddingBottom: 8, transition: 'background 0.2s', borderRadius: '0 6px 6px 0' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                                                    <span style={{ fontSize: 9, fontWeight: 700, color: S.label, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{sig.source}</span>
                                                    <span style={{ fontSize: 9, color: S.label, display: 'flex', alignItems: 'center', gap: 4 }}>
                                                        <div style={{ width: 4, height: 4, borderRadius: '50%', background: S.green, animation: 'pulse 2s infinite' }} /> {sig.timeAgo}
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: 13, fontWeight: 600, color: S.ink, lineHeight: 1.4 }}>{sig.headline}</div>
                                                <div style={{ fontSize: 10, color: S.blue, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4, visibility: 'hidden' }} className="news-link-hint">
                                                    Read Source <ArrowUpRight size={10} />
                                                </div>
                                            </div>
                                        </a>
                                    ))}
                                </div>
                            ) : (
                                <div style={{ fontSize: 12, color: S.label, padding: '16px 12px', textAlign: 'center', background: S.mutbg, border: `1px solid ${S.line}`, borderRadius: 10, marginTop: 8, lineHeight: 1.5 }}>
                                    No recent news surfaced for this country.<br />
                                    <span style={{ color: S.faint }}>Live streams refresh on each visit.</span>
                                </div>
                            )}

                        </>
                    );
                })()}

                {activeTab === 'STAKEHOLDERS' && (
                    <StakeholderTab iso3={iso3} countryName={displayName} />
                )}

                {activeTab === 'TRENDS' && (() => {
                    const trendData = getRealTemporalHistory(iso3);

                    return (
                        <>
                            <SectionHeader title="How the country has changed (2013 to 2023)" />
                            <div style={{ width: '100%', height: 180, marginTop: 16, paddingRight: 20 }}>
                                {trendData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={trendData} margin={{ top: 5, right: 0, left: -20, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                            <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: S.label }} dy={10} />
                                            <YAxis yAxisId="left" domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: S.label }} />
                                            <YAxis yAxisId="right" orientation="right" domain={['dataMin - 2', 'dataMax + 2']} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: S.label }} />
                                            <RechartsTooltip 
                                                contentStyle={{ background: 'rgba(255,255,255,0.95)', border: `1px solid ${S.border}`, borderRadius: 8, fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', fontFamily: 'var(--font-display)' }}
                                                itemStyle={{ fontSize: 12, fontWeight: 600 }}
                                                labelStyle={{ color: S.label, fontWeight: 700, marginBottom: 4 }}
                                            />
                                            <Line yAxisId="left" type="monotone" name="Internet Users %" dataKey="internet" stroke="#4F46E5" strokeWidth={2.5} dot={{ r: 3, fill: '#4F46E5', strokeWidth: 0 }} activeDot={{ r: 5 }} />
                                            <Line yAxisId="left" type="monotone" name="Urbanization %" dataKey="urban" stroke="#10B981" strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} />
                                            <Line yAxisId="right" type="monotone" name="Life Expectancy" dataKey="life" stroke="#F59E0B" strokeWidth={1.5} dot={false} activeDot={{ r: 3 }} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div style={{ fontSize: 12, color: S.label, padding: 32, textAlign: 'center', background: '#F8FAFC', borderRadius: 6, marginTop: 8 }}>
                                        Temporal World Bank data not available for this territory.
                                    </div>
                                )}
                            </div>
                            
                            <div style={{ display: 'flex', gap: 16, marginTop: 12, justifyContent: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 8, height: 8, borderRadius: 2, background: '#4F46E5' }}/> <span style={{ fontSize: 10, color: S.label, fontWeight: 600 }}>Internet %</span></div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 8, height: 8, borderRadius: 2, background: '#10B981' }}/> <span style={{ fontSize: 10, color: S.label, fontWeight: 600 }}>Urbanization %</span></div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 8, height: 8, borderRadius: 2, background: '#F59E0B' }}/> <span style={{ fontSize: 10, color: S.label, fontWeight: 600 }}>Life Expectancy</span></div>
                            </div>
                            
                            <div style={{ fontSize: 10, color: '#64748B', lineHeight: 1.4, textAlign: 'center', marginTop: 12, padding: '0 16px' }}>
                                World Bank data over time showing internet use, urban growth and life expectancy for {displayName}.
                            </div>
                        </>
                    );
                })()}

                {activeTab === 'SOURCES' && (() => {
                    const allSources = [
                        d.population?.source, d.demographics?.source, d.internet?.source,
                        d.languages?.source, ...(d.communities?.sources || []),
                        ...(d.communication_environment?.sources || []),
                        d.trust?.survey_source, ...(d.space_support?.sources || []),
                        d.space_capability?.source, ...(d.space_culture?.sources || [])
                    ].flat().filter(Boolean);
                    
                    const uniqueSources = Array.from(new Map(allSources.map((s: any) => [s.url || s.title, s])).values());

                    return (
                        <>
                            <SectionHeader title="Sources" />
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
                                {uniqueSources.length === 0 && <span style={{ fontSize: 13, color: S.label }}>No specific sources referenced.</span>}
                                {uniqueSources.map((s: any, i: number) => (
                                    <div key={i} style={{ borderBottom: `1px solid ${S.border}`, paddingBottom: 12 }}>
                                        <div style={{ fontSize: 13, fontWeight: 500, color: S.ink }}>{s.title || s.publisher}</div>
                                        <div style={{ fontSize: 11, color: S.label, marginTop: 2 }}>{s.publisher ? `${s.publisher} ` : ''}{s.year ? `(${s.year})` : ''}</div>
                                        {s.url && (
                                            <a href={s.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: S.ink, textDecoration: 'underline', marginTop: 4, display: 'inline-block' }}>
                                                View source <ArrowUpRight size={10} style={{ display: 'inline', marginBottom: -2 }} />
                                            </a>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </>
                    );
                })()}
            </div>
            
            {/* ── STICKY FOOTER ACTIONS ── */}
            <div style={{ padding: '9px 16px 10px', borderTop: `1px solid ${S.border}`, background: S.bg, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                    onClick={onAddToCampaign}
                    style={{ flex: 1, background: S.bg, color: S.ink, border: `1px solid ${S.border}`, padding: '8px 10px', fontSize: 10, fontWeight: 700, borderRadius: 7, cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5, textTransform: 'uppercase', letterSpacing: '0.04em', transition: 'all 0.15s' }}
                    onMouseOver={e => { e.currentTarget.style.borderColor = '#94A3B8'; e.currentTarget.style.background = S.mutbg; }}
                    onMouseOut={e => { e.currentTarget.style.borderColor = S.border; e.currentTarget.style.background = S.bg; }}
                >
                    + Campaign
                </button>
                <button
                    onClick={onBuildStrategy}
                    style={{ flex: 1.3, background: '#0F172A', color: '#FFF', border: 'none', padding: '8px 10px', fontSize: 10, fontWeight: 800, borderRadius: 7, cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, textTransform: 'uppercase', letterSpacing: '0.05em', transition: 'all 0.2s cubic-bezier(0.16,1,0.3,1)', boxShadow: '0 2px 8px rgba(15,23,42,0.14)' }}
                    onMouseOver={e => { e.currentTarget.style.background = '#1E293B'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                    onMouseOut={e => { e.currentTarget.style.background = '#0F172A'; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                    <Rocket size={13} /> Strategy
                </button>
                <button
                    onClick={onPrint}
                    title="Generate executive report"
                    style={{ flexShrink: 0, background: 'transparent', color: S.label, border: `1px solid ${S.border}`, padding: '8px 11px', fontSize: 10, fontWeight: 700, borderRadius: 7, cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5, textTransform: 'uppercase', letterSpacing: '0.05em', transition: 'all 0.15s' }}
                    onMouseOver={e => { e.currentTarget.style.color = S.ink; e.currentTarget.style.borderColor = '#94A3B8'; }} onMouseOut={e => { e.currentTarget.style.color = S.label; e.currentTarget.style.borderColor = S.border; }}
                >
                    <FileDown size={13} /> Report
                </button>
            </div>
            </DossierErrorBoundary>

            <style>{`
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .dossier-tabs { scrollbar-width: none; }
                .dossier-tabs::-webkit-scrollbar { display: none; }
                .dossier-card > div:last-child { border-bottom-color: transparent !important; }
                .news-card:hover > div {
                    background: #F8FAFC;
                }
                .news-card:hover .news-link-hint {
                    visibility: visible !important;
                }
            `}</style>
        </div>
    );
}
