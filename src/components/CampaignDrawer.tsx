'use client';
import React from 'react';
import { X, Trash2, FileDown, ChevronUp, ChevronDown, Briefcase } from 'lucide-react';
import { computePortfolio } from '@/lib/portfolio';
import { fmtReach } from '@/lib/reachModel';
import { fmtUsd } from '@/lib/costModel';
import { color, riskColor } from '@/lib/design/tokens';
import { KpiStat } from '@/components/ui/primitives';

interface CampaignDrawerProps {
    open: boolean;
    onClose: () => void;
    campaign: any[];
    name: string;
    onRename: (name: string) => void;
    onRemove: (iso3: string) => void;
    onReorder: (iso3: string, dir: -1 | 1) => void;
    onUpdateItem: (iso3: string, patch: any) => void;
    onGenerate: () => void;
}

export default function CampaignDrawer({ open, onClose, campaign, name, onRename, onRemove, onReorder, onUpdateItem, onGenerate }: CampaignDrawerProps) {
    if (!open) return null;
    const pf = computePortfolio(campaign);
    const byIso = Object.fromEntries(pf.items.map(it => [it.iso, it]));
    const total = pf.riskSpread.low + pf.riskSpread.med + pf.riskSpread.high || 1;

    return (
        <div className="campaign-drawer" style={{
            position: 'fixed', top: 0, right: 0, bottom: 0, width: 420,
            background: color.surface, borderLeft: `1px solid ${color.line}`,
            boxShadow: '-10px 0 30px rgba(0,0,0,0.06)', zIndex: 100,
            display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-display)',
            animation: 'slide-in-right 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 22px 14px', borderBottom: `1px solid ${color.line}` }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 9, fontWeight: 700, color: color.muted, letterSpacing: '0.14em', textTransform: 'uppercase' }}>Campaign portfolio</div>
                    <input
                        value={name}
                        onChange={e => onRename(e.target.value)}
                        placeholder="Untitled campaign"
                        style={{ width: '100%', border: 'none', outline: 'none', fontSize: 19, fontWeight: 800, color: color.ink, letterSpacing: '-0.02em', background: 'transparent', padding: 0, marginTop: 2 }}
                    />
                </div>
                <button aria-label="Close campaign drawer" title="Close" onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: color.muted, padding: 4 }}>
                    <X size={20} strokeWidth={1.5} />
                </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 18 }}>
                {campaign.length === 0 ? (
                    <div style={{ textAlign: 'center', color: color.faint, marginTop: 56, padding: '0 24px' }}>
                        <div style={{ width: 52, height: 52, borderRadius: 14, background: '#F6F8FC', border: `1px solid ${color.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                            <Briefcase size={22} color="#94A3B8" strokeWidth={1.6} />
                        </div>
                        <div style={{ fontSize: 14.5, fontWeight: 700, color: color.ink }}>Build your first campaign</div>
                        <div style={{ fontSize: 12.5, marginTop: 7, lineHeight: 1.55, color: color.muted }}>Open a country on the map and tap <strong style={{ color: color.inkSoft }}>+ Campaign</strong> to group markets. Then generate a strategy or an executive report for the whole portfolio.</div>
                    </div>
                ) : (
                    <>
                        {/* Portfolio rollup */}
                        <div style={{ border: `1px solid ${color.line}`, borderRadius: 14, overflow: 'hidden', marginBottom: 16 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderBottom: `1px solid ${color.line}` }}>
                                <div style={{ borderRight: `1px solid ${color.line}` }}><KpiStat label="Countries" value={pf.count} /></div>
                                <div style={{ borderRight: `1px solid ${color.line}` }}><KpiStat label="Peak reach" value={fmtReach(pf.totalReach)} sub="modelled sum" /></div>
                                <div><KpiStat label="Est. cost" value={fmtUsd(pf.totalCost)} sub="modelled" /></div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)' }}>
                                <div style={{ borderRight: `1px solid ${color.line}` }}><KpiStat label="Avg confidence" value={pf.avgConfidence} unit="/100" accent={pf.avgConfidence >= 80 ? color.success : pf.avgConfidence >= 55 ? color.warn : color.danger} /></div>
                                <div><KpiStat label="Avg feasibility" value={pf.avgCfi} unit="/100" accent={pf.avgCfi >= 50 ? color.success : pf.avgCfi >= 30 ? color.warn : color.danger} /></div>
                            </div>
                            {/* Risk spread bar */}
                            <div style={{ padding: '10px 12px', borderTop: `1px solid ${color.line}` }}>
                                <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: color.muted, marginBottom: 6 }}>Risk spread</div>
                                <div style={{ display: 'flex', height: 8, borderRadius: 999, overflow: 'hidden', background: color.lineSoft }}>
                                    <div style={{ width: `${(pf.riskSpread.low / total) * 100}%`, background: color.success }} />
                                    <div style={{ width: `${(pf.riskSpread.med / total) * 100}%`, background: color.warn }} />
                                    <div style={{ width: `${(pf.riskSpread.high / total) * 100}%`, background: color.danger }} />
                                </div>
                                <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: 10, color: color.muted }}>
                                    <span>● Low {pf.riskSpread.low}</span><span>● Med {pf.riskSpread.med}</span><span>● High {pf.riskSpread.high}</span>
                                </div>
                            </div>
                        </div>

                        {/* Roster */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {campaign.map((item, idx) => {
                                const iso = (item.iso_code || item.iso || '').toUpperCase();
                                const k = byIso[iso];
                                return (
                                    <div key={iso || item.name} style={{ border: `1px solid ${color.line}`, borderRadius: 12, padding: 12 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontSize: 14, fontWeight: 700, color: color.ink }}>{item._clickedName || item.name}</div>
                                                <div style={{ fontSize: 9.5, color: color.muted, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.space_capability?.capability_tier?.replace(/_/g, ' ') || 'unknown tier'}</div>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
                                                <button aria-label="Move up" title="Move up" onClick={() => onReorder(iso, -1)} disabled={idx === 0} style={{ background: 'none', border: 'none', cursor: idx === 0 ? 'default' : 'pointer', color: idx === 0 ? color.line : color.muted, padding: 2 }}><ChevronUp size={15} /></button>
                                                <button aria-label="Move down" title="Move down" onClick={() => onReorder(iso, 1)} disabled={idx === campaign.length - 1} style={{ background: 'none', border: 'none', cursor: idx === campaign.length - 1 ? 'default' : 'pointer', color: idx === campaign.length - 1 ? color.line : color.muted, padding: 2 }}><ChevronDown size={15} /></button>
                                                <button aria-label="Remove from campaign" title="Remove" onClick={() => onRemove(iso)} style={{ background: 'none', border: 'none', color: color.danger, cursor: 'pointer', padding: 2 }}><Trash2 size={14} /></button>
                                            </div>
                                        </div>
                                        {k && (
                                            <div style={{ display: 'flex', gap: 10, marginTop: 8, fontSize: 10, color: color.muted }}>
                                                <span>CFI <strong style={{ color: color.ink }}>{k.cfi ?? '—'}</strong></span>
                                                <span>Conf <strong style={{ color: color.ink }}>{k.confidence}</strong></span>
                                                <span>Risk <strong style={{ color: riskColor(k.risk) }}>{k.risk}</strong></span>
                                                <span>Reach <strong style={{ color: color.ink }}>{fmtReach(k.reach)}</strong></span>
                                            </div>
                                        )}
                                        <input
                                            value={item._note || ''}
                                            onChange={e => onUpdateItem(iso, { _note: e.target.value })}
                                            placeholder="Add a note (objective, priority, owner)..."
                                            style={{ width: '100%', marginTop: 8, fontSize: 11, color: color.inkSoft, border: `1px solid ${color.lineSoft}`, borderRadius: 6, padding: '6px 8px', outline: 'none', fontFamily: 'var(--font-display)', background: color.surfaceMuted }}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>

            {campaign.length > 0 && (
                <div style={{ padding: 18, borderTop: `1px solid ${color.line}`, background: color.surfaceMuted }}>
                    <button onClick={onGenerate} style={{
                        width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8,
                        padding: '13px', background: color.accent, color: 'white', fontWeight: 700, fontSize: 11.5,
                        letterSpacing: '0.08em', textTransform: 'uppercase', border: 'none', borderRadius: 8, cursor: 'pointer'
                    }}>
                        <FileDown size={15} /> Compile Master Playbook ({campaign.length})
                    </button>
                    <div style={{ fontSize: 10, color: color.muted, textAlign: 'center', marginTop: 10 }}>Opens a multi-page brief; choose &ldquo;Save as PDF&rdquo; to export.</div>
                </div>
            )}
        </div>
    );
}
