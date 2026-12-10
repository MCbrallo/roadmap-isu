'use client';
import React, { memo } from 'react';
import type { MapMetric } from '@/components/WorldMap';

function MapLegend({ activeMetric, compact }: { activeMetric: MapMetric; compact?: boolean }) {
    let title = "Press Freedom Index";
    let items: { c: string, l: string }[] = [];

    if (activeMetric === 'press_freedom') {
        title = "Media Freedom · RSF 2026";
        items = [
            { c: '#10B981', l: 'Good / Satisfactory' },
            { c: '#F59E0B', l: 'Problematic' },
            { c: '#EF4444', l: 'Difficult / Very Serious' },
            { c: '#E8E6E1', l: 'Unknown / Unindexed' },
        ];
    } else if (activeMetric === 'connectivity') {
        title = "Internet Access (%)";
        items = [
            { c: '#2D4B73', l: '> 90%' },
            { c: '#5C7C9E', l: '70% - 90%' },
            { c: '#96AEC5', l: '50% - 70%' },
            { c: '#DCE4EC', l: '< 50%' },
            { c: '#E8E6E1', l: 'No Data' }
        ];
    } else if (activeMetric === 'space_capability') {
        title = "Space Capability";
        items = [
            { c: '#1B3022', l: 'Tier 1 — Leading' },
            { c: '#3A5A40', l: 'Tier 2 — Advanced' },
            { c: '#A3B18A', l: 'Tier 3 — Emerging' },
            { c: '#DAD7CD', l: 'Tier 4 — Nascent' },
            { c: '#EBE9E3', l: 'Tier 5 — Minimal' },
        ];
    } else if (activeMetric === 'trust_science') {
        title = "Trust in Science";
        items = [
            { c: '#3E5C76', l: 'High' },
            { c: '#748CAB', l: 'Moderate' },
            { c: '#F0EFEB', l: 'Low / Unknown' },
        ];
    }

    // Compact (embed) · one horizontal wrapping row so the legend costs ~24px of the
    // ~300px poster box instead of a 184px-wide column.
    if (compact) {
        return (
            <div style={{
                display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 10px',
                background: 'rgba(255,255,255,0.9)',
                backdropFilter: 'blur(14px)',
                WebkitBackdropFilter: 'blur(14px)',
                border: '1px solid rgba(255,255,255,0.5)',
                boxShadow: '0 4px 16px -6px rgba(15,23,42,0.14)',
                borderRadius: 10,
                padding: '5px 10px',
                pointerEvents: 'auto',
                fontFamily: 'var(--font-display)',
                maxWidth: 'calc(100vw - 20px)',
            }}>
                {items.map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: item.c, flexShrink: 0 }} />
                        <span style={{ fontSize: 9.5, fontWeight: 600, color: '#334155', lineHeight: 1.1, whiteSpace: 'nowrap' }}>{item.l}</span>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div style={{
            background: 'rgba(255,255,255,0.82)',
            backdropFilter: 'blur(20px) saturate(150%)',
            WebkitBackdropFilter: 'blur(20px) saturate(150%)',
            border: '1px solid rgba(255,255,255,0.5)',
            boxShadow: '0 8px 30px -8px rgba(15,23,42,0.12)',
            borderRadius: 14,
            padding: '13px 15px',
            pointerEvents: 'auto',
            fontFamily: 'var(--font-display)',
            width: 184
        }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#8597B3', marginBottom: 11, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                {title}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {items.map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <span style={{ width: 9, height: 9, borderRadius: '50%', background: item.c, boxShadow: `0 0 0 3px ${item.c}1a`, flexShrink: 0 }} />
                        <span style={{ fontSize: 11, fontWeight: 500, color: '#334155', lineHeight: 1.2 }}>{item.l}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default memo(MapLegend);
