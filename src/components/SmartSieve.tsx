'use client';

import React from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { SieveFilters, defaultSieve } from '@/lib/sieve';
import { TIER_LABELS } from '@/lib/stakeholderTypes';

interface SmartSieveProps {
    filters: SieveFilters;
    setFilters: (f: SieveFilters) => void;
    onClose: () => void;
}

export default function SmartSieve({ filters, setFilters, onClose }: SmartSieveProps) {
    const handleChange = (key: keyof SieveFilters, val: any) => {
        setFilters({ ...filters, active: true, [key]: val });
    };

    const handleClear = () => {
        setFilters(defaultSieve);
    };

    return (
        <div style={{
            position: 'absolute', top: '100%', right: 0, marginTop: 12,
            width: 260, background: 'rgba(255, 255, 255, 0.6)', backdropFilter: 'blur(30px) saturate(150%)',
            WebkitBackdropFilter: 'blur(30px) saturate(150%)',
            border: '1px solid rgba(255, 255, 255, 0.4)', borderRadius: 16, padding: 20,
            boxShadow: '0 10px 40px -10px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255,255,255,0.6)', zIndex: 100,
            fontFamily: 'var(--font-display)', color: '#0F172A'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <SlidersHorizontal size={14} strokeWidth={2.5} color="#4F46E5" />
                    Smart Sieve
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    {filters.active && (
                        <button onClick={handleClear} style={{ border: 'none', background: 'transparent', color: '#EF4444', fontSize: 10, fontWeight: 700, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Reset
                        </button>
                    )}
                    <button onClick={onClose} style={{ border: 'none', background: '#F1F5F9', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', cursor: 'pointer', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)' }}>
                        <X size={10} strokeWidth={3} />
                    </button>
                </div>
            </div>

            {/* Config: Median Age */}
            <div style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Max Age Avg</label>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#4F46E5' }}>{filters.maxMedianAge < 100 ? `${filters.maxMedianAge}y` : 'ANY'}</span>
                </div>
                <input type="range" min="15" max="100" value={filters.maxMedianAge} onChange={(e) => handleChange('maxMedianAge', Number(e.target.value))} style={{ width: '100%', height: 4, accentColor: '#4F46E5', cursor: 'pointer' }} />
            </div>

            {/* Config: Internet */}
            <div style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Min Digital Reach</label>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#4F46E5' }}>{filters.minInternet > 0 ? `${filters.minInternet}%` : 'ANY'}</span>
                </div>
                <input type="range" min="0" max="100" value={filters.minInternet} onChange={(e) => handleChange('minInternet', Number(e.target.value))} style={{ width: '100%', height: 4, accentColor: '#4F46E5', cursor: 'pointer' }} />
            </div>

            {/* Config: Space Tier */}
            <div style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Capabilities</label>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#4F46E5' }}>
                        {filters.spaceTiers?.length === 5 ? 'ALL' : `${filters.spaceTiers?.length || 0} SELECTED`}
                    </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 6 }}>
                    {[1, 2, 3, 4, 5].map(tier => {
                        const isChecked = filters.spaceTiers?.includes(tier);
                        return (
                            <label key={tier} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10, color: isChecked ? '#0F172A' : '#64748B', cursor: 'pointer', fontWeight: isChecked ? 600 : 400 }}>
                                <input 
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => {
                                        const tiers = filters.spaceTiers || [];
                                        const newTiers = e.target.checked ? [...tiers, tier].sort() : tiers.filter(t => t !== tier);
                                        handleChange('spaceTiers', newTiers);
                                    }}
                                    style={{ accentColor: '#4F46E5', margin: 0, transform: 'scale(1)', transformOrigin: 'left center' }}
                                />
                                Tier {tier}: {TIER_LABELS[tier as 1|2|3|4|5]}
                            </label>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
