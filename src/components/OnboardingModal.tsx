'use client';

import React, { useRef, useState } from 'react';
import { Globe2, Gauge, Compass, FileText, Briefcase, ShieldCheck, ArrowRight, BarChart3, Database } from 'lucide-react';
import { useDialog } from '@/lib/useDialog';

const INK = '#0B1220', SOFT = '#5A729A', FAINT = '#8597B3', BORDER = '#E8EDF6', BG = '#F6F8FC';

const STEPS = [
    {
        icon: Globe2,
        kicker: 'The mission',
        title: 'Where and how to talk to the world about space',
        body: 'ROADMAP maps how receptive each country is to space communication. We combine internet reach, press freedom, the weight of a young population and trust in science into one actionable index, so a campaign lands where it can actually be heard.',
        visual: null,
    },
    {
        icon: Gauge,
        kicker: 'Reading the data',
        title: 'What the numbers and colours mean',
        body: 'The Communication Feasibility Index (CFI) scores each country from 0 to 100 and sorts it into four readiness bands, from 1 (highly receptive) to 4 (severely constricted). Other map metrics use their own scale — space capability, for example, spans five tiers from leading to minimal — but all share the same darker-is-stronger colour logic.',
        visual: 'glossary',
    },
    {
        icon: BarChart3,
        kicker: 'Every country, four signals',
        title: 'The numbers on each dossier',
        body: 'Each country opens with four headline metrics. This is what they mean and where they come from.',
        visual: 'signals',
    },
    {
        icon: Database,
        kicker: 'Where the data comes from',
        title: 'Sourced, or an honest gap',
        body: 'Every value is drawn from official, citable sources and carries its publisher and year. We never invent a number.',
        visual: 'sourcing',
    },
    {
        icon: Compass,
        kicker: 'What you can do',
        title: 'Explore, build, and export',
        body: '',
        visual: 'actions',
    },
];

const SOURCES = [
    { name: 'World Bank Open Data', detail: 'Connectivity, economy, education, R&D, gender — measured.' },
    { name: 'Reuters Institute DNR', detail: 'Platforms used for news and most-trusted outlets — measured.' },
    { name: 'RSF · Freedom House · surveys', detail: 'Press freedom, internet freedom, trust in institutions.' },
];

const SIGNALS = [
    { name: 'Feasibility', range: '/100', accent: '#D97706', desc: 'How reachable a population is. Built from internet reach, press freedom, youth share and trust in science.' },
    { name: 'Confidence', range: '/100', accent: '#059669', desc: 'How well sourced the data is — the share of values backed by a real, cited source.' },
    { name: 'Peak reach', range: 'people', accent: '#0B1220', desc: 'The largest audience a single channel can deliver, modelled from platform penetration.' },
    { name: 'Risk', range: '/100', accent: '#DC2626', desc: 'Communication risk from data gaps, source volatility and audience distrust.' },
];

const ACTIONS = [
    { icon: Globe2, label: 'Explore the map', desc: 'Switch metrics to see the world from different angles.' },
    { icon: FileText, label: 'Open a dossier', desc: 'Full country profile, every value with its real source.' },
    { icon: Briefcase, label: 'Build a campaign', desc: 'Group countries, then generate a strategy or report.' },
];

const SWATCHES = [
    { c: '#10B981', l: 'Favourable' },
    { c: '#F59E0B', l: 'Friction' },
    { c: '#EF4444', l: 'Difficult' },
    { c: '#E2E6EC', l: 'No data' },
];

export default function OnboardingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const [step, setStep] = useState(0);
    const dialogRef = useRef<HTMLDivElement>(null);
    useDialog(open, onClose, dialogRef);
    if (!open) return null;

    const s = STEPS[step];
    const Icon = s.icon;
    const last = step === STEPS.length - 1;

    return (
        <>
            <div data-roadmap-scrim onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(11,18,32,0.5)', backdropFilter: 'blur(5px)', animation: 'fade-in 160ms ease' }} />
            <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Welcome to ROADMAP" data-roadmap-dialog style={{
                position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
                width: 460, maxWidth: '92vw', background: '#FFFFFF', borderRadius: 18,
                boxShadow: '0 30px 90px rgba(11,18,32,0.28), 0 0 0 1px rgba(11,18,32,0.04)',
                zIndex: 9999, overflow: 'hidden', fontFamily: 'var(--font-display)',
                animation: 'scale-in 220ms cubic-bezier(0.16,1,0.3,1)',
            }}>
                {/* Icon header */}
                <div style={{ padding: '26px 28px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: BG, border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon size={20} color={INK} strokeWidth={1.6} />
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                        {STEPS.map((_, i) => (
                            <span key={i} style={{ width: i === step ? 18 : 6, height: 6, borderRadius: 3, background: i === step ? INK : BORDER, transition: 'all 220ms cubic-bezier(0.16,1,0.3,1)' }} />
                        ))}
                    </div>
                </div>

                {/* Copy */}
                <div style={{ padding: '18px 28px 4px' }}>
                    <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: FAINT, marginBottom: 9 }}>{s.kicker}</div>
                    <h2 style={{ fontSize: 21, fontWeight: 700, color: INK, letterSpacing: '-0.025em', lineHeight: 1.18, margin: '0 0 10px' }}>{s.title}</h2>
                    {s.body && <p style={{ fontSize: 13.5, color: SOFT, lineHeight: 1.6, margin: 0 }}>{s.body}</p>}

                    {/* Step 2 — glossary visual */}
                    {s.visual === 'glossary' && (
                        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <div style={{ display: 'flex', gap: 8 }}>
                                {SWATCHES.map(sw => (
                                    <div key={sw.l} style={{ flex: 1, textAlign: 'center' }}>
                                        <div style={{ height: 6, borderRadius: 3, background: sw.c, marginBottom: 6 }} />
                                        <span style={{ fontSize: 9.5, fontWeight: 600, color: FAINT, letterSpacing: '0.02em' }}>{sw.l}</span>
                                    </div>
                                ))}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, background: BG, border: `1px solid ${BORDER}`, borderRadius: 10, padding: '11px 13px' }}>
                                <ShieldCheck size={15} color={INK} strokeWidth={1.7} style={{ flexShrink: 0, marginTop: 1 }} />
                                <span style={{ fontSize: 12.5, color: SOFT, lineHeight: 1.5 }}>Every value shows its real source and year. When no reliable source exists, we say so. We never invent a number.</span>
                            </div>
                        </div>
                    )}

                    {/* Signals — explain the four dossier numbers */}
                    {s.visual === 'signals' && (
                        <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {SIGNALS.map(sig => (
                                <div key={sig.name} style={{ display: 'flex', alignItems: 'baseline', gap: 11 }}>
                                    <div style={{ width: 84, flexShrink: 0, display: 'flex', alignItems: 'baseline', gap: 3 }}>
                                        <span style={{ fontSize: 13, fontWeight: 800, color: sig.accent, letterSpacing: '-0.01em' }}>{sig.name}</span>
                                    </div>
                                    <span style={{ fontSize: 12, color: SOFT, lineHeight: 1.45 }}>{sig.desc}</span>
                                </div>
                            ))}
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, background: BG, border: `1px solid ${BORDER}`, borderRadius: 10, padding: '10px 13px', marginTop: 2 }}>
                                <ShieldCheck size={15} color={INK} strokeWidth={1.7} style={{ flexShrink: 0, marginTop: 1 }} />
                                <span style={{ fontSize: 12, color: SOFT, lineHeight: 1.5 }}>All four are computed from the sourced country data. Open any country and tap a number to trace its inputs.</span>
                            </div>
                        </div>
                    )}

                    {/* Sourcing — how the data was obtained */}
                    {s.visual === 'sourcing' && (
                        <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {SOURCES.map(src => (
                                <div key={src.name} style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
                                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#059669', flexShrink: 0, marginTop: 5 }} />
                                    <div>
                                        <div style={{ fontSize: 12.5, fontWeight: 700, color: INK }}>{src.name}</div>
                                        <div style={{ fontSize: 11.5, color: FAINT, lineHeight: 1.4, marginTop: 1 }}>{src.detail}</div>
                                    </div>
                                </div>
                            ))}
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, background: BG, border: `1px solid ${BORDER}`, borderRadius: 10, padding: '10px 13px', marginTop: 2 }}>
                                <ShieldCheck size={15} color={INK} strokeWidth={1.7} style={{ flexShrink: 0, marginTop: 1 }} />
                                <span style={{ fontSize: 12, color: SOFT, lineHeight: 1.5 }}><strong style={{ color: INK }}>Measured</strong> = real observations. <strong style={{ color: INK }}>Modelled</strong> = clearly-labelled estimates. No reliable source &rarr; shown as &ldquo;no reliable data&rdquo;.</span>
                            </div>
                        </div>
                    )}

                    {/* Step — actions */}
                    {s.visual === 'actions' && (
                        <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column' }}>
                            {ACTIONS.map(a => {
                                const AI = a.icon;
                                return (
                                    <div key={a.label} style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '12px 2px', borderBottom: `1px solid ${BG}` }}>
                                        <div style={{ width: 34, height: 34, borderRadius: 9, background: BG, border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <AI size={15} color={INK} strokeWidth={1.7} />
                                        </div>
                                        <div>
                                            <div style={{ fontSize: 13, fontWeight: 700, color: INK }}>{a.label}</div>
                                            <div style={{ fontSize: 11.5, color: FAINT, lineHeight: 1.4, marginTop: 1 }}>{a.desc}</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 28px 22px', marginTop: 8 }}>
                    <button onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: FAINT }}
                        onMouseEnter={e => (e.currentTarget.style.color = INK)} onMouseLeave={e => (e.currentTarget.style.color = FAINT)}>
                        Skip
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {step > 0 && (
                            <button onClick={() => setStep(step - 1)} style={{ background: 'transparent', border: `1px solid ${BORDER}`, borderRadius: 9, cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: INK, padding: '9px 16px' }}>
                                Back
                            </button>
                        )}
                        <button onClick={() => (last ? onClose() : setStep(step + 1))} style={{ display: 'flex', alignItems: 'center', gap: 7, background: INK, color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 12.5, fontWeight: 700, padding: '9px 18px', boxShadow: '0 2px 8px rgba(11,18,32,0.16)' }}
                            onMouseEnter={e => (e.currentTarget.style.background = '#1E293B')} onMouseLeave={e => (e.currentTarget.style.background = INK)}>
                            {last ? 'Explore' : 'Next'} <ArrowRight size={14} />
                        </button>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                @keyframes scale-in { from { opacity: 0; transform: translate(-50%,-50%) scale(0.95); } to { opacity: 1; transform: translate(-50%,-50%) scale(1); } }
                @media (prefers-reduced-motion: reduce) {
                    [data-roadmap-dialog], [data-roadmap-scrim] { animation: none !important; }
                }
            `}</style>
        </>
    );
}
