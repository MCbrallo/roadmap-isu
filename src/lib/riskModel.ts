// Risk model: a real, data-driven per-country communication-risk profile (replaces the hardcoded
// "Friction & Risk Radar" bullets). Each dimension is 0-100 where higher = more risk. Unknown
// dimensions are skipped (not penalized) so data-poor countries are not falsely flagged.
import { computeConfidence } from '@/lib/confidence';
import { riskColor } from '@/lib/design/tokens';

export interface RiskDimension { key: string; label: string; score: number; note?: string }
export interface RiskResult {
  overall: number;               // 0-100 weighted
  color: string;
  dimensions: RiskDimension[];
  key_risks: string[];
  data_gaps: string[];
}

const PRESS: Record<string, number> = { good: 10, satisfactory: 25, problematic: 50, difficult: 72, very_serious: 90 };
const NETFREE: Record<string, number> = { free: 10, partly_free: 50, not_free: 85 };
const TRUST: Record<string, number> = { high: 18, moderate: 50, low: 82 };

function trustRisk(d: any): number | null {
  const t = d?.trust || {};
  const vals = ['institutional_trust', 'science_trust', 'media_trust']
    .map(k => TRUST[(t[k] || '').toLowerCase()])
    .filter(v => v != null) as number[];
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

function censorshipRisk(d: any): number | null {
  const ce = d?.communication_environment || {};
  const parts: number[] = [];
  const tier = (ce.press_freedom_tier || '').toLowerCase();
  if (PRESS[tier] != null) parts.push(PRESS[tier]);
  else {
    const q = (ce.press_freedom_proxy?.qualitative || '').toLowerCase(); // FH proxy fallback
    if (q) parts.push(q === 'high' ? 20 : q === 'moderate' ? 50 : 80);
  }
  const nf = (ce.internet_freedom || '').toLowerCase();
  if (NETFREE[nf] != null) parts.push(NETFREE[nf]);
  if (ce.digital_restrictions_note && /block|censor|shutdown|restrict|ban/i.test(ce.digital_restrictions_note)) parts.push(70);
  return parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : null;
}

function economicRisk(d: any): number | null {
  const g = d?.gdp_per_capita;
  if (typeof g !== 'number') return null;
  let s = g < 3000 ? 80 : g < 10000 ? 60 : g < 25000 ? 42 : g < 45000 ? 28 : 18;
  const kr = (d?.risks?.key_risks || []).length;
  s += Math.min(15, kr * 4);
  return Math.min(100, s);
}

export function computeRisk(iso: string, d: any): RiskResult {
  const net = d?.internet?.users_pct;
  const dims: { dim: RiskDimension; weight: number }[] = [];
  const push = (key: string, label: string, score: number | null, weight: number, note?: string) => {
    if (score != null) dims.push({ dim: { key, label, score, note }, weight });
  };
  push('censorship', 'Censorship & media control', censorshipRisk(d), 0.25);
  push('pushback', 'Audience distrust / pushback', trustRisk(d), 0.25);
  push('reach_gap', 'Digital reach gap', net != null ? Math.round(100 - net) : null, 0.2);
  push('economic', 'Political & economic friction', economicRisk(d), 0.15);
  const conf = computeConfidence(iso, d);
  push('data_confidence', 'Evidence thinness', 100 - conf.score, 0.15, `Recommendation confidence ${conf.score}/100`);

  const wsum = dims.reduce((a, x) => a + x.weight, 0) || 1;
  const overall = Math.round(dims.reduce((a, x) => a + x.dim.score * x.weight, 0) / wsum);
  return {
    overall, color: riskColor(overall),
    dimensions: dims.map(x => x.dim).sort((a, b) => b.score - a.score),
    key_risks: d?.risks?.key_risks || [],
    data_gaps: d?.risks?.data_gaps || [],
  };
}
