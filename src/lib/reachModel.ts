// Reach model: turns the high/med/low channel matrix into reachable-audience numbers.
// reach = population base x platform penetration factor (MODELLED). For the markets where Reuters
// DNR measures platform-for-news use, the digital channels (social, short video) are instead
// grounded in that MEASURED data (labelled as such). Estimates otherwise.
import pen from '@/lib/database/platform_penetration.json';
import { getMediaConsumption } from '@/lib/mediaConsumption';

const CH: Record<string, { base: string; factor: number; label: string }> = (pen as any).channels;
const CPM: Record<string, number> = (pen as any).cpm_usd;

const SOCIAL_PLATFORMS = new Set(['facebook', 'instagram', 'x', 'twitter', 'linkedin', 'threads', 'snapchat', 'reddit', 'bluesky', 'pinterest', 'mastodon', 'truth_social']);
const VIDEO_PLATFORMS = new Set(['youtube', 'tiktok']);

// Probabilistic union of "for news" shares (assume independence) -> fraction 0..1.
// i.e. the share of the population reachable via AT LEAST ONE of the platforms.
function unionFrac(shares: number[]): number {
  return 1 - shares.reduce((acc, p) => acc * (1 - Math.min(1, Math.max(0, p / 100))), 1);
}

export interface ChannelReach {
  key: string; label: string;
  reach: number | null;          // reachable people, null if inputs missing
  cpm: number;                   // modelled cost per 1000 reached (USD)
  cost: number | null;           // cost to reach `reach`
  measured?: boolean;            // true when reach is grounded in measured DNR data
}
export interface ReachResult {
  channels: ChannelReach[];
  peak: { key: string; label: string; reach: number } | null;  // largest single-channel reach
  modelled: true;
  marketIndex: number;     // cost multiplier applied for this country's ad market
  costBasis: string;       // honest provenance of the cost figures
  reachBasis: string;      // honest provenance of the reach figures
}

function popTotal(d: any): number | null {
  const p = d?.population;
  const v = typeof p === 'number' ? p : p?.total;
  return typeof v === 'number' && v > 0 ? v : null;
}

// Ad-market cost multiplier, derived from the country's ALREADY-SOURCED GDP per capita
// (World Bank). Media costs scale with local income, so the flat global CPMs are scaled
// per country. This is a MODELLED index, not a measured CPM — and it is labelled as such.
export function adMarketIndex(d: any): { index: number; basis: string } {
  const gdp = typeof d?.gdp_per_capita === 'number' ? d.gdp_per_capita : null;
  if (gdp == null) return { index: 1, basis: 'Global benchmark (GDP per capita unavailable)' };
  const index = gdp >= 45000 ? 1.8 : gdp >= 25000 ? 1.4 : gdp >= 12000 ? 1.0 : gdp >= 5000 ? 0.7 : gdp >= 2000 ? 0.45 : 0.3;
  const gdpk = gdp >= 1000 ? `$${(gdp / 1000).toFixed(0)}k` : `$${gdp}`;
  return { index, basis: `Indexed to GDP per capita (${gdpk}, World Bank)` };
}

export function reachByChannel(d: any, iso3?: string): ReachResult {
  const pop = popTotal(d);
  const net = (d?.internet?.users_pct != null ? d.internet.users_pct : null);
  const youthFrac = (d?.population?.youth_share_pct != null ? d.population.youth_share_pct / 100 : null);
  const urbanFrac = (d?.population?.urbanization_pct != null ? d.population.urbanization_pct / 100 : null);

  const bases: Record<string, number | null> = pop == null ? {} : {
    population: pop,
    digital: net != null ? pop * (net / 100) : null,
    digital_youth: net != null && youthFrac != null ? pop * (net / 100) * youthFrac : null,
    youth: youthFrac != null ? pop * youthFrac : null,
    rural: urbanFrac != null ? pop * (1 - urbanFrac) : null,
  };

  const market = adMarketIndex(d);

  // Measured digital reach (Reuters DNR), where available: the union of platform-for-news shares.
  const mc = iso3 ? getMediaConsumption(iso3) : null;
  let socialFrac: number | null = null, videoFrac: number | null = null;
  if (mc && pop != null) {
    const s = mc.forNews.filter(p => SOCIAL_PLATFORMS.has(p.key)).map(p => p.pct);
    const v = mc.forNews.filter(p => VIDEO_PLATFORMS.has(p.key)).map(p => p.pct);
    if (s.length) socialFrac = unionFrac(s);
    if (v.length) videoFrac = unionFrac(v);
  }
  const hasMeasured = socialFrac != null || videoFrac != null;

  const channels: ChannelReach[] = Object.entries(CH).map(([key, c]) => {
    let reach = bases[c.base] != null ? Math.round((bases[c.base] as number) * c.factor) : null;
    let measured = false;
    if (pop != null && key === 'social_media' && socialFrac != null) { reach = Math.round(pop * socialFrac); measured = true; }
    if (pop != null && key === 'short_video' && videoFrac != null) { reach = Math.round(pop * videoFrac); measured = true; }
    const cpm = CPM[key] ?? 10;
    const cost = reach != null ? Math.round((reach / 1000) * cpm * market.index) : null;
    return { key, label: c.label, reach, cpm, cost, measured };
  });

  const withReach = channels.filter((c): c is ChannelReach & { reach: number } => c.reach != null);
  const top = withReach.sort((a, b) => b.reach - a.reach)[0];
  return {
    channels,
    peak: top ? { key: top.key, label: top.label, reach: top.reach } : null,
    modelled: true,
    marketIndex: market.index,
    costBasis: `Modelled · ${market.basis}`,
    reachBasis: hasMeasured
      ? 'Digital channels measured (Reuters DNR platform-for-news); other channels modelled from global benchmarks'
      : 'Modelled from global platform-penetration benchmarks',
  };
}

// compact "12.3M" / "850K" formatter for reach numbers
export function fmtReach(n: number | null | undefined): string {
  if (n == null) return '--';
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return Math.round(n / 1e3) + 'K';
  return String(n);
}
