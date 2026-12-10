import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import T from '@/components/T';
import { ACTOR_LABELS, OBJECTIVE_LABELS, type ActorType, type StrategicObjective, type AmbitionLevel, type RiskTolerance } from '@/lib/strategyComposer';

// Presets are optional one-click starting points that set the four levers the engine uses.
const PRESETS: { key: string; short: string; desc: string; values: { actorType: ActorType; objectives: StrategicObjective[]; ambition: AmbitionLevel; riskTolerance: RiskTolerance } }[] = [
    { key: 'policy', short: 'Policy', desc: 'Investment case for policymakers, with cautious framing.', values: { actorType: 'government', objectives: ['policy_support'], ambition: 'standard', riskTolerance: 'conservative' } },
    { key: 'youth', short: 'Youth', desc: 'Awareness and education for young audiences.', values: { actorType: 'ngo', objectives: ['awareness', 'education'], ambition: 'standard', riskTolerance: 'balanced' } },
    { key: 'low-trust', short: 'Low trust', desc: 'Community trust building for skeptical publics.', values: { actorType: 'ngo', objectives: ['public_trust'], ambition: 'standard', riskTolerance: 'conservative' } },
    { key: 'crisis', short: 'Crisis', desc: 'High tempo crisis communication across broadcast and social.', values: { actorType: 'space_agency', objectives: ['awareness'], ambition: 'transformational', riskTolerance: 'bold' } },
];

const AMBITIONS: { v: AmbitionLevel; l: string }[] = [
    { v: 'light', l: 'Light' },
    { v: 'standard', l: 'Standard' },
    { v: 'transformational', l: 'Maximal' },
];
const RISKS: { v: RiskTolerance; l: string }[] = [
    { v: 'conservative', l: 'Conservative' },
    { v: 'balanced', l: 'Balanced' },
    { v: 'bold', l: 'Bold' },
];

function SectionHead({ n, label }: { n: string; label: string }) {
    return (
        <div className="flex items-baseline gap-2.5 mb-3">
            <span className="text-[10px] font-bold text-[#94A3B8] tabular-nums tracking-[0.15em]">{n}</span>
            <span className="text-[10.5px] font-bold uppercase tracking-[0.13em] text-[#475569]">{label}</span>
            <span className="flex-1 h-px bg-[#EDF1F8]" />
        </div>
    );
}

export default function ScenarioStudio({ country, onSubmit, onCancel }: { country: any, onSubmit: (data: any) => void, onCancel: () => void }) {
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState<{ preset: string; actorType: ActorType; objectives: StrategicObjective[]; ambition: AmbitionLevel; riskTolerance: RiskTolerance }>({
        preset: 'custom',
        actorType: 'space_agency',
        objectives: ['awareness'],
        ambition: 'standard',
        riskTolerance: 'balanced',
    });

    const applyPreset = (key: string) => {
        const p = PRESETS.find(x => x.key === key);
        if (p) setForm({ preset: key, ...p.values });
    };

    const toggleObjective = (o: StrategicObjective) => {
        setForm(prev => {
            const next = prev.objectives.includes(o) ? prev.objectives.filter(x => x !== o) : [...prev.objectives, o];
            return { ...prev, objectives: next.length ? next : prev.objectives, preset: 'custom' };
        });
    };

    const submit = () => {
        setSubmitting(true);
        setTimeout(() => onSubmit(form), 350);
    };

    const countryName = country?._clickedName || country?.name || 'this country';
    const activePreset = PRESETS.find(p => p.key === form.preset);

    // Connected segmented control · the toggle language the rest of the app uses.
    const seg = (value: string, options: { v: string; l: string }[], onChange: (v: string) => void) => (
        <div className="flex w-full bg-[#F1F5FB] border border-[#E8EDF6] rounded-lg p-1 gap-1">
            {options.map(o => {
                const on = value === o.v;
                return (
                    <button key={o.v} type="button" onClick={() => onChange(o.v)}
                        className={`flex-1 px-2 py-1.5 text-[12px] font-semibold rounded-md transition-all ${on ? 'bg-white text-[#0B1220] shadow-[0_1px_2px_rgba(15,23,42,0.07)]' : 'text-[#64748B] hover:text-[#0B1220]'}`}>
                        {o.l}
                    </button>
                );
            })}
        </div>
    );

    return (
        <div className="flex flex-col h-full bg-[#F8FAFD] overflow-hidden relative" style={{ fontFamily: 'var(--font-display)' }}>

            {/* Header */}
            <div className="px-6 pt-5 pb-5 border-b border-[#E8EDF6] bg-white shrink-0">
                <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[10px] font-bold tracking-[0.14em] text-[#8597B3] uppercase"><T>Strategy configuration</T></span>
                    <span className="text-[10.5px] font-semibold tracking-[0.05em] text-[#475569] uppercase truncate max-w-[55%] text-right">{countryName}</span>
                </div>
                <h2 className="text-[22px] font-semibold text-[#0B1220] tracking-[-0.03em] m-0 leading-none">Strategic Studio</h2>
                <p className="text-[11.5px] text-[#64748B] mt-2 leading-relaxed max-w-[92%]">Four levers shape the fifteen year roadmap. Everything else is read from the {countryName} dossier.</p>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">

                {/* 01 · Quick start */}
                <div>
                    <SectionHead n="01" label="Quick start" />
                    {seg(form.preset, PRESETS.map(p => ({ v: p.key, l: p.short })), applyPreset)}
                    <p className="text-[11px] text-[#8597B3] mt-2 leading-snug">{activePreset ? activePreset.desc : 'Custom. Set the four levers yourself below.'}</p>
                </div>

                {/* 02 · Activating actor */}
                <div>
                    <SectionHead n="02" label="Activating actor" />
                    <p className="text-[11.5px] text-[#64748B] mb-2.5 leading-snug">Who runs the roadmap. Filters out plays beyond its institutional reach.</p>
                    <div className="relative">
                        <select aria-label="Activating actor" value={form.actorType} onChange={e => setForm(p => ({ ...p, actorType: e.target.value as ActorType, preset: 'custom' }))}
                            className="w-full pl-3.5 pr-9 py-2.5 bg-white border border-[#E8EDF6] rounded-lg text-[13px] font-medium text-[#0B1220] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/12 transition-all appearance-none cursor-pointer">
                            {(Object.keys(ACTOR_LABELS) as ActorType[]).map(k => <option key={k} value={k}>{ACTOR_LABELS[k]}</option>)}
                        </select>
                        <ChevronDown size={15} className="text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                </div>

                {/* 03 · Objectives */}
                <div>
                    <SectionHead n="03" label="Objectives" />
                    <p className="text-[11.5px] text-[#64748B] mb-2 leading-snug">Pick one or more. Weights the phases and the plays the engine selects.</p>
                    <div className="grid grid-cols-2 gap-x-5 gap-y-0.5">
                        {(Object.keys(OBJECTIVE_LABELS) as StrategicObjective[]).map(k => {
                            const on = form.objectives.includes(k);
                            return (
                                <label key={k} className="flex items-center gap-2.5 py-1.5 cursor-pointer">
                                    <input type="checkbox" checked={on} onChange={() => toggleObjective(k)} className="w-3.5 h-3.5 accent-[#0F172A] cursor-pointer shrink-0" />
                                    <span className={`text-[12px] leading-tight ${on ? 'text-[#0B1220] font-medium' : 'text-[#475569]'}`}>{OBJECTIVE_LABELS[k]}</span>
                                </label>
                            );
                        })}
                    </div>
                </div>

                {/* 04 · Posture */}
                <div>
                    <SectionHead n="04" label="Posture" />
                    <div className="space-y-4">
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <label className="text-[11px] font-bold tracking-[0.04em] text-[#475569] uppercase"><T>Ambition</T></label>
                                <span className="text-[10.5px] text-[#94A3B8]">plays per phase</span>
                            </div>
                            {seg(form.ambition, AMBITIONS, v => setForm(p => ({ ...p, ambition: v as AmbitionLevel, preset: 'custom' })))}
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <label className="text-[11px] font-bold tracking-[0.04em] text-[#475569] uppercase"><T>Risk tolerance</T></label>
                                <span className="text-[10.5px] text-[#94A3B8]">framing and channels</span>
                            </div>
                            {seg(form.riskTolerance, RISKS, v => setForm(p => ({ ...p, riskTolerance: v as RiskTolerance, preset: 'custom' })))}
                        </div>
                    </div>
                </div>

            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-[#E8EDF6] bg-white shrink-0 flex justify-between items-center">
                <button type="button" onClick={onCancel} className="px-3 py-2 text-[11px] font-bold uppercase tracking-[0.06em] text-[#8597B3] hover:text-[#0B1220] transition-colors"><T>Cancel</T></button>
                <button type="button" onClick={submit} disabled={submitting}
                    className="px-6 py-2.5 bg-[#0F172A] text-white text-[11px] font-bold uppercase tracking-[0.08em] rounded-lg hover:bg-[#1E293B] disabled:opacity-70 transition-colors">
                    {submitting ? <T>Composing…</T> : <T>Generate strategy</T>}
                </button>
            </div>
        </div>
    );
}
