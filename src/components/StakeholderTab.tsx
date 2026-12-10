/**
 * StakeholderTab.tsx (v3)
 * Full-featured stakeholder directory for the STAKEHOLDERS tab.
 * Redesigned for strict Swiss Editorial aesthetics.
 */

'use client';
import React, { useState, useMemo } from 'react';
import { ExternalLink, ChevronDown, ChevronRight } from 'lucide-react';

import { getClassifiedProfile } from '@/lib/profileResolver';
import { getTopStrategicActors } from '@/lib/stakeholderStrategyBridge';

const S = { 
    ink: '#111111', 
    label: '#64748B', 
    border: '#E2E8F0', 
    darkBorder: '#111111',
    bg: '#FFFFFF' 
};

// Import data store
import stakeholderDB from '@/lib/database/stakeholders.json';

const TYPE_META: Record<string, { label: string }> = {
    government:                { label: 'GOVERNMENT' },
    space_agency:              { label: 'SPACE AGENCY' },
    private_company:           { label: 'PRIVATE SECTOR' },
    academia:                  { label: 'ACADEMIA' },
    investor:                  { label: 'INVESTOR' },
    international_institution: { label: 'INTL. INSTITUTION' },
    ngo:                       { label: 'NGO / CIVIL SOCIETY' },
};

interface StakeholderRecord {
    id: string;
    country_iso3: string;
    name: string;
    stakeholder_type: string;
    subtype?: string;
    description_short?: string;
    official_website?: string;
    priority_score: number;
    relevance_score: number;
    public_visibility_score: number;
    confidence_score: number;
    verification_status: string;
    url_check?: string;
    engagement_phase?: number;
    notes?: string;
    active_status: boolean;
}

function getStakeholders(iso3: string): StakeholderRecord[] {
    const all = stakeholderDB as Record<string, any>;
    return Object.values(all)
        .filter((s: any) => typeof s === 'object' && s.country_iso3 === iso3)
        .sort((a: any, b: any) => (b.priority_score || 0) - (a.priority_score || 0)) as StakeholderRecord[];
}

function StakeholderRow({ actor, isStrategic }: { actor: StakeholderRecord; isStrategic?: boolean }) {
    const [expanded, setExpanded] = useState(false);

    return (
        <div style={{ borderBottom: `1px solid ${S.border}`, padding: '8px 0' }}>
            {/* Header */}
            <div 
                style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: 12, alignItems: 'center', cursor: 'pointer' }}
                onClick={() => setExpanded(!expanded)}
            >
                <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: S.ink, fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 8 }}>
                        {actor.name}
                        {isStrategic && (
                            <span style={{ fontSize: 8, fontWeight: 700, padding: '1px 6px', border: `1px solid ${S.ink}`, color: S.ink, letterSpacing: '0.05em' }} title="Top Strategic Messenger">
                                KEY MESSENGER
                            </span>
                        )}
                        {actor.url_check === 'live' && (
                            <span style={{ fontSize: 8, fontWeight: 600, color: S.label, letterSpacing: '0.05em' }} title="The official website answered the last automated check">SITE CHECKED</span>
                        )}
                    </div>
                    {(actor.subtype || actor.official_website) && (
                        <div style={{ display: 'flex', gap: 12, marginTop: 4, alignItems: 'center' }}>
                            {actor.subtype && (
                                <span style={{ fontSize: 10, color: S.label, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    {actor.subtype.replace(/_/g, ' ')}
                                </span>
                            )}
                            {actor.official_website && (
                                <a href={actor.official_website} target="_blank" rel="noopener noreferrer"
                                   onClick={e => e.stopPropagation()}
                                   style={{ fontSize: 10, color: S.ink, textDecoration: 'underline', textUnderlineOffset: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                                    WEBSITE <ExternalLink size={10} />
                                </a>
                            )}
                        </div>
                    )}
                </div>
                <div style={{ paddingTop: 2 }}>
                    {expanded ? <ChevronDown size={14} color={S.ink} /> : <ChevronRight size={14} color={S.ink} />}
                </div>
            </div>

            {/* Expanded Details */}
            {expanded && (
                <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 32, paddingTop: 12, borderTop: `1px dashed ${S.border}` }}>
                    <div style={{ flex: '1 1 300px' }}>
                        {actor.description_short && (
                            <div style={{ fontSize: 12, color: S.ink, lineHeight: 1.6, fontFamily: 'var(--font-display)' }}>
                                {actor.description_short}
                            </div>
                        )}
                        {actor.notes && (
                            <div style={{ fontSize: 11, color: S.label, marginTop: 8, fontStyle: 'italic', lineHeight: 1.4 }}>
                                * {actor.notes}
                            </div>
                        )}
                    </div>
                    
                    {/* Metadata Grid */}
                    <div style={{ flex: '1 0 200px' }}>
                         <div style={{ fontSize: 9, fontWeight: 700, color: S.label, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8, borderBottom: `1px solid ${S.ink}`, paddingBottom: 4 }}>
                             Assessment Data
                         </div>
                         <div style={{ display: 'grid', gridTemplateColumns: 'min-content 1fr', rowGap: 8, columnGap: 16, fontSize: 11 }}>
                            <div style={{ color: S.label }}>PRIORITY</div>
                            <div style={{ fontWeight: 700 }}>{actor.priority_score} / 100</div>
                            
                            <div style={{ color: S.label }}>RELEVANCE</div>
                            <div style={{ fontWeight: 700 }}>{actor.relevance_score} / 100</div>
                            
                            <div style={{ color: S.label }}>VISIBILITY</div>
                            <div style={{ fontWeight: 700 }}>{actor.public_visibility_score} / 100</div>
                            
                            <div style={{ color: S.label }}>CONFIDENCE</div>
                            <div style={{ fontWeight: 700 }}>{actor.confidence_score} / 100</div>
                         </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function StakeholderTab({ iso3, countryName }: { iso3: string; countryName: string }) {
    const [typeFilter, setTypeFilter] = useState<string | null>(null);

    const stakeholders = useMemo(() => getStakeholders(iso3), [iso3]);
    const filteredStakeholders = useMemo(() =>
        typeFilter ? stakeholders.filter(s => s.stakeholder_type === typeFilter) : stakeholders,
    [stakeholders, typeFilter]);

    const profile = useMemo(() => getClassifiedProfile(iso3), [iso3]);
    const strategicIds = useMemo(() => {
        if (!profile) return new Set<string>();
        const actors = getTopStrategicActors(iso3, profile.archetype_key, 6);
        return new Set(actors.map(a => a.id));
    }, [iso3, profile]);

    const grouped = useMemo(() => {
        const groups: Record<string, StakeholderRecord[]> = {};
        for (const s of filteredStakeholders) {
            if (!groups[s.stakeholder_type]) groups[s.stakeholder_type] = [];
            groups[s.stakeholder_type].push(s);
        }
        return groups;
    }, [filteredStakeholders]);

    const typeCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        for (const s of stakeholders) {
            counts[s.stakeholder_type] = (counts[s.stakeholder_type] || 0) + 1;
        }
        return counts;
    }, [stakeholders]);

    if (stakeholders.length === 0) {
        return (
            <div style={{ padding: '64px 0', textAlign: 'center', borderTop: `1px solid ${S.darkBorder}` }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, color: S.ink, marginBottom: 8, fontWeight: 700, letterSpacing: '-0.02em' }}>
                    Repository Empty
                </div>
                <div style={{ fontSize: 12, color: S.label }}>
                    Stakeholder intelligence for {countryName} has not been compiled into the global index.
                </div>
            </div>
        );
    }

    return (
        <div style={{ marginTop: 24 }}>
            {/* Filter Navigation Removed */}

            {/* Data Grid */}
            {Object.entries(grouped).map(([type, actors]) => {
                const meta = TYPE_META[type] || { label: type.replace(/_/g, ' ').toUpperCase() };
                return (
                    <div key={type} style={{ marginBottom: 32 }}>
                        <div style={{ 
                            fontSize: 13, 
                            fontFamily: 'var(--font-display)', 
                            color: S.ink, 
                            marginBottom: 8,
                            display: 'flex', alignItems: 'baseline', gap: 6,
                            fontWeight: 'normal'
                        }}>
                            {meta.label}
                            <span style={{ fontSize: 10, fontFamily: 'var(--font-sans)', color: S.label }}>— {actors.length} Entities</span>
                        </div>
                        <div style={{ borderTop: `1px solid ${S.darkBorder}` }}>
                            {actors.map(actor => (
                                <StakeholderRow
                                    key={actor.id}
                                    actor={actor}
                                    isStrategic={strategicIds.has(actor.id)}
                                />
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
