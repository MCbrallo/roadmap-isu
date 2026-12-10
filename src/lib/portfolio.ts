// Portfolio rollup: aggregates the campaign roster through the same engines used in the dossier,
// so a planner sees total reach, blended cost, average confidence/feasibility and the risk spread
// across selected countries. Resolves each country canonically by ISO (robust to stored shape).
import { resolveCountryDossier } from './dossierResolver';
import { calculateCFI } from './cfiCalculator';
import { computeConfidence } from './confidence';
import { computeRisk } from './riskModel';
import { reachByChannel } from './reachModel';
import { priorityScore } from './costModel';

export interface PortfolioItem {
  iso: string; name: string;
  /** null = no reliable data (too few sourced inputs to score). */
  cfi: number | null; confidence: number; risk: number; reach: number;
  note: string; priority: number;
}
export interface Portfolio {
  count: number;
  totalReach: number;
  totalCost: number | null;
  avgConfidence: number;
  avgCfi: number;
  riskSpread: { low: number; med: number; high: number };
  items: PortfolioItem[];
}

const riskBand = (s: number): 'low' | 'med' | 'high' => (s >= 66 ? 'high' : s >= 33 ? 'med' : 'low');

export function computePortfolio(roster: any[]): Portfolio {
  const items: PortfolioItem[] = (roster || []).map(r => {
    const iso = (r.iso_code || r.iso || r.iso3 || '').toUpperCase();
    const d = iso ? resolveCountryDossier(iso) : null;
    // null propagates: an unscoreable roster country shows "no data" and is
    // excluded from the feasibility average instead of dragging it toward 0.
    const cfi = d ? calculateCFI(iso, d) : null;
    const confidence = d ? computeConfidence(iso, d).score : 0;
    const risk = d ? computeRisk(iso, d).overall : 0;
    const reachRes = d ? reachByChannel(d) : null;
    const reach = reachRes?.peak?.reach || 0;
    const cost = d && reachRes ? priorityScore(d, cfi ?? 0, reachRes).totalCost : null;
    return { iso, name: r._clickedName || r.name || iso, cfi, confidence, risk, reach, note: r._note || '', priority: r._priority || 0, _cost: cost } as any;
  });
  const n = items.length || 1;
  const spread = { low: 0, med: 0, high: 0 };
  items.forEach(it => { spread[riskBand(it.risk)]++; });
  const costs = items.map((it: any) => it._cost).filter((c: any) => c != null) as number[];
  return {
    count: items.length,
    totalReach: items.reduce((a, b) => a + b.reach, 0),
    totalCost: costs.length ? costs.reduce((a, b) => a + b, 0) : null,
    avgConfidence: Math.round(items.reduce((a, b) => a + b.confidence, 0) / n),
    avgCfi: (() => {
      const scored = items.filter(it => it.cfi != null) as (PortfolioItem & { cfi: number })[];
      return scored.length ? Math.round(scored.reduce((a, b) => a + b.cfi, 0) / scored.length) : 0;
    })(),
    riskSpread: spread,
    items: items.map(({ ...it }: any) => { delete it._cost; return it; }),
  };
}
