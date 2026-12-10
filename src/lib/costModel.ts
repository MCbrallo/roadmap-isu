// Cost & priority model (MODELLED). Pairs with reachModel to give planning numbers: cost to reach
// per channel, cost-per-1000, and a 0-100 campaign priority score = feasibility x reach. Estimates.
import { reachByChannel, type ReachResult } from '@/lib/reachModel';

export interface PriorityResult {
  score: number;          // 0-100 (higher = better campaign target)
  reachScore: number;     // 0-1 normalized peak reach
  totalCost: number | null;   // modelled cost to run the top-3 reachable channels
  costPer1k: number | null;   // blended modelled cost per 1000 reached
  costBasis: string;          // honest provenance of the cost figures
}

const REACH_BASELINE = 20_000_000; // normalization cap for peak reach -> reachScore

export function priorityScore(d: any, cfi: number, reach?: ReachResult): PriorityResult {
  const r = reach || reachByChannel(d);
  const peak = r.peak?.reach || 0;
  const reachScore = Math.max(0, Math.min(1, peak / REACH_BASELINE));
  const score = Math.round(0.6 * cfi + 0.4 * reachScore * 100);

  const top = r.channels.filter(c => c.reach != null).sort((a, b) => (b.reach || 0) - (a.reach || 0)).slice(0, 3);
  const totalReach = top.reduce((a, c) => a + (c.reach || 0), 0);
  const totalCost = top.length ? top.reduce((a, c) => a + (c.cost || 0), 0) : null;
  const costPer1k = totalCost != null && totalReach > 0 ? Math.round((totalCost / totalReach) * 1000) : null;
  return { score, reachScore, totalCost, costPer1k, costBasis: r.costBasis };
}

// compact "$1.2M" / "$850K" formatter
export function fmtUsd(n: number | null | undefined): string {
  if (n == null) return '--';
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
  return '$' + n;
}
