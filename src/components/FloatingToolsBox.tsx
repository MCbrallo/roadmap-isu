"use client";

import React, { useState } from "react";
import { Wifi, ShieldCheck, Activity, Radio, Filter, GitCompare } from "lucide-react";
import T from "./T";
import type { MapMetric } from "./WorldMap";
import SmartSieve from "./SmartSieve";
import type { SieveFilters } from "@/lib/sieve";

interface FloatingToolsBoxProps {
    activeMetric: MapMetric;
    setActiveMetric: (m: MapMetric) => void;
    comparisonMode: boolean;
    setComparisonMode: (b: boolean) => void;
    sieveFilters?: SieveFilters;
    setSieveFilters?: (f: SieveFilters) => void;
    /** Embed mode at poster size · tighter buttons, no Compare/Sieve (their overlays don't fit ~300px). */
    compact?: boolean;
}

export default function FloatingToolsBox({ activeMetric, setActiveMetric, comparisonMode, setComparisonMode, sieveFilters, setSieveFilters, compact }: FloatingToolsBoxProps) {
    const [sieveOpen, setSieveOpen] = useState(false);

    const metrics: { id: MapMetric; label: string; icon: React.ReactNode }[] = [
        { id: 'press_freedom', label: 'Media', icon: <Radio size={12} strokeWidth={1.5} /> },
        { id: 'connectivity', label: 'Digital', icon: <Wifi size={12} strokeWidth={1.5} /> },
        { id: 'space_capability', label: 'Space', icon: <Activity size={12} strokeWidth={1.5} /> },
        { id: 'trust_science', label: 'Trust', icon: <ShieldCheck size={12} strokeWidth={1.5} /> },
    ];

    return (
        <div style={{
            display: 'flex', alignItems: 'center', gap: 2,
            background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)',
            borderRadius: 12, border: '1px solid #E2E8F0',
            padding: 3,
            boxShadow: '0 8px 32px rgba(0,0,0,0.05)',
        }}>
            {metrics.map(m => {
                const isActive = activeMetric === m.id && !comparisonMode;
                return (
                    <button
                        key={m.id}
                        onClick={() => { setActiveMetric(m.id); setComparisonMode(false); }}
                        style={{
                            display: 'flex', alignItems: 'center', gap: compact ? 4 : 6,
                            padding: compact ? '5px 9px' : '7px 14px', borderRadius: 9,
                            border: '1px solid transparent',
                            background: isActive ? '#F1F5F9' : 'transparent',
                            color: isActive ? '#0F172A' : '#64748B',
                            fontSize: compact ? 10 : 11, fontWeight: 700,
                            fontFamily: 'var(--font-display)',
                            cursor: 'pointer', transition: 'all 150ms',
                            letterSpacing: '0.03em',
                            boxShadow: isActive ? '0 1px 2px rgba(0,0,0,0.02)' : 'none',
                        }}
                        onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = '#0F172A'; }}
                        onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = '#64748B'; }}
                    >
                        {m.icon}
                        <T>{m.label}</T>
                    </button>
                );
            })}



            {!compact && (<>
            <div style={{ width: 1, height: 18, background: '#E2E8F0', margin: '0 4px' }} />
            <button
                onClick={() => setComparisonMode(!comparisonMode)}
                style={{
                    display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 9,
                    border: '1px solid transparent', background: comparisonMode ? '#1E293B' : 'transparent',
                    color: comparisonMode ? '#FFFFFF' : '#64748B', fontSize: 11, fontWeight: 700,
                    fontFamily: 'var(--font-display)', cursor: 'pointer', transition: 'all 150ms',
                }}
            >
                <GitCompare size={12} strokeWidth={1.5} />
                <T>Compare</T>
            </button>

            {sieveFilters && setSieveFilters && (
                <>
                    <div style={{ width: 1, height: 18, background: '#E2E8F0', margin: '0 4px' }} />
                    <div style={{ position: 'relative' }}>
                        <button
                            onClick={() => setSieveOpen(!sieveOpen)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 5,
                                padding: '7px 12px', borderRadius: 9,
                                border: '1px solid transparent',
                                background: sieveFilters.active ? '#1E293B' : 'transparent',
                                color: sieveFilters.active ? '#FFFFFF' : '#64748B',
                                fontSize: 11, fontWeight: 700,
                                fontFamily: 'var(--font-display)',
                                cursor: 'pointer', transition: 'all 150ms',
                                boxShadow: sieveFilters.active ? '0 1px 2px rgba(0,0,0,0.02)' : 'none',
                            }}
                        >
                            <Filter size={12} strokeWidth={1.5} />
                            <T>Sieve</T>
                            {sieveFilters.active && <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#EF4444', marginLeft: 4 }} />}
                        </button>
                        {sieveOpen && <SmartSieve filters={sieveFilters} setFilters={setSieveFilters} onClose={() => setSieveOpen(false)} />}
                    </div>
                </>
            )}
            </>)}
        </div>
    );
}
