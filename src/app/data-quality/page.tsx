import type { Metadata } from 'next';
import dq from '@/lib/database/data_quality.json';
import { resolveByISO3 } from '@/lib/countryRegistry';
import TopNav from '@/components/TopNav';

export const metadata: Metadata = {
  title: 'Data Quality & Coverage',
  description: 'Provenance, evidence grades and per-country coverage for the dossier dataset.',
};

function Bar({ title, segments, note }: { title: string; segments: { v: number; c: string; l: string }[]; note?: string }) {
  const total = segments.reduce((a, s) => a + s.v, 0) || 1;
  return (
    <div className="bg-white border border-[#E8EDF6] rounded-2xl px-5 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="text-[10px] uppercase tracking-[0.1em] font-semibold text-[#8597B3] mb-3">{title}</div>
      <div className="flex h-2.5 rounded-full overflow-hidden bg-[#EEF2FA]">
        {segments.map((s, i) => <div key={i} title={`${s.l}: ${s.v}`} style={{ width: `${(s.v / total) * 100}%`, background: s.c }} />)}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3">
        {segments.map((s, i) => (
          <span key={i} className="text-[11px] text-[#5A729A] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full inline-block" style={{ background: s.c }} /> {s.l} <span className="text-[#0B1220] font-semibold tabular-nums">{s.v.toLocaleString()}</span>
          </span>
        ))}
      </div>
      {note && <div className="text-[10px] text-[#A9B6CC] mt-3">{note}</div>}
    </div>
  );
}

const EVIDENCE = [
  { c: '#1D4ED8', t: 'Direct', d: 'An official or survey source measures the value directly.' },
  { c: '#D97706', t: 'Proxy / inference', d: 'A regional inference, indirect measure, or a contested value.' },
  { c: '#7E22CE', t: 'Honest gap', d: 'No authoritative source; shown as “no reliable data”.' },
];

export default function DataQualityPage() {
  const t = dq.totals as any;
  const st = t.by_status || {};
  const tier = t.tier || {};
  const sourcedTotal = (st.sourced || 0) + (st.verified || 0) + (st.triangulated || 0);
  const sourcedPct = t.claims ? Math.round((sourcedTotal / t.claims) * 100) : 0;

  const kpis = [
    { label: 'Sourced', value: `${sourcedPct}%`, unit: `${sourcedTotal.toLocaleString()} values`, tone: '#059669' },
    { label: 'Two-sourced', value: (st.triangulated || 0).toLocaleString(), unit: 'triangulated' },
    { label: 'Honest gaps', value: (st.gap || 0).toLocaleString(), unit: 'never invented', tone: '#D97706' },
    { label: 'Distinct sources', value: t.distinct_sources.toLocaleString(), unit: 'cited' },
    { label: 'Refresh due', value: t.refresh_due, unit: 'past cadence', tone: '#94A3B8' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#0B1220]" style={{ fontFamily: 'var(--font-display), system-ui, sans-serif' }}>
      <TopNav />
      <div className="page-enter max-w-6xl mx-auto px-6 py-8 md:px-8">
        {/* Header */}
        <header className="mb-6">
          <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-[#8597B3] mb-2">Provenance & Coverage</div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] leading-none">Data Quality</h1>
          <p className="text-[13px] text-[#5A729A] mt-2.5 max-w-2xl leading-relaxed">
            Every value across {dq.countries} countries is either sourced or recorded as an honest gap, gate-enforced and checked a second time against its source. Updated {dq.generated_at}.
          </p>
        </header>

        {/* Compact KPI strip */}
        <div className="bg-white border border-[#E8EDF6] rounded-2xl overflow-hidden mb-4 grid grid-cols-2 sm:grid-cols-5 divide-x divide-y sm:divide-y-0 divide-[#EEF2FA] shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          {kpis.map((k, i) => (
            <div key={i} className="px-4 py-4 text-center">
              <div className="text-[9px] uppercase tracking-[0.1em] font-semibold text-[#8597B3] mb-2">{k.label}</div>
              <div className="text-[22px] font-semibold tracking-[-0.025em] tabular-nums leading-none" style={{ color: k.tone || '#0B1220' }}>{k.value}</div>
              <div className="text-[10px] text-[#8597B3] mt-2">{k.unit}</div>
            </div>
          ))}
        </div>

        {/* Distributions */}
        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <Bar title="Claim status" segments={[
            { v: st.triangulated || 0, c: '#059669', l: 'Triangulated' },
            { v: st.verified || 0, c: '#2563EB', l: 'Verified' },
            { v: st.sourced || 0, c: '#93B4F4', l: 'Sourced' },
            { v: st.gap || 0, c: '#D97706', l: 'Honest gap' },
          ]} />
          <Bar title="Evidence grade" note={`${t.weak_citations} weak citations · ${t.stale_sources} stale links flagged.`} segments={[
            { v: tier.tier1 || 0, c: '#0F766E', l: 'Grade 1 · Official' },
            { v: tier.tier2 || 0, c: '#0891B2', l: 'Grade 2 · Survey' },
            { v: tier.tier3 || 0, c: '#D97706', l: 'Grade 3 · Curated' },
            { v: tier.tier4 || 0, c: '#94A3B8', l: 'Grade 4 · Note/Gap' },
          ]} />
        </div>

        {/* Evidence classification */}
        <div className="bg-white border border-[#E8EDF6] rounded-2xl px-5 py-4 mb-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="text-[10px] uppercase tracking-[0.1em] font-semibold text-[#8597B3] mb-3">How we classify evidence</div>
          <div className="grid sm:grid-cols-3 gap-x-6 gap-y-3">
            {EVIDENCE.map(e => (
              <div key={e.t} className="flex items-start gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full mt-1 shrink-0" style={{ background: e.c }} />
                <span className="text-[12px] text-[#475569] leading-snug"><b className="text-[#0B1220]">{e.t}</b> — {e.d}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Per-country coverage */}
        <div className="bg-white border border-[#E8EDF6] rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#EEF2FA]">
            <div className="text-[10px] uppercase tracking-[0.1em] font-semibold text-[#8597B3]">Per-country coverage</div>
            <div className="text-[10px] text-[#A9B6CC]">of {dq.gate_fields} gate-enforced fields</div>
          </div>
          <div className="overflow-auto" style={{ maxHeight: 'calc(100vh - 260px)' }}>
            {(dq.per_country as any[]).map((c, i) => {
              const reg = resolveByISO3(c.iso);
              const name = reg?.name || c.iso;
              const iso2 = reg?.iso2?.toLowerCase();
              return (
                <div key={c.iso} className={`grid items-center gap-3 px-5 py-2.5 ${i % 2 ? 'bg-[#FBFCFE]' : 'bg-white'}`} style={{ gridTemplateColumns: '24px 1fr 160px 70px' }}>
                  {iso2 ? <img src={`https://flagcdn.com/w20/${iso2}.png`} loading="lazy" decoding="async" className="w-5 h-3.5 object-cover rounded-[2px] ring-1 ring-[#E8EDF6]" alt="" /> : <span />}
                  <span className="text-[12.5px] text-[#0B1220] truncate">{name} <span className="text-[10px] text-[#A9B6CC]">{c.iso}</span></span>
                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-1.5 bg-[#EEF2FA] rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${c.coverage}%`, background: c.coverage >= 80 ? '#059669' : c.coverage >= 50 ? '#2563EB' : '#D97706' }} />
                    </div>
                    <span className="text-[11px] font-semibold tabular-nums w-8 text-right">{c.coverage}%</span>
                  </div>
                  <span className="text-[10px] text-[#A9B6CC] text-right tabular-nums">{c.triangulated > 0 ? `${c.triangulated}◆ ` : ''}{c.gap} gap</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
