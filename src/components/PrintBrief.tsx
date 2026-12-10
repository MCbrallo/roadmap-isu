import React from 'react';
import { resolveCountryDossier } from '@/lib/dossierResolver';
import type { ProcessedDossier } from '@/lib/data-pipeline';
import { getRealTemporalHistory } from '@/lib/temporalTrends';
import { getStakeholderProfile } from '@/lib/stakeholderResolver';
import { TIER_LABELS, SKM_BOX_LABELS, COHORT_LABELS } from '@/lib/stakeholderTypes';
import { getClassifiedProfile } from '@/lib/profileResolver';
import { fmtPopulation } from '@/lib/format';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, CartesianGrid } from 'recharts';

interface PrintBriefProps {
    country: ProcessedDossier | null;
}

const TC: Record<number, string> = { 1: '#4F46E5', 2: '#0891B2', 3: '#D97706', 4: '#DC2626' };

export default function PrintBrief({ country }: PrintBriefProps) {
    if (!country) return null;

    const name = country._clickedName || country.name || country.meta?.name || country.meta?.ISO_A3 || 'Unknown Region';
    const iso2 = country.meta?.ISO_A2 ? country.meta.ISO_A2.toLowerCase() : null;
    const iso3 = country.iso_code || country.meta?.ISO_A3 || '';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const d: any = (iso3 ? resolveCountryDossier(iso3) : null) || country;

    const popRaw = typeof d.population === 'number' ? d.population : d.population?.total;
    const population = fmtPopulation(popRaw);
    const gdpRaw = d.gdp_per_capita ? `$${Math.round(d.gdp_per_capita).toLocaleString()}` : '--';
    
    const ageNote = d.demographics?.age_profile_note || '';
    const medianAgeVal = typeof d.population === 'object' && d.population !== null ? (d.population as any).median_age : null;
    const medianAge = ageNote.match(/median age (\d+\.?\d*)/i)?.[1] ?? (medianAgeVal != null ? String(medianAgeVal) : '--');
    
    const internet = d.internet?.users_pct !== undefined ? String(Math.round(d.internet.users_pct)) : '--';
    const capability = d.space_capability?.capability_tier ? d.space_capability.capability_tier.split('_')[0].toUpperCase() : 'UNKNOWN';
    const pfScore = d.communication_environment?.press_freedom_score ? Math.round(d.communication_environment.press_freedom_score) : '--';
    
    const median = Number(medianAge === '--' ? 30 : medianAge);

    // ── CLASSIFIED PROFILE DATA ──────────────────────────────────────────
    const profile = getClassifiedProfile(iso3);
    const tier = profile?.tier || 0;
    const tc = TC[tier] || '#64748B';

    return (
        <div className="print-page" style={{ fontFamily: 'var(--font-display), system-ui, sans-serif', color: '#000000', lineHeight: 1.5, background: '#FFFFFF' }}>
            
            {/* ═══════════════════════════════════════════════════════════════════
                PAGE 1: EXECUTIVE SNAPSHOT
                ═══════════════════════════════════════════════════════════════ */}

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #000000', paddingBottom: 24, marginBottom: 32 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    {iso2 && <img src={`https://flagcdn.com/w160/${iso2}.png`} style={{ width: 80, height: 50, objectFit: 'cover', border: '1px solid #E2E8F0' }} />}
                    <div>
                        <h1 style={{ fontSize: 48, fontWeight: 900, margin: '0 0 4px', letterSpacing: '-0.04em', lineHeight: 1 }}>{name}</h1>
                        <div style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#64748B' }}>
                            Country Intelligence Brief
                        </div>
                    </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-block', border: '1px solid #000000', padding: '6px 12px', textAlign: 'center' }}>
                        <div style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 2 }}>CLASSIFICATION</div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: '#DC2626' }}>INTERNAL</div>
                    </div>
                </div>
            </div>

            {/* Core KPI Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12, marginBottom: 32, background: '#F8FAFC', border: '1px solid #E2E8F0', padding: 20 }}>
                {[
                    { l: 'POPULATION', v: population },
                    { l: 'MEDIAN AGE', v: `${medianAge} YR` }, 
                    { l: 'GDP / CAPITA', v: gdpRaw }, 
                    { l: 'INTERNET', v: `${internet}%` }, 
                    { l: 'PRESS FREEDOM', v: `${pfScore}/100` },
                    { l: 'CAP. TIER', v: capability }
                ].map((s, i) => (
                    <div key={i} style={{ borderLeft: i > 0 ? '1px solid #CBD5E1' : 'none', paddingLeft: i > 0 ? 12 : 0 }}>
                        <div style={{ fontSize: 9, fontWeight: 800, color: '#64748B', letterSpacing: '0.1em', marginBottom: 6 }}>{s.l}</div>
                        <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>{s.v}</div>
                    </div>
                ))}
            </div>

            {/* Strategic Classification Box */}
            {profile && (
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginBottom: 32 }}>
                    <div style={{ padding: 16, border: `1px solid ${tc}30`, background: tc + '06', borderLeft: `4px solid ${tc}`, borderRadius: '0 4px 4px 0' }}>
                        <div style={{ fontSize: 9, fontWeight: 800, color: tc, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>
                            Tier {tier} — {profile.tier_label}
                        </div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: '#000', marginBottom: 6 }}>{profile.archetype_label}</div>
                        <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.5 }}>{profile.environment_summary}</div>
                        {profile.archetype_strategic_implication && (
                            <div style={{ fontSize: 11, color: '#000', marginTop: 8, padding: '8px 10px', background: '#FFFFFF', borderRadius: 4, fontWeight: 600, lineHeight: 1.4, border: '1px solid #E2E8F0' }}>
                                ⚡ {profile.archetype_strategic_implication}
                            </div>
                        )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ padding: 12, border: `1px solid ${tc}30`, borderRadius: 4, textAlign: 'center' }}>
                            <div style={{ fontSize: 28, fontWeight: 900, color: tc, lineHeight: 1 }}>{profile.fit_score}%</div>
                            <div style={{ fontSize: 9, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', marginTop: 4 }}>Fit Score</div>
                        </div>
                        <div style={{ padding: 12, border: '1px solid #E2E8F0', borderRadius: 4, textAlign: 'center' }}>
                            <div style={{ fontSize: 28, fontWeight: 900, color: profile.confidence_score >= 70 ? '#059669' : profile.confidence_score >= 45 ? '#D97706' : '#DC2626', lineHeight: 1 }}>{profile.confidence_score}</div>
                            <div style={{ fontSize: 9, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', marginTop: 4 }}>Confidence</div>
                        </div>
                    </div>
                </div>
            )}

            {/* Content Sections */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, marginBottom: 40 }}>
                
                {/* Left Column: Demographics */}
                <div>
                    <h2 style={{ fontSize: 14, fontWeight: 900, borderBottom: '1px solid #E2E8F0', paddingBottom: 8, marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                        Macro Demographic Context
                    </h2>
                    <p style={{ fontSize: 13, color: '#334155', margin: '0 0 16px 0', lineHeight: 1.6 }}>
                        {country.demographics?.education_note || 'General educational framework indicates varying levels of STEM exposure.'}
                    </p>
                    
                    <h3 style={{ fontSize: 11, fontWeight: 800, color: '#000', textTransform: 'uppercase', marginBottom: 8, marginTop: 24, letterSpacing: '0.05em' }}>Institutional Trust</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <div style={{ background: '#000', color: '#FFF', padding: '4px 8px', fontSize: 10, fontWeight: 800, textTransform: 'uppercase' }}>{country.trust?.science_trust || 'Unknown'}</div>
                        <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>Baseline Trust in Science</span>
                    </div>
                    <p style={{ fontSize: 13, color: '#334155', margin: 0 }}>{country.trust?.note || 'Standard communications protocol recommended.'}</p>
                </div>

                {/* Right Column: Space & Media */}
                <div>
                    <h2 style={{ fontSize: 14, fontWeight: 900, borderBottom: '1px solid #E2E8F0', paddingBottom: 8, marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                        Ecosystem & Media Reality
                    </h2>
                    
                    <h3 style={{ fontSize: 11, fontWeight: 800, color: '#000', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>Space Capability</h3>
                    <p style={{ fontSize: 13, color: '#334155', margin: '0 0 16px 0' }}>{country.space_capability?.note || 'Nascent satellite and exploratory infrastructure.'}</p>

                    <h3 style={{ fontSize: 11, fontWeight: 800, color: '#000', textTransform: 'uppercase', marginBottom: 8, marginTop: 24, letterSpacing: '0.05em' }}>Media Access Matrix</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                        {['short_video','broadcast_tv','social_media','radio'].map(k => {
                            const val = d.channel_suitability ? (d.channel_suitability as any)[k] : 'medium';
                            const isTop = val === 'high';
                            return (
                                <div key={k} style={{ background: isTop ? '#F1F5F9' : '#FFFFFF', border: '1px solid #E2E8F0', padding: '6px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: 9, textTransform: 'uppercase', color: '#64748B', fontWeight: 800 }}>{k.replace(/_/g, ' ')}</span>
                                    <span style={{ fontSize: 10, fontWeight: isTop ? 800 : 600, color: isTop ? '#059669' : '#000' }}>{val || 'medium'}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* PAGE 1 FOOTER */}
            <div style={{ padding: '24px 0 0', display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.1em', borderTop: '1px solid #E2E8F0', marginTop: 40 }}>
                <div>ROADMAP PROJECT INTELLIGENCE TOOL — PAGE 1</div>
                <div>{new Date().toISOString().split('T')[0]} — {name} Dossier</div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════════
                PAGE 2: COMMUNICATION ENVIRONMENT
                ═══════════════════════════════════════════════════════════════════ */}
            <div style={{ pageBreakBefore: 'always', paddingTop: 24 }}>
                
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #000000', paddingBottom: 16, marginBottom: 24 }}>
                    <div>
                        <h1 style={{ fontSize: 24, fontWeight: 900, margin: '0 0 2px', letterSpacing: '-0.02em', lineHeight: 1 }}>{name}</h1>
                        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#64748B' }}>
                            Communication Environment
                        </div>
                    </div>
                    {profile && (
                        <div style={{ display: 'flex', gap: 12 }}>
                            <div style={{ padding: '4px 10px', border: `1px solid ${tc}`, borderRadius: 3 }}>
                                <span style={{ fontSize: 9, fontWeight: 800, color: tc }}>TIER {tier}</span>
                            </div>
                            <div style={{ padding: '4px 10px', border: '1px solid #E2E8F0', borderRadius: 3 }}>
                                <span style={{ fontSize: 9, fontWeight: 800, color: '#64748B' }}>CONFIDENCE {profile.confidence_score}/100</span>
                            </div>
                        </div>
                    )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 32 }}>
                    {/* Left: Communication Environment */}
                    <div>
                        <h2 style={{ fontSize: 14, fontWeight: 900, borderBottom: '1px solid #000', paddingBottom: 8, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                            Communication Environment
                        </h2>
                        {profile && (
                            <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.6, marginBottom: 16 }}>
                                {profile.environment_summary}
                            </div>
                        )}

                        <h3 style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>Channel Suitability</h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 12 }}>
                            {profile?.strategy.primary_channels.map((ch, i) => (
                                <span key={i} style={{ fontSize: 10, fontWeight: 700, padding: '3px 8px', background: '#05966910', border: '1px solid #05966930', borderRadius: 3, color: '#000' }}>{ch}</span>
                            ))}
                        </div>

                        <h3 style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', marginBottom: 8, marginTop: 24, letterSpacing: '0.05em' }}>Trust Profile</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 16 }}>
                            {[{ l: 'State Trust', v: d.trust?.institutional_trust }, { l: 'Science Trust', v: d.trust?.science_trust }, { l: 'Media Trust', v: d.trust?.media_trust }].map((item, i) => (
                                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #E2E8F0' }}>
                                    <span style={{ fontSize: 10, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>{item.l}</span>
                                    <span style={{ fontSize: 11, fontWeight: 600, color: '#000', textTransform: 'capitalize' }}>{item.v || 'Unknown'}</span>
                                </div>
                            ))}
                        </div>

                        {/* Media Access Matrix */}
                        <h3 style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', marginBottom: 8, marginTop: 24, letterSpacing: '0.05em' }}>Media Access Matrix</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                            {['short_video','broadcast_tv','social_media','radio'].map(k => {
                                const val = d.channel_suitability ? (d.channel_suitability as any)[k] : 'medium';
                                const isTop = val === 'high';
                                return (
                                    <div key={k} style={{ background: isTop ? '#F1F5F9' : '#FFFFFF', border: '1px solid #E2E8F0', padding: '6px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: 9, textTransform: 'uppercase', color: '#64748B', fontWeight: 800 }}>{k.replace(/_/g, ' ')}</span>
                                        <span style={{ fontSize: 10, fontWeight: isTop ? 800 : 600, color: isTop ? '#059669' : '#000' }}>{val || 'medium'}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right: Risks & Opportunities */}
                    <div>
                        <h2 style={{ fontSize: 14, fontWeight: 900, borderBottom: '1px solid #DC2626', paddingBottom: 8, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#DC2626' }}>
                            Communication Frictions
                        </h2>
                        {profile && profile.strategy.risk_notes.length > 0 ? (
                            <div style={{ border: '1px solid #DC2626', padding: 12, background: '#FEF2F2', marginBottom: 16 }}>
                                <ul style={{ paddingLeft: 16, fontSize: 11, color: '#991B1B', margin: 0, lineHeight: 1.6 }}>
                                    {profile.strategy.risk_notes.slice(0, 4).map((r, i) => (
                                        <li key={i} style={{ marginBottom: 4 }}>{r}</li>
                                    ))}
                                </ul>
                            </div>
                        ) : (
                            <div style={{ fontSize: 12, color: '#059669', fontWeight: 700, marginBottom: 16 }}>✓ Low systemic friction expected.</div>
                        )}

                        {profile && profile.strategy.opportunity_notes.length > 0 && (
                            <>
                                <h3 style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em', color: '#059669' }}>Communication Opportunities</h3>
                                <div style={{ border: '1px solid #059669', padding: 12, background: '#F0FDF4', marginBottom: 16 }}>
                                    <ul style={{ paddingLeft: 16, fontSize: 11, color: '#14532D', margin: 0, lineHeight: 1.6 }}>
                                        {profile.strategy.opportunity_notes.slice(0, 4).map((o, i) => (
                                            <li key={i} style={{ marginBottom: 4 }}>{o}</li>
                                        ))}
                                    </ul>
                                </div>
                            </>
                        )}

                        {/* Confidence */}
                        <div style={{ marginTop: 16, padding: 12, background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 4 }}>
                            <div style={{ fontSize: 9, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Confidence Note</div>
                            <div style={{ fontSize: 10, color: '#475569', lineHeight: 1.5 }}>
                                {profile ? (
                                    <>Classification confidence: <strong>{profile.confidence_score}/100</strong>.{' '}
                                    {profile.confidence_score >= 70
                                        ? 'Data coverage is strong.'
                                        : profile.confidence_score >= 45
                                            ? 'Moderate data coverage. Some dimensions may require local validation.'
                                            : 'Low data coverage. Local validation is essential.'}
                                    </>
                                ) : 'Profile not available for this country.'}
                            </div>
                        </div>

                        {/* Strategy CTA */}
                        <div style={{ marginTop: 24, padding: 16, border: '2px solid #0369a1', borderRadius: 4, textAlign: 'center' }}>
                            <div style={{ fontSize: 10, fontWeight: 800, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                                Personalized Strategy Available
                            </div>
                            <div style={{ fontSize: 11, color: '#475569', marginTop: 4, lineHeight: 1.4 }}>
                                Generate a tailored 15-year communication roadmap via the <strong>ROADMAP STRATEGY</strong> tool.
                            </div>
                        </div>
                    </div>
                </div>

                {/* PAGE 2 FOOTER */}
                <div style={{ padding: '24px 0 0', display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.1em', borderTop: '1px solid #E2E8F0', marginTop: 40 }}>
                    <div>ROADMAP PROJECT INTELLIGENCE TOOL — PAGE 2</div>
                    <div>{new Date().toISOString().split('T')[0]} — {name} Communication Environment</div>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════════
                PAGE 3: TEMPORAL & STAKEHOLDER DIRECTORY
                ═══════════════════════════════════════════════════════════════ */}
            <div style={{ pageBreakBefore: 'always', paddingTop: 24 }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #000000', paddingBottom: 16, marginBottom: 16 }}>
                    <div>
                        <h1 style={{ fontSize: 24, fontWeight: 900, margin: '0 0 2px', letterSpacing: '-0.02em', lineHeight: 1 }}>{name}</h1>
                        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#64748B' }}>
                            Temporal Trajectories & Stakeholder Map
                        </div>
                    </div>
                </div>

                {/* Trend Chart */}
                {(() => {
                    const trendData = getRealTemporalHistory(iso3);
                    if (trendData.length > 0) {
                        return (
                            <div style={{ marginTop: 24 }}>
                                <h2 style={{ fontSize: 14, fontWeight: 900, borderBottom: '1px solid #000', paddingBottom: 8, marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                                    Geoeconomic Trajectory (2013-2023)
                                </h2>
                                <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                                    <LineChart width={680} height={180} data={trendData} margin={{ top: 5, right: 0, left: -20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                        <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748B' }} dy={10} />
                                        <YAxis yAxisId="left" domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748B' }} />
                                        <YAxis yAxisId="right" orientation="right" domain={['dataMin - 2', 'dataMax + 2']} axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748B' }} />
                                        <Line isAnimationActive={false} yAxisId="left" type="monotone" name="Internet Users %" dataKey="internet" stroke="#4F46E5" strokeWidth={2} dot={false} />
                                        <Line isAnimationActive={false} yAxisId="left" type="monotone" name="Urbanization %" dataKey="urban" stroke="#10B981" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                                        <Line isAnimationActive={false} yAxisId="right" type="monotone" name="Life Expectancy" dataKey="life" stroke="#F59E0B" strokeWidth={1.5} dot={false} />
                                    </LineChart>
                                </div>
                                <div style={{ display: 'flex', gap: 16, marginTop: 8, justifyContent: 'center' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 6, height: 6, borderRadius: 1, background: '#4F46E5' }}/> <span style={{ fontSize: 9, color: '#64748B', fontWeight: 600 }}>Internet %</span></div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 6, height: 6, borderRadius: 1, background: '#10B981' }}/> <span style={{ fontSize: 9, color: '#64748B', fontWeight: 600 }}>Urbanization %</span></div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 6, height: 6, borderRadius: 1, background: '#F59E0B' }}/> <span style={{ fontSize: 9, color: '#64748B', fontWeight: 600 }}>Life Expectancy</span></div>
                                </div>
                            </div>
                        );
                    }
                    return null;
                })()}

                <div style={{ marginTop: 40, borderTop: '3px solid #000000', paddingTop: 24, marginBottom: 24 }}>
                    <h2 style={{ fontSize: 16, fontWeight: 900, margin: '0 0 2px', letterSpacing: '-0.02em', lineHeight: 1, textTransform: 'uppercase' }}>
                        Stakeholder Map
                    </h2>
                </div>

                {/* Stakeholder Landscape */}
                {(() => {
                    const sp = getStakeholderProfile(iso3);
                    if (!sp) return null;
                    const { archetype, actors } = sp;
                    const tierColor: Record<number, string> = { 1: '#4F46E5', 2: '#0891B2', 3: '#D97706', 4: '#DC2626' };
                    const primaryActors = actors.filter(a => a.relevance === 'primary');
                    return (
                        <div style={{ marginTop: 0 }}>
                            <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                                <div style={{ flex: 1, padding: 12, border: `1px solid ${tierColor[archetype.tier]}30`, background: tierColor[archetype.tier] + '06', borderRadius: 4 }}>
                                    <div style={{ fontSize: 9, fontWeight: 800, color: tierColor[archetype.tier], textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Tier {archetype.tier} — {archetype.tier_label}</div>
                                    <div style={{ fontSize: 11, color: '#334155' }}>GNI {archetype.gni_bracket} · Cohort {archetype.dominant_cohort} ({COHORT_LABELS[archetype.dominant_cohort].label})</div>
                                </div>
                                <div style={{ flex: 1, padding: 12, border: '1px solid #E2E8F0', borderRadius: 4 }}>
                                    <div style={{ fontSize: 9, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Public Stance Distribution</div>
                                    <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 4 }}>
                                        <div style={{ width: `${archetype.skm_distribution.opponents_pct}%`, background: '#EF4444' }} />
                                        <div style={{ width: `${archetype.skm_distribution.neutral_pct}%`, background: '#94A3B8' }} />
                                        <div style={{ width: `${archetype.skm_distribution.supporters_pct}%`, background: '#22C55E' }} />
                                    </div>
                                    <div style={{ fontSize: 9, color: '#64748B' }}>{archetype.skm_distribution.opponents_pct}% opposed · {archetype.skm_distribution.neutral_pct}% neutral · {archetype.skm_distribution.supporters_pct}% supportive</div>
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                {primaryActors.map((actor, i) => (
                                    <div key={i} style={{ padding: '8px 10px', border: '1px solid #E2E8F0', borderLeft: '3px solid #0F172A', borderRadius: 4 }}>
                                        <div style={{ fontSize: 11, fontWeight: 700, color: '#000' }}>{actor.name}</div>
                                        <div style={{ fontSize: 9, color: '#64748B', marginTop: 2 }}>{actor.type.replace(/_/g, ' ')} · Phase {actor.engagement_phase}{actor.skm_box_primary ? ` · ${SKM_BOX_LABELS[actor.skm_box_primary]?.name}` : ''}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })()}

                {/* PAGE 3 FOOTER */}
                <div style={{ padding: '24px 0 0', display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.1em', borderTop: '1px solid #E2E8F0', marginTop: 40 }}>
                    <div>ROADMAP PROJECT INTELLIGENCE TOOL — PAGE 3</div>
                    <div>{new Date().toISOString().split('T')[0]} — {name} Temporal & Directory</div>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════════
                PAGE 4: EVIDENCE ANNEX (moved from old Page 2)
                ═══════════════════════════════════════════════════════════════ */}
            <div style={{ pageBreakBefore: 'always', paddingTop: 24 }}>
                
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #000000', paddingBottom: 16, marginBottom: 32 }}>
                    <div>
                        <h1 style={{ fontSize: 24, fontWeight: 900, margin: '0 0 2px', letterSpacing: '-0.02em', lineHeight: 1 }}>{name}</h1>
                        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#64748B' }}>
                            Evidence Annex
                        </div>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>
                    {/* Left Column: Societal Structure */}
                    <div>
                        <h2 style={{ fontSize: 14, fontWeight: 900, borderBottom: '1px solid #000', paddingBottom: 8, marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                            Societal & Linguistic Structure
                        </h2>
                        
                        <h3 style={{ fontSize: 11, fontWeight: 800, color: '#000', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>Language Map</h3>
                        <p style={{ fontSize: 13, color: '#334155', margin: '0 0 12px 0' }}><strong>Official:</strong> {d.languages?.official?.join(', ') || 'Not specified'}</p>
                        <p style={{ fontSize: 13, color: '#334155', margin: '0 0 16px 0', lineHeight: 1.5 }}>{d.languages?.diversity_note || 'Standard linguistic framework.'}</p>
                        
                        <h3 style={{ fontSize: 11, fontWeight: 800, color: '#000', textTransform: 'uppercase', marginBottom: 8, marginTop: 24, letterSpacing: '0.05em' }}>Communities & Minorities</h3>
                        <p style={{ fontSize: 13, color: '#334155', margin: '0 0 16px 0', lineHeight: 1.5, fontStyle: 'italic' }}>
                            {d.communities?.summary || 'Community framework generally follows regional standards without major friction.'}
                        </p>
                        {d.communities?.minorities_note && <p style={{ fontSize: 13, color: '#334155', margin: '0 0 8px 0', lineHeight: 1.5 }}>• {d.communities.minorities_note}</p>}
                        {d.communities?.indigenous_note && <p style={{ fontSize: 13, color: '#334155', margin: '0 0 16px 0', lineHeight: 1.5 }}>• {d.communities.indigenous_note}</p>}
                    </div>

                    {/* Right Column: Space Deep Dive */}
                    <div>
                        <h2 style={{ fontSize: 14, fontWeight: 900, borderBottom: '1px solid #000', paddingBottom: 8, marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                            Space Sector & Culture
                        </h2>
                        
                        <h3 style={{ fontSize: 11, fontWeight: 800, color: '#000', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>Historical & Cultural Context</h3>
                        <p style={{ fontSize: 13, color: '#334155', margin: '0 0 16px 0', lineHeight: 1.5 }}>
                            {d.space_culture?.summary || 'Standard aerospace operational footprint without extensive historical legacy.'}
                        </p>
                        {d.space_culture?.cultural_note && (
                            <p style={{ fontSize: 13, color: '#334155', margin: '0 0 16px 0', lineHeight: 1.5, background: '#F8FAFC', padding: 12, borderLeft: '2px solid #CBD5E1' }}>
                                {d.space_culture.cultural_note}
                            </p>
                        )}

                        <h3 style={{ fontSize: 11, fontWeight: 800, color: '#000', textTransform: 'uppercase', marginBottom: 8, marginTop: 24, letterSpacing: '0.05em' }}>Technical Maturity</h3>
                        <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13, color: '#334155', lineHeight: 1.6 }}>
                            {d.space_capability?.agency_name && <li><strong>Agency:</strong> {d.space_capability.agency_name}</li>}
                            {d.space_capability?.satellite_user && <li>Active user of civilian/Earth-observation satellites.</li>}
                            {d.space_capability?.key_missions?.map((m: string, i: number) => <li key={i}>{m}</li>)}
                        </ul>
                    </div>
                </div>

                {/* Extended Risk Matrix */}
                {d.risks?.key_risks && d.risks.key_risks.length > 0 && (
                    <div style={{ marginTop: 40 }}>
                        <h2 style={{ fontSize: 14, fontWeight: 900, borderBottom: '1px solid #000', paddingBottom: 8, marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#DC2626' }}>
                            Comprehensive Threat Vector
                        </h2>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                            <div>
                                <h3 style={{ fontSize: 11, fontWeight: 800, color: '#991B1B', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>Identified Systemic Risks</h3>
                                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13, color: '#475569', lineHeight: 1.6 }}>
                                    {d.risks.key_risks.map((r: string, i: number) => <li key={i}>{r}</li>)}
                                </ul>
                            </div>
                            <div>
                                <h3 style={{ fontSize: 11, fontWeight: 800, color: '#B45309', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>Required Local Validation</h3>
                                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13, color: '#475569', lineHeight: 1.6 }}>
                                    {d.risks.local_validation_needed?.map((v: string, i: number) => <li key={i}>{v}</li>)}
                                </ul>
                            </div>
                        </div>
                    </div>
                )}

                {/* Rationale from Classifier */}
                {profile?.rationale && profile.rationale.length > 0 && (
                    <div style={{ marginTop: 32 }}>
                        <h2 style={{ fontSize: 14, fontWeight: 900, borderBottom: '1px solid #000', paddingBottom: 8, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                            Classification Rationale
                        </h2>
                        {profile.rationale.map((r, i) => (
                            <div key={i} style={{ fontSize: 12, color: '#475569', lineHeight: 1.6, marginBottom: 6, paddingLeft: 12, borderLeft: '2px solid #E2E8F0' }}>
                                {r}
                            </div>
                        ))}
                    </div>
                )}
                
                {/* PAGE 4 FOOTER */}
                <div style={{ padding: '24px 0 0', display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.1em', borderTop: '1px solid #E2E8F0', marginTop: 40 }}>
                    <div>ROADMAP PROJECT INTELLIGENCE TOOL — PAGE 4</div>
                    <div>{new Date().toISOString().split('T')[0]} — {name} Evidence Annex</div>
                </div>
            </div>
            
            <style>{`
                .print-page { position: relative; box-sizing: border-box; }
            `}</style>
        </div>
    );
}
