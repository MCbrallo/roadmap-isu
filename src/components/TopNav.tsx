'use client';

import React from 'react';
import { Search, Map, Globe2, Briefcase, HelpCircle } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface TopNavProps {
    // All map-page tools are optional so this same bar can persist on Analytics / Data Quality,
    // where only the brand, the section selector and the Strategy action apply.
    onOpenSearch?: () => void;
    mapMode?: '3D' | '2D';
    setMapMode?: (mode: '3D' | '2D') => void;
    campaignCount?: number;
    onOpenCampaign?: () => void;
    /** Set on the map page when the ?view=strategy overlay is open, so the Strategy tab lights up. */
    strategyActive?: boolean;
}

export default function TopNav({ onOpenSearch, mapMode, setMapMode, campaignCount, onOpenCampaign, strategyActive }: TopNavProps) {
    const pathname = usePathname() || '/';
    const hasMapTools = !!setMapMode;
    // Strategy lives as a ?view=strategy overlay on the map page, but reads as a peer section here.
    const NAV = [
        { href: '/', label: 'Map', active: pathname === '/' && !strategyActive },
        { href: '/analytics', label: 'Analytics', active: pathname.startsWith('/analytics') },
        { href: '/data-quality', label: 'Data Quality', active: pathname.startsWith('/data-quality') },
        { href: '/?view=strategy', label: 'Strategy', active: !!strategyActive },
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, zIndex: 100, background: '#FFFFFF', borderBottom: '1px solid #E8EDF6' }}>
        <header style={{
            position: 'relative', width: '100%', height: 52, display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', padding: '0 16px',
        }}>
            {/* ── Brand ── */}
            <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 11, textDecoration: 'none', flexShrink: 0 }}>
                <img src="/logo.png" alt="ROADMAP Project" style={{ height: 27, width: 'auto', objectFit: 'contain' }} />
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                    <span style={{ fontSize: 15.5, fontWeight: 800, color: '#0B1220', letterSpacing: '-0.02em', fontFamily: 'var(--font-display)', lineHeight: 1 }}>ROADMAP</span>
                    <span className="hide-mobile" style={{ fontSize: 15.5, fontWeight: 400, color: '#0F172A', letterSpacing: '-0.02em', fontFamily: 'var(--font-serif)', fontStyle: 'italic', lineHeight: 1 }}>project</span>
                </div>
            </Link>

            {/* ── Pages (centered) ── */}
            <nav className="hide-mobile" style={{
                position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
                display: 'flex', alignItems: 'center', gap: 4,
                background: '#F6F8FC', border: '1px solid #EDF1F8', borderRadius: 10, padding: 3,
            }}>
                {NAV.map(p => {
                    const active = p.active;
                    return (
                        <Link key={p.label} href={p.href} style={{
                            padding: '5px 14px', borderRadius: 7, textDecoration: 'none',
                            fontSize: 12, fontWeight: 600, letterSpacing: '0.01em',
                            color: active ? '#0B1220' : '#64748B',
                            background: active ? '#FFFFFF' : 'transparent',
                            boxShadow: active ? '0 1px 2px rgba(15,23,42,0.06)' : 'none',
                            transition: 'color 150ms, background 150ms',
                        }}
                            onMouseEnter={e => { if (!active) e.currentTarget.style.color = '#0B1220'; }}
                            onMouseLeave={e => { if (!active) e.currentTarget.style.color = '#64748B'; }}>
                            {p.label}
                        </Link>
                    );
                })}
            </nav>

            {/* ── Tools (right) ── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                {/* Search (compact) — map page only */}
                {onOpenSearch && (
                <button onClick={onOpenSearch} aria-label="Search countries" title="Search countries (⌘K)"
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 9px 6px 11px', borderRadius: 8, border: '1px solid #E8EDF6', background: '#F8FAFC', cursor: 'pointer', color: '#64748B', fontFamily: 'var(--font-display)', transition: 'all 150ms' }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#F1F5F9'; e.currentTarget.style.borderColor = '#D7E0EE'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = '#F8FAFC'; e.currentTarget.style.borderColor = '#E8EDF6'; }}>
                    <Search size={14} strokeWidth={2} />
                    <kbd style={{ fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 3, background: '#FFFFFF', border: '1px solid #E8EDF6', color: '#94A3B8' }}>⌘K</kbd>
                </button>
                )}

                {/* Map view control — map page only */}
                {hasMapTools && (
                <div className="hide-mobile" style={{ display: 'flex', background: '#F6F8FC', borderRadius: 8, padding: 2, border: '1px solid #EDF1F8' }}>
                    {(['2D', '3D'] as const).map(m => {
                        const on = mapMode === m;
                        const Icon = m === '2D' ? Map : Globe2;
                        return (
                            <button key={m} onClick={() => setMapMode!(m)} title={`${m} view`} style={{ padding: '4px 9px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 5, background: on ? '#FFFFFF' : 'transparent', border: 'none', boxShadow: on ? '0 1px 2px rgba(15,23,42,0.06)' : 'none', cursor: 'pointer', color: on ? '#0B1220' : '#64748B', transition: 'all 0.18s' }}>
                                <Icon size={12} /> <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.04em' }}>{m}</span>
                            </button>
                        );
                    })}
                </div>
                )}

                {/* Campaign — map page only */}
                {onOpenCampaign && (
                <button onClick={onOpenCampaign} title="Open campaign roster" style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 8, border: '1px solid #E8EDF6', background: '#FFFFFF', cursor: 'pointer', color: '#0F172A', fontFamily: 'var(--font-display)', transition: 'all 150ms' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#D7E0EE'; e.currentTarget.style.background = '#F8FAFC'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#E8EDF6'; e.currentTarget.style.background = '#FFFFFF'; }}>
                    <Briefcase size={13} strokeWidth={1.8} />
                    <span className="hide-mobile" style={{ fontSize: 11.5, fontWeight: 700 }}>Campaign</span>
                    {(campaignCount ?? 0) > 0 && (
                        <span style={{ minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8, background: '#0F172A', color: '#fff', fontSize: 9, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{campaignCount}</span>
                    )}
                </button>
                )}

                {/* Help / onboarding — far right corner */}
                <Link href="/?help=1" aria-label="How it works" title="How it works" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: 8, border: '1px solid #E8EDF6', background: '#FFFFFF', color: '#64748B', textDecoration: 'none', flexShrink: 0, transition: 'all 150ms' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#D7E0EE'; e.currentTarget.style.color = '#0B1220'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#E8EDF6'; e.currentTarget.style.color = '#64748B'; }}>
                    <HelpCircle size={15} strokeWidth={1.8} />
                </Link>
            </div>
        </header>

        {/* ── Mobile section nav (second row, phones only) ── */}
        <nav className="only-mobile" style={{ padding: '7px 12px', gap: 6, borderTop: '1px solid #F1F5FB' }}>
            {NAV.map(p => {
                const active = p.active;
                return (
                    <Link key={p.label} href={p.href} style={{
                        flex: 1, textAlign: 'center', padding: '7px 0', borderRadius: 8, textDecoration: 'none',
                        fontSize: 12, fontWeight: 700, letterSpacing: '0.01em',
                        color: active ? '#0B1220' : '#64748B',
                        background: active ? '#F6F8FC' : 'transparent',
                        border: active ? '1px solid #E8EDF6' : '1px solid transparent',
                    }}>
                        {p.label}
                    </Link>
                );
            })}
        </nav>
        </div>
    );
}
