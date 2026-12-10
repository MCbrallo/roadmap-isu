"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { resolveCountryDossier, ALL_PROFILES } from "@/lib/dossierResolver";
import { getAllCountriesByRegion, resolveByNumeric } from "@/lib/countryRegistry";
import { X, Activity, Wifi, ShieldCheck, Database, Radio, ChevronDown, Users, Globe, Newspaper, Smartphone, BookOpen } from "lucide-react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from "recharts";
import T from "./T";

interface Props {
    initialBaseIso?: string;
    onClose: () => void;
}

const REGION_ICONS: Record<string, string> = {
    'Europe': '🇪🇺', 'Asia': '🌏', 'North America': '🌎', 'Latin America': '🌎',
    'Africa': '🌍', 'Middle East': '🕌', 'Oceania': '🌊', 'Central Asia': '🏔️', 'Caribbean': '🏝️',
};

export default function CountryComparisonOverlay({ initialBaseIso, onClose }: Props) {
    const [baseIso, setBaseIso] = useState<string | null>(initialBaseIso || null);
    const [compareIso, setCompareIso] = useState<string | null>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => { setMounted(true); }, []);

    // Get all countries that have dossier profiles, grouped by continent
    const profileKeys = useMemo(() => new Set(Object.keys(ALL_PROFILES)), []);
    const countriesByRegion = useMemo(() => getAllCountriesByRegion(profileKeys), [profileKeys]);

    if (!mounted) return null;

    const base = baseIso ? resolveCountryDossier(baseIso) : null;
    const comp = compareIso ? resolveCountryDossier(compareIso) : null;

    const baseName = resolveByNumeric(baseIso || "")?.name || "Base Region";
    const compName = resolveByNumeric(compareIso || "")?.name || "Target Region";

    const mapScore = (score?: string) => {
        if (!score) return 0;
        if (score === 'high') return 3;
        if (score === 'medium') return 2;
        if (score === 'low') return 1;
        return 0;
    };

    const radarData = (base && comp) ? [
        { subject: 'Short Video', Base: mapScore(base.channel_suitability?.short_video), Target: mapScore(comp.channel_suitability?.short_video), fullMark: 3 },
        { subject: 'Broadcast TV', Base: mapScore(base.channel_suitability?.broadcast_tv), Target: mapScore(comp.channel_suitability?.broadcast_tv), fullMark: 3 },
        { subject: 'Radio', Base: mapScore(base.channel_suitability?.radio), Target: mapScore(comp.channel_suitability?.radio), fullMark: 3 },
        { subject: 'Social Media', Base: mapScore(base.channel_suitability?.social_media), Target: mapScore(comp.channel_suitability?.social_media), fullMark: 3 },
        { subject: 'School/Univ', Base: mapScore(base.channel_suitability?.school_university), Target: mapScore(comp.channel_suitability?.school_university), fullMark: 3 },
        { subject: 'Policy Brief', Base: mapScore(base.channel_suitability?.policy_briefing), Target: mapScore(comp.channel_suitability?.policy_briefing), fullMark: 3 },
        { subject: 'Community Led', Base: mapScore(base.channel_suitability?.community_led), Target: mapScore(comp.channel_suitability?.community_led), fullMark: 3 },
        { subject: 'Print/Offline', Base: mapScore(base.channel_suitability?.print_offline), Target: mapScore(comp.channel_suitability?.print_offline), fullMark: 3 },
    ] : [];

    const StatRow = ({ label, val1, val2, highlightText = false }: any) => (
        <div className="flex items-center py-3 md:py-4 border-b border-neutral-100/50 hover:bg-neutral-50/30 transition-colors">
            <div className="w-[42%] md:w-[40%] pr-2 md:pr-6 text-right font-sans text-[13px] md:text-[15px] font-semibold text-ink break-words">
                {highlightText ? <span className="text-[#2563EB] capitalize"><T>{val1 || 'N/A'}</T></span> : <span className="capitalize"><T>{val1 || 'N/A'}</T></span>}
            </div>
            <div className="w-[16%] md:w-[20%] flex flex-col items-center justify-center opacity-50 mix-blend-multiply">
                <span className="text-[8px] md:text-[9px] uppercase tracking-widest text-neutral-500 font-bold text-center leading-tight"><T>{label}</T></span>
            </div>
            <div className="w-[42%] md:w-[40%] pl-2 md:pl-6 text-left font-sans text-[13px] md:text-[15px] font-semibold text-ink break-words">
                {highlightText ? <span className="text-[#0F766E] capitalize"><T>{val2 || 'N/A'}</T></span> : <span className="capitalize"><T>{val2 || 'N/A'}</T></span>}
            </div>
        </div>
    );

    const NumericStatRow = ({ label, raw1, raw2, isPct = false, suffix = '' }: any) => {
        const num1 = Number(raw1) || 0;
        const num2 = Number(raw2) || 0;
        const winner1 = num1 > num2;
        const winner2 = num2 > num1;
        const max = Math.max(num1, num2) || 1;
        const pct1 = Math.min(100, Math.max(0, (num1 / max) * 100));
        const pct2 = Math.min(100, Math.max(0, (num2 / max) * 100));

        const format = (n: number) => {
            if (n === 0) return '—';
            if (isPct) return `${Math.round(n * 10) / 10}%`;
            if (n >= 1000000) return `${(n/1000000).toFixed(1)}M`;
            if (n >= 1000) return `${Math.round(n/1000)}K`;
            return n.toString() + suffix;
        };

        return (
            <div className="flex flex-col py-2 md:py-3 border-b border-neutral-100/50 hover:bg-neutral-50/30 transition-colors gap-1 md:gap-2">
                <div className="flex items-center">
                    <div className="w-[42%] md:w-[40%] pr-2 md:pr-6 text-right flex flex-col items-end justify-center">
                        <span className={`font-sans text-[13px] md:text-[15px] font-bold ${winner1 ? 'text-[#059669]' : 'text-neutral-500'}`}>
                            {format(num1)}
                        </span>
                    </div>
                    <div className="w-[16%] md:w-[20%] flex flex-col items-center justify-center opacity-50 mix-blend-multiply flex-shrink-0">
                        <span className="text-[8px] md:text-[9px] uppercase tracking-widest text-neutral-500 font-bold text-center leading-tight"><T>{label}</T></span>
                    </div>
                    <div className="w-[42%] md:w-[40%] pl-2 md:pl-6 text-left flex flex-col items-start justify-center">
                        <span className={`font-sans text-[13px] md:text-[15px] font-bold ${winner2 ? 'text-[#059669]' : 'text-neutral-500'}`}>
                            {format(num2)}
                        </span>
                    </div>
                </div>
                <div className="flex items-center w-full px-1 md:px-2 gap-2 md:gap-4 opacity-80">
                    <div className="flex-1 flex justify-end">
                        <div className="h-1 bg-neutral-100 rounded-full overflow-hidden flex justify-end" style={{ width: '70%' }}>
                            <div className={`h-full rounded-full transition-all duration-1000 ${winner1 ? 'bg-[#059669]' : 'bg-neutral-300'}`} style={{ width: `${pct1}%` }} />
                        </div>
                    </div>
                    <div className="w-[16%] md:w-[20%] flex-shrink-0" />
                    <div className="flex-1 flex justify-start">
                        <div className="h-1 bg-neutral-100 rounded-full overflow-hidden flex justify-start" style={{ width: '70%' }}>
                            <div className={`h-full rounded-full transition-all duration-1000 ${winner2 ? 'bg-[#059669]' : 'bg-neutral-300'}`} style={{ width: `${pct2}%` }} />
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const generateSynthesis = () => {
        if (!base || !comp) return null;
        const bName = resolveByNumeric(baseIso || "")?.name || "The first region";
        const cName = resolveByNumeric(compareIso || "")?.name || "the second region";
        
        let statements = [];

        const bPop = base.population?.total || 0;
        const cPop = comp.population?.total || 0;
        if (bPop > 0 && cPop > 0) {
            if (bPop > cPop * 1.5) statements.push(`${bName} maintains a significantly larger demographic footprint.`);
            else if (cPop > bPop * 1.5) statements.push(`${cName} represents a significantly larger demographic environment.`);
            else if (bPop > cPop) statements.push(`${bName} holds a slight operational volume advantage relative to population scale.`);
            else statements.push(`${cName} possesses a slightly expanded population base.`);
        }

        const bInt = base.internet?.users_pct || 0;
        const cInt = comp.internet?.users_pct || 0;
        if (bInt > cInt + 10) statements.push(`Its digital penetration is markedly superior (${Math.round(bInt)}% vs ${Math.round(cInt)}%), enabling high-fidelity cyber and advanced social media operations.`);
        else if (cInt > bInt + 10) statements.push(`However, ${cName} holds a distinct superiority in internet access, making it highly susceptible to active digital strategies.`);
        else statements.push(`Both zones exhibit analogous digital readiness paradigms.`);

        const bTier = base.space_capability?.capability_tier || "";
        const cTier = comp.space_capability?.capability_tier || "";
        if (bTier !== cTier && bTier && cTier) {
            const bR = parseInt(bTier.replace('Tier_', '')) || 3;
            const cR = parseInt(cTier.replace('Tier_', '')) || 3;
            if (bR < cR) statements.push(`${bName} operates at a higher structural space capability level, providing deeper infrastructural resilience against orbital disruptions.`);
            else statements.push(`${cName} operates at a higher infrastructural space capability level, demanding advanced asymmetrical strategies.`);
        }

        // Press freedom
        const bPF = base.communication_environment?.press_freedom_tier || "";
        const cPF = comp.communication_environment?.press_freedom_tier || "";
        if (bPF && cPF && bPF !== cPF) {
            statements.push(`Media environments diverge: ${bName} is rated "${bPF}" while ${cName} is "${cPF}" in press freedom.`);
        }

        return statements.join(" ");
    };

    // Country select with continent-grouped optgroups
    const CountrySelect = ({ value, onChange, label }: any) => (
        <div className="relative w-full max-w-xs mx-auto">
            <label className="block text-[10px] font-bold text-white/50 uppercase tracking-widest mb-1">{label}</label>
            <div className="relative">
                <select 
                    value={value || ""} 
                    onChange={e => onChange(e.target.value)}
                    className="w-full appearance-none bg-white/10 border border-white/20 text-white font-serif text-lg py-2 pl-4 pr-10 rounded-xl outline-none focus:border-[#2563EB] focus:bg-white/20 transition-all cursor-pointer backdrop-blur-md"
                >
                    <option value="" disabled className="text-neutral-500">Select Country...</option>
                    {Object.entries(countriesByRegion).map(([region, countries]) => {
                        if (countries.length === 0) return null;
                        return (
                            <optgroup key={region} label={`${REGION_ICONS[region] || '🌐'} ${region} (${countries.length})`}>
                                {countries.map(c => (
                                    <option key={c.iso3} value={c.iso3} className="text-ink">{c.name}</option>
                                ))}
                            </optgroup>
                        );
                    })}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/50">
                    <ChevronDown className="w-4 h-4" />
                </div>
            </div>
        </div>
    );

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 animate-in fade-in zoom-in-95 duration-300 pointer-events-auto">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-ink/40 backdrop-blur-md"
                onClick={onClose}
            />

            {/* Modal */}
            <div 
                className="relative w-full max-w-6xl max-h-[90vh] bg-[#F6F8FC] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-white/20 pointer-events-auto"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="relative shrink-0 pt-4 md:pt-8 pb-4 md:pb-6 bg-ink flex flex-col items-center justify-center">
                    <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 20% 150%, #2563EB 0%, transparent 50%), radial-gradient(circle at 80% -50%, #0F766E 0%, transparent 50%)' }} />
                    
                    <button onClick={onClose} className="absolute top-3 md:top-6 right-3 md:right-6 text-white/50 hover:text-white bg-white/10 hover:bg-white/20 transition-all rounded-full p-1.5 md:p-2 z-20">
                        <span style={{fontSize:16}}>✕</span>
                    </button>

                    <div className="absolute top-3 md:top-6 left-4 md:left-8">
                        <span className="font-sans text-[9px] md:text-[10px] text-[#2563EB] font-bold tracking-[0.2em] uppercase"><T>Comparative Analysis Mode</T></span>
                    </div>

                    <div className="w-full flex flex-col md:flex-row items-center justify-center px-4 md:px-8 z-10 gap-3 md:gap-8 mt-6 md:mt-4">
                        <div className="w-full md:w-2/5 flex justify-center md:justify-end">
                            <CountrySelect value={baseIso} onChange={setBaseIso} label="Country 1" />
                        </div>
                        <span className="md:hidden font-serif italic text-white/40 text-sm">vs</span>
                        <div className="hidden md:flex w-1/5 justify-center pb-3">
                            <div className="w-px h-8 bg-white/20 mx-2" />
                            <span className="font-serif italic text-white/40 text-lg px-2">vs</span>
                            <div className="w-px h-8 bg-white/20 mx-2" />
                        </div>
                        <div className="w-full md:w-2/5 flex justify-center md:justify-start">
                            <CountrySelect value={compareIso} onChange={setCompareIso} label="Country 2" />
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto w-full relative">
                    {(!base || !comp) ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 opacity-50">
                            <Activity className="w-12 h-12 text-neutral-300 mb-4 animate-pulse" />
                            <h3 className="font-serif text-xl text-ink"><T>Select two countries to compare</T></h3>
                            <p className="font-sans text-sm text-neutral-400 mt-2 max-w-md"><T>Choose from over 200 countries across all continents. The dropdown is organised by region for easy browsing.</T></p>
                        </div>
                    ) : (
                        <>
                        <div className="p-4 md:p-8 flex flex-col lg:flex-row gap-4 md:gap-8">
                            
                            {/* LEFT COLUMN: Data Stats */}
                            <div className="flex-1 space-y-8">
                                {/* Context Sub-Header */}
                                <div className="flex items-center justify-between border-b border-neutral-200/50 pb-2 px-2 md:px-6">
                                    <div className="w-[40%] text-right font-sans text-[10px] font-bold text-[#2563EB] uppercase tracking-widest truncate">{baseName}</div>
                                    <div className="w-[20%] text-center font-sans text-[8px] font-bold text-neutral-400 uppercase tracking-widest">VS</div>
                                    <div className="w-[40%] text-left font-sans text-[10px] font-bold text-[#0F766E] uppercase tracking-widest truncate">{compName}</div>
                                </div>

                                <div>
                                    <h3 className="font-sans text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-4 flex items-center gap-2 pr-4 border-b border-neutral-200/50 pb-2"><T>Core Capabilities</T></h3>
                                    <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm px-3 md:px-6 py-2">
                                        <StatRow label="Space Tier" val1={base?.space_capability?.capability_tier?.split('_').slice(1).join(' ') || "None"} val2={comp?.space_capability?.capability_tier?.split('_').slice(1).join(' ') || "None"} highlightText />
                                        <StatRow label="Data Profile" val1={base?._is_specific ? "Rich Dossier" : "Inferred Proxy"} val2={comp?._is_specific ? "Rich Dossier" : "Inferred Proxy"} />
                                    </div>
                                </div>

                                <div>
                                    <h3 className="font-sans text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-4 flex items-center gap-2 pr-4 border-b border-neutral-200/50 pb-2"><T>Audience Environment</T></h3>
                                    <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm px-3 md:px-6 py-2 pb-4">
                                        <NumericStatRow label="Internet Access" raw1={base?.internet?.users_pct || 0} raw2={comp?.internet?.users_pct || 0} isPct />
                                        <StatRow label="Science Trust" val1={base?.trust?.science_trust || "Unknown"} val2={comp?.trust?.science_trust || "Unknown"} />
                                        <StatRow label="Internet Freedom" val1={base?.communication_environment?.internet_freedom?.replace(/_/g, ' ') || 'Unknown'} val2={comp?.communication_environment?.internet_freedom?.replace(/_/g, ' ') || 'Unknown'} />
                                        <StatRow label="Press Freedom" val1={base?.communication_environment?.press_freedom_tier || 'Unknown'} val2={comp?.communication_environment?.press_freedom_tier || 'Unknown'} highlightText />
                                    </div>
                                </div>

                                <div>
                                    <h3 className="font-sans text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-4 flex items-center gap-2 pr-4 border-b border-neutral-200/50 pb-2"><T>Demographics</T></h3>
                                    <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm px-3 md:px-6 py-2 pb-4">
                                        <NumericStatRow label="Total Population" raw1={base?.population?.total || 0} raw2={comp?.population?.total || 0} />
                                        <NumericStatRow label="Urbanization" raw1={base?.population?.urbanization_pct || 0} raw2={comp?.population?.urbanization_pct || 0} isPct />
                                        <NumericStatRow label="Median Age" raw1={base?.population?.median_age || 0} raw2={comp?.population?.median_age || 0} suffix=" yr" />
                                    </div>
                                </div>

                                <div>
                                    <h3 className="font-sans text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-4 flex items-center gap-2 pr-4 border-b border-neutral-200/50 pb-2"><T>Media & Language</T></h3>
                                    <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm px-3 md:px-6 py-2 pb-4">
                                        <StatRow 
                                            label="Official Languages" 
                                            val1={base?.languages?.official?.join(', ') || 'N/A'} 
                                            val2={comp?.languages?.official?.join(', ') || 'N/A'} 
                                        />
                                        <StatRow
                                            label="Language Complexity"
                                            val1={base?.languages?.delivery_complexity?.replace(/_/g, ' ') || 'N/A'}
                                            val2={comp?.languages?.delivery_complexity?.replace(/_/g, ' ') || 'N/A'}
                                        />
                                        <NumericStatRow label="Press Freedom Score" raw1={base?.communication_environment?.press_freedom_score || 0} raw2={comp?.communication_environment?.press_freedom_score || 0} suffix="/100" />
                                    </div>
                                </div>
                            </div>
                            
                            {/* RIGHT COLUMN: Radar Chart & Top Channels */}
                            <div className="flex-1 space-y-8">
                                <div>
                                    <h3 className="font-sans text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-4 flex items-center gap-2 pr-4 border-b border-neutral-200/50 pb-2"><T>Channel Suitability Topography</T></h3>
                                    <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm p-2 md:p-4 h-[220px] md:h-[320px] relative">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                                                <PolarGrid stroke="#E8EDF6" />
                                                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'Inter' }} />
                                                <PolarRadiusAxis angle={30} domain={[0, 3]} tick={false} axisLine={false} />
                                                <Radar name={resolveByNumeric(baseIso || "")?.name || baseIso || "Base"} dataKey="Base" stroke="#2563EB" fill="#2563EB" fillOpacity={0.2} strokeWidth={2} />
                                                <Radar name={resolveByNumeric(compareIso || "")?.name || compareIso || "Target"} dataKey="Target" stroke="#0F766E" fill="#0F766E" fillOpacity={0.2} strokeWidth={2} />
                                                <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'Inter', paddingTop: 10 }} />
                                                <RechartsTooltip 
                                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
                                                    itemStyle={{ fontSize: 12, fontWeight: 500 }}
                                                    labelStyle={{ fontSize: 11, color: '#94A3B8', marginBottom: 4 }}
                                                    formatter={(val: any) => {
                                                        if (val === 3) return ['High', 'Suitability'];
                                                        if (val === 2) return ['Medium', 'Suitability'];
                                                        if (val === 1) return ['Low', 'Suitability'];
                                                        return ['Not Eval', 'Suitability'];
                                                    }}
                                                />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                <div>
                                    <h3 className="font-sans text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-4 flex items-center gap-2 pr-4 border-b border-neutral-200/50 pb-2"><T>Top Prescribed Channels</T></h3>
                                    <div className="flex flex-col md:flex-row gap-4">
                                        <div className="w-full md:w-1/2 bg-white rounded-2xl border border-[#2563EB]/30 shadow-sm p-4 text-center">
                                            <span className="block text-[9px] font-bold uppercase tracking-wider text-[#2563EB] mb-3">{baseName}</span>
                                            <div className="flex flex-col gap-2">
                                                {(base?.channel_suitability?.top_channels || []).slice(0, 3).map((ch: string, i: number) => (
                                                    <span key={i} className="text-sm font-sans font-medium text-ink bg-neutral-50 px-3 py-1.5 rounded-lg capitalize">{ch.replace(/_/g, ' ')}</span>
                                                ))}
                                                {(!base?.channel_suitability?.top_channels || base.channel_suitability.top_channels.length === 0) && (
                                                    <span className="text-neutral-400 text-sm italic py-2">No robust data</span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="w-full md:w-1/2 bg-white rounded-2xl border border-[#0F766E]/30 shadow-sm p-4 text-center">
                                            <span className="block text-[9px] font-bold uppercase tracking-wider text-[#0F766E] mb-3">{compName}</span>
                                            <div className="flex flex-col gap-2">
                                                {(comp?.channel_suitability?.top_channels || []).slice(0, 3).map((ch: string, i: number) => (
                                                    <span key={i} className="text-sm font-sans font-medium text-ink bg-neutral-50 px-3 py-1.5 rounded-lg capitalize">{ch.replace(/_/g, ' ')}</span>
                                                ))}
                                                {(!comp?.channel_suitability?.top_channels || comp.channel_suitability.top_channels.length === 0) && (
                                                    <span className="text-neutral-400 text-sm italic py-2">No robust data</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Risk & Resilience */}
                                <div>
                                    <h3 className="font-sans text-[11px] font-bold text-neutral-400 uppercase tracking-widest mb-4 flex items-center gap-2 pr-4 border-b border-neutral-200/50 pb-2"><T>Risk & Resilience</T></h3>
                                    <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm px-3 md:px-6 py-2 pb-4">
                                        <StatRow label="Institutional Trust" val1={base?.trust?.institutional_trust || 'Unknown'} val2={comp?.trust?.institutional_trust || 'Unknown'} highlightText />
                                        <StatRow label="Science Trust" val1={base?.trust?.science_trust || 'Unknown'} val2={comp?.trust?.science_trust || 'Unknown'} />
                                        <StatRow label="Media Trust" val1={base?.trust?.media_trust || 'Unknown'} val2={comp?.trust?.media_trust || 'Unknown'} />
                                    </div>
                                </div>
                            </div>

                        </div>
                        
                        {/* FULL WIDTH: Automated Analyst Synthesis */}
                        <div className="w-full bg-[#0B1220]/5 border border-ink/10 rounded-2xl p-4 md:p-6 shadow-inner mx-4 md:mx-8 mb-4 md:mb-8" style={{ width: 'calc(100% - 32px)' }}>
                            <h3 className="font-sans text-[11px] font-bold text-neutral-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                <T>Automated Analysis Synthesis</T>
                            </h3>
                            <p className="font-serif text-[15px] leading-relaxed text-ink/80 italic">
                                {generateSynthesis()}
                            </p>
                        </div>
                    </>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}
