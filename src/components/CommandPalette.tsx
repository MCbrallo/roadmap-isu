'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import mapIndex from '@/lib/database/map_index.json';
import { resolveByISO3, iso3Registry } from '@/lib/countryRegistry';
import { useDialog } from '@/lib/useDialog';
import T from './T';

interface CommandPaletteProps {
    open: boolean;
    onClose: () => void;
    onSelectCountry: (name: string, isoCode: string) => void;
}

export default function CommandPalette({ open, onClose, onSelectCountry }: CommandPaletteProps) {
    const [query, setQuery] = useState('');
    const [selectedIdx, setSelectedIdx] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const dialogRef = useRef<HTMLDivElement>(null);
    useDialog(open, onClose, dialogRef);

    useEffect(() => {
        if (open) {
            setQuery('');
            setSelectedIdx(0);
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [open]);

    // NOTE: the global ⌘K toggle is owned by the parent (page.tsx). A second
    // listener here previously called onClose() in both branches, which could
    // never open the palette and fought with the parent's toggle. Removed.

    // Search results
    const results = React.useMemo(() => {
        if (!query.trim()) return [];
        const q = query.toLowerCase();
        return Object.entries(iso3Registry)
            .filter(([, entry]) => (entry as any).name?.toLowerCase().includes(q))
            .slice(0, 8)
            .map(([iso3, entry]) => ({
                iso3,
                name: (entry as any).name || iso3,
                iso2: (entry as any).iso2 || '',
            }));
    }, [query]);

    // Suggested countries (when no query)
    const suggested = React.useMemo(() => {
        const top = ['USA', 'CHN', 'IND', 'GBR', 'JPN', 'DEU', 'FRA', 'BRA'];
        return top.map(iso3 => {
            const entry = resolveByISO3(iso3);
            return entry ? { iso3, name: (entry as any).name || iso3, iso2: (entry as any).iso2 || '' } : null;
        }).filter(Boolean);
    }, []);

    const allItems = query.trim() ? results : suggested as any[];

    // Keyboard nav
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx(i => Math.min(i + 1, allItems.length - 1)); }
        if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIdx(i => Math.max(i - 1, 0)); }
        if (e.key === 'Enter' && allItems[selectedIdx]) {
            const item = allItems[selectedIdx];
            onSelectCountry(item.name, item.iso3);
            onClose();
        }
        if (e.key === 'Escape') onClose();
    };

    if (!open) return null;

    return (
        <>
            {/* Backdrop */}
            <div data-roadmap-scrim onClick={onClose} style={{
                position: 'fixed', inset: 0, zIndex: 9998,
                background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
                animation: 'fade-in 150ms ease',
            }} />

            {/* Modal */}
            <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Search countries" data-roadmap-dialog style={{
                position: 'fixed', top: '20%', left: '50%', transform: 'translateX(-50%)',
                width: 520, maxWidth: '90vw',
                background: 'white', borderRadius: 16,
                boxShadow: '0 24px 80px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.05)',
                zIndex: 9999, overflow: 'hidden',
                animation: 'scale-in 200ms cubic-bezier(0.16,1,0.3,1)',
                fontFamily: 'var(--font-display)',
            }}>
                {/* Search input */}
                <div style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '16px 20px',
                    borderBottom: '1px solid #E8EDF6',
                }}>
                    <Search size={18} color="#8597B3" strokeWidth={1.5} />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={e => { setQuery(e.target.value); setSelectedIdx(0); }}
                        onKeyDown={handleKeyDown}
                        placeholder="Search countries..."
                        style={{
                            flex: 1, border: 'none', outline: 'none',
                            fontSize: 15, fontWeight: 400, color: '#0B1220',
                            fontFamily: 'var(--font-display)',
                            background: 'transparent',
                        }}
                    />
                    <kbd style={{
                        fontSize: 10, fontWeight: 600, color: '#8597B3',
                        background: '#F6F8FC', border: '1px solid #E8EDF6',
                        padding: '2px 6px', borderRadius: 4,
                    }}>ESC</kbd>
                </div>

                {/* Results */}
                <div style={{ maxHeight: 360, overflowY: 'auto', padding: '8px' }}>
                    {!query.trim() && (
                        <div style={{ padding: '6px 12px', fontSize: 10, fontWeight: 700, color: '#8597B3', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                            Suggested
                        </div>
                    )}
                    {query.trim() && results.length === 0 && (
                        <div style={{ padding: '24px', textAlign: 'center', color: '#8597B3', fontSize: 13 }}>
                            No countries found for "{query}"
                        </div>
                    )}
                    {allItems.map((item: any, i: number) => {
                        const d = (mapIndex as any)[item.iso3];
                        const isSelected = i === selectedIdx;
                        return (
                            <button
                                key={item.iso3}
                                onClick={() => { onSelectCountry(item.name, item.iso3); onClose(); }}
                                onMouseEnter={() => setSelectedIdx(i)}
                                style={{
                                    width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                                    padding: '10px 14px', borderRadius: 10,
                                    border: 'none', cursor: 'pointer',
                                    background: isSelected ? '#F6F8FC' : 'transparent',
                                    transition: 'background 80ms',
                                    textAlign: 'left',
                                }}
                            >
                                {item.iso2 && (
                                    <img src={`https://flagcdn.com/w40/${item.iso2.toLowerCase()}.png`} loading="lazy" decoding="async" alt="" style={{ width: 28, height: 19, objectFit: 'cover', borderRadius: 4, border: '1px solid #E8EDF6' }} />
                                )}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: 14, fontWeight: 600, color: '#0B1220', letterSpacing: '-0.01em' }}>{item.name}</div>
                                    <div style={{ fontSize: 10, color: '#8597B3', marginTop: 1 }}>
                                        {d ? `Internet ${d.n || '—'}% · ${d.c?.split('_').join(' ') || 'Unknown'}` : item.iso3}
                                    </div>
                                </div>
                                <ArrowRight size={14} color={isSelected ? '#1976D2' : '#E8EDF6'} />
                            </button>
                        );
                    })}
                </div>

                {/* Footer */}
                <div style={{
                    borderTop: '1px solid #E8EDF6',
                    padding: '10px 20px',
                    display: 'flex', alignItems: 'center', gap: 16,
                    fontSize: 10, color: '#8597B3',
                }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><kbd style={{ padding: '1px 4px', background: '#F6F8FC', border: '1px solid #E8EDF6', borderRadius: 3, fontSize: 9 }}>↑↓</kbd> Navigate</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><kbd style={{ padding: '1px 4px', background: '#F6F8FC', border: '1px solid #E8EDF6', borderRadius: 3, fontSize: 9 }}>↵</kbd> Select</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><kbd style={{ padding: '1px 4px', background: '#F6F8FC', border: '1px solid #E8EDF6', borderRadius: 3, fontSize: 9 }}>Esc</kbd> Close</span>
                </div>
            </div>

            <style>{`
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                @keyframes scale-in { from { opacity: 0; transform: translateX(-50%) scale(0.96); } to { opacity: 1; transform: translateX(-50%) scale(1); } }
                @media (prefers-reduced-motion: reduce) {
                    [data-roadmap-dialog], [data-roadmap-scrim] { animation: none !important; }
                }
            `}</style>
        </>
    );
}
