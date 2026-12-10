import globalDB from '@/lib/database/audited_dump.json';
import { iso3Registry } from '@/lib/countryRegistry';
import { calculateCFIDetail } from '@/lib/cfiCalculator';
import { isSovereign, NOT_APPLICABLE } from '@/lib/countrySet';
import AnalyticsTable, { type Row } from '@/components/AnalyticsTable';
import TopNav from '@/components/TopNav';

export const metadata = { title: 'Analytics · Communication Feasibility Index' };

// Computed once per server process (not per request): parsing the dump and scoring ~200
// countries is the page's heavy step, and none of it depends on the request.
// KPIs and the tier distribution are computed in AnalyticsTable from these rows,
// so they follow the country-scope toggle (all entities vs UN member states).
const rows: Row[] = Object.entries(globalDB as Record<string, any>)
  .map(([iso, data]): Row | null => {
    if (!data || iso.startsWith('_') || typeof data !== 'object') return null;
    const reg = iso3Registry[iso];
    const na = NOT_APPLICABLE.has(iso);
    const detail = calculateCFIDetail(iso, data);
    const netRaw = data.internet?.users_pct;
    const net = netRaw === null || netRaw === undefined || !Number.isFinite(Number(netRaw)) ? null : Number(netRaw);
    return {
      iso,
      iso2: reg?.iso2?.toLowerCase() || data.meta?.ISO_A2?.toLowerCase() || null,
      name: reg?.name || data.name || iso,
      cfi: na ? null : detail.score,
      na,
      renorm: !na && detail.score !== null && detail.renormalised,
      net,
      press: data.communication_environment?.press_freedom_tier?.replace(/_/g, ' ') || 'unknown',
      pop: typeof data.population === 'number' ? data.population : data.population?.total || 0,
      sovereign: isSovereign(iso),
    };
  })
  .filter((r): r is Row => r !== null)
  .sort((a, b) => (b.cfi ?? -1) - (a.cfi ?? -1));

export default function AnalyticsDashboard() {
  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#0B1220]" style={{ fontFamily: 'var(--font-display), system-ui, sans-serif' }}>
      <TopNav />
      <div className="page-enter max-w-6xl mx-auto px-6 py-8 md:px-8">
        {/* Header */}
        <header className="mb-6">
          <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-[#8597B3] mb-2">Analytics</div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] leading-none">Communication Feasibility Index</h1>
          <p className="text-[13px] text-[#5A729A] mt-2.5 max-w-2xl leading-relaxed">
            A 100-point receptivity score per country, from internet reach, press freedom, youth share and science trust. Every input is sourced.
          </p>
        </header>

        <AnalyticsTable rows={rows} />
      </div>
    </div>
  );
}
