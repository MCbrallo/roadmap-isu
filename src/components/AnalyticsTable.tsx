'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { getCFITier } from '@/lib/cfiCalculator';
import { type CountryScope } from '@/lib/countrySet';
import { fmtPopulation } from '@/lib/format';

export interface Row {
  iso: string; iso2: string | null; name: string;
  /** Renormalised 0-100 score, or null = "no reliable data" (no tier). */
  cfi: number | null;
  /** True when the score was computed over available components only (an input is an honest gap). */
  renorm?: boolean;
  net: number | null;
  press: string; pop: number;
  /** From the canonical set definition in lib/countrySet.ts: UN member state or not. */
  sovereign: boolean;
  /** Scoring is conceptually not applicable (e.g. Antarctica) rather than data-poor. */
  na?: boolean;
}
type SortKey = 'cfi' | 'net' | 'pop' | 'name';

const TIERS = [
  { key: 'all', label: 'All', desc: 'All readiness bands' },
  { key: 'T1', label: 'T1', desc: 'Readiness band 1 · Receptive' },
  { key: 'T2', label: 'T2', desc: 'Readiness band 2 · Accessible' },
  { key: 'T3', label: 'T3', desc: 'Readiness band 3 · Friction' },
  { key: 'T4', label: 'T4', desc: 'Readiness band 4 · Constricted' },
] as const;

const TIER_BARS = [
  { key: 'T1', label: 'Receptive', c: '#059669' },
  { key: 'T2', label: 'Accessible', c: '#2563EB' },
  { key: 'T3', label: 'Friction', c: '#D97706' },
  { key: 'T4', label: 'Constricted', c: '#DC2626' },
] as const;

export default function AnalyticsTable({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState('');
  const [tier, setTier] = useState<string>('all');
  const [scope, setScope] = useState<CountryScope>('all');
  const [sortKey, setSortKey] = useState<SortKey>('cfi');
  const [asc, setAsc] = useState(false);

  // Scope first (all 208 entities vs the 193 UN member states), then everything -
  // KPIs, tier distribution and table - reads from the same scoped set.
  const scopedRows = useMemo(() => scope === 'un' ? rows.filter(r => r.sovereign) : rows, [rows, scope]);

  const agg = useMemo(() => {
    const scored = scopedRows.filter(r => r.cfi !== null) as (Row & { cfi: number })[];
    const total = scored.length || 1;
    const cfisSorted = scored.map(r => r.cfi).sort((a, b) => a - b);
    const median = cfisSorted.length ? cfisSorted[Math.floor(cfisSorted.length / 2)] : 0;
    const withNet = scopedRows.filter(r => r.net !== null) as (Row & { net: number })[];
    const avgNet = withNet.length ? Math.round(withNet.reduce((a, r) => a + r.net, 0) / withNet.length) : 0;
    const tierCount: Record<string, number> = { T1: 0, T2: 0, T3: 0, T4: 0 };
    scored.forEach(r => { const l = getCFITier(r.cfi).label; if (l in tierCount) tierCount[l]++; });
    return { scoredCount: scored.length, total, median, avgNet, tierCount };
  }, [scopedRows]);

  const kpis = [
    { label: scope === 'un' ? 'UN member states' : 'Entities', value: scopedRows.length, unit: 'indexed' },
    { label: 'Median CFI', value: agg.median, unit: '/100' },
    { label: 'Receptive', value: `${Math.round((agg.tierCount.T1 / agg.total) * 100)}%`, unit: 'Band T1', tone: '#059669' },
    { label: 'Avg. internet', value: `${agg.avgNet}%`, unit: 'reach' },
  ];

  const view = useMemo(() => {
    const ql = q.trim().toLowerCase();
    let r = scopedRows.filter(x =>
      (!ql || x.name.toLowerCase().includes(ql) || x.iso.toLowerCase().includes(ql)) &&
      (tier === 'all' || (x.cfi !== null && getCFITier(x.cfi).label === tier))
    );
    r = [...r].sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      // Unscored rows (null) always sort below any real value.
      const num = (v: unknown) => (v === null || v === undefined ? -1 : (v as number));
      const cmp = typeof av === 'string' ? (av as string).localeCompare(bv as string) : num(av) - num(bv);
      return asc ? cmp : -cmp;
    });
    return r;
  }, [scopedRows, q, tier, sortKey, asc]);

  const toggle = (k: SortKey) => { if (sortKey === k) setAsc(a => !a); else { setSortKey(k); setAsc(k === 'name'); } };
  const arrow = (k: SortKey) => sortKey === k ? (asc ? ' ↑' : ' ↓') : '';

  return (
    <>
      {/* Compact KPI strip · follows the scope toggle */}
      <div className="bg-white border border-[#E8EDF6] rounded-2xl overflow-hidden mb-4 grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-[#EEF2FA] shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {kpis.map((k, i) => (
          <div key={i} className="px-5 py-4 text-center">
            <div className="text-[9px] uppercase tracking-[0.1em] font-semibold text-[#8597B3] mb-2">{k.label}</div>
            <div className="flex items-baseline justify-center gap-1.5">
              <span className="text-[24px] font-semibold tracking-[-0.025em] tabular-nums leading-none" style={{ color: (k as any).tone || '#0B1220' }}>{k.value}</span>
              <span className="text-[10px] text-[#8597B3] font-medium">{k.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Tier distribution · follows the scope toggle */}
      <div className="bg-white border border-[#E8EDF6] rounded-2xl px-5 py-4 mb-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-[#8597B3]">Readiness band distribution</span>
          <span className="text-[11px] text-[#A9B6CC] tabular-nums">{agg.scoredCount} scored · {scopedRows.length - agg.scoredCount} without reliable data</span>
        </div>
        <div className="flex h-2.5 rounded-full overflow-hidden bg-[#EEF2FA]">
          {TIER_BARS.map(t => <div key={t.key} title={`${t.key} ${t.label}: ${agg.tierCount[t.key]}`} style={{ width: `${(agg.tierCount[t.key] / agg.total) * 100}%`, background: t.c }} />)}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3">
          {TIER_BARS.map(t => (
            <span key={t.key} className="text-[11px] text-[#5A729A] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full inline-block" style={{ background: t.c }} />
              {t.key} {t.label} <span className="text-[#0B1220] font-semibold tabular-nums">{agg.tierCount[t.key]}</span>
            </span>
          ))}
        </div>
      </div>

    <div className="bg-white border border-[#E8EDF6] rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-[#EEF2FA]">
        {/* Country-set scope · definition lives in lib/countrySet.ts */}
        <div className="flex items-center rounded-lg border border-[#E8EDF6] bg-[#F8FAFD] p-0.5">
          {([['all', 'All entities'], ['un', 'UN members']] as [CountryScope, string][]).map(([key, label]) => (
            <button key={key} onClick={() => setScope(key)}
              title={key === 'un'
                ? `${rows.filter(r => r.sovereign).length} UN member states`
                : `All ${rows.length} indexed entities (${rows.filter(r => r.sovereign).length} UN member states + ${rows.filter(r => !r.sovereign).length} non-sovereign)`}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors ${scope === key ? 'bg-white text-[#0B1220] shadow-sm' : 'text-[#8597B3] hover:text-[#5A729A]'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[220px]">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search country…"
            className="w-full bg-[#F8FAFD] border border-[#E8EDF6] rounded-lg pl-9 pr-3 py-2 text-sm text-[#0B1220] outline-none focus:border-[#C7D2E8] transition-colors" />
          <span className="absolute left-3 top-2.5 text-[#94A3B8] text-sm">⌕</span>
        </div>
        <div className="flex items-center gap-5">
          {TIERS.map(t => (
            <button key={t.key} onClick={() => setTier(t.key)} title={t.desc}
              className={`relative pb-1 text-[12px] font-semibold tracking-wide transition-colors ${tier === t.key ? 'text-[#0B1220]' : 'text-[#8597B3] hover:text-[#5A729A]'}`}>
              {t.label}
              <span className={`absolute left-0 right-0 -bottom-px h-[2px] rounded-full transition-colors ${tier === t.key ? 'bg-[#0B1220]' : 'bg-transparent'}`} />
            </button>
          ))}
        </div>
        <span className="text-[11px] text-[#94A3B8] ml-auto tabular-nums">{view.length} countries</span>
      </div>

      {/* Table */}
      <div className="overflow-auto" style={{ maxHeight: 'calc(100vh - 320px)' }}>
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#EEF2FA]">
            <tr className="text-[10px] uppercase tracking-[0.08em] text-[#8597B3]">
              <th className="px-5 py-3 font-semibold">Band</th>
              <th className="px-5 py-3 font-semibold cursor-pointer select-none hover:text-[#0B1220]" onClick={() => toggle('name')}>Country{arrow('name')}</th>
              <th className="px-5 py-3 font-semibold text-right cursor-pointer select-none hover:text-[#0B1220]" onClick={() => toggle('cfi')}>CFI{arrow('cfi')}</th>
              <th className="px-5 py-3 font-semibold text-right cursor-pointer select-none hover:text-[#0B1220]" onClick={() => toggle('net')}>Internet{arrow('net')}</th>
              <th className="px-5 py-3 font-semibold">Press freedom</th>
            </tr>
          </thead>
          <tbody>
            {view.map((row, i) => {
              const t = getCFITier(row.cfi);
              return (
                <tr key={row.iso} className={`${i % 2 ? 'bg-[#FBFCFE]' : 'bg-white'} hover:bg-[#F4F7FC] transition-colors`}>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide ring-1 ring-inset ${t.color}`}>{t.label}</span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      {row.iso2
                        ? <img src={`https://flagcdn.com/w40/${row.iso2}.png`} loading="lazy" decoding="async" className="w-6 h-4 object-cover rounded-[3px] ring-1 ring-[#E8EDF6]" alt="" />
                        : <div className="w-6 h-4 rounded-[3px] bg-slate-200" />}
                      <div className="min-w-0">
                        <Link href={`/?iso=${row.iso}`} className="font-medium text-[#0B1220] hover:text-[#2563EB] transition-colors block leading-tight truncate">{row.name}</Link>
                        <div className="text-[11px] text-[#8597B3] tabular-nums">{fmtPopulation(row.pop)} · {row.iso}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {row.cfi === null ? (
                      row.na
                        ? <div className="text-[11px] text-[#94A3B8] leading-none" title="No permanent civilian population; a communication receptivity score is not applicable.">not applicable</div>
                        : <div className="text-[11px] text-[#94A3B8] leading-none" title="Too few sourced inputs to score. Shown as an honest gap, not zero.">no reliable data</div>
                    ) : (
                      <>
                        <div className="text-base font-semibold text-[#0B1220] tabular-nums leading-none">
                          {row.cfi}{row.renorm && <sup className="text-[10px] text-[#8597B3] font-bold ml-0.5" title="Scored on available inputs and rescaled to 0-100; a component is not covered by its source index.">*</sup>}
                        </div>
                        <div className="w-16 ml-auto bg-[#EEF2FA] h-1 rounded-full mt-1.5 overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, row.cfi))}%`, background: row.cfi >= 50 ? '#059669' : row.cfi >= 30 ? '#D97706' : '#DC2626' }} />
                        </div>
                      </>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right font-medium tabular-nums text-[#334155]">{row.net === null ? '—' : `${row.net.toFixed(0)}%`}</td>
                  <td className="px-5 py-3 capitalize text-[#475569]">{row.press}</td>
                </tr>
              );
            })}
            {view.length === 0 && (
              <tr><td colSpan={5} className="px-5 py-16 text-center text-[#94A3B8] text-sm">No countries match your filter.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Methodology and source footnote */}
      <div className="px-5 py-3 border-t border-[#EEF2FA] text-[11px] text-[#8597B3] leading-relaxed">
        {rows.some(r => r.renorm) && (
          <p><span className="font-semibold">*</span> Scored on available inputs, rescaled to 0-100. An input its source does not cover - press freedom for
          states the index does not rank, science trust where no survey exists - is excluded from the score instead of being
          counted as the worst band. States with too few sourced inputs show &quot;no reliable data&quot; and carry no band.</p>
        )}
        <p className="mt-1.5">Press freedom bands are the five categories of the <a href="https://rsf.org/en/index" target="_blank" rel="noopener noreferrer" className="underline hover:text-[#5A729A]">World Press Freedom Index 2026</a>, Reporters Without Borders (RSF). Internet reach: World Bank / ITU. Trust in science: survey evidence (Wellcome Global Monitor and successors).</p>
      </div>
    </div>
    </>
  );
}
