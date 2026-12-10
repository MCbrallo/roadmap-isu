// Recommendation Confidence: how much to trust a country's profile/strategy, derived from its
// provenance (share of fields direct-sourced vs proxy vs honest gap). Surfaces the payoff of the
// data-reliability work. Pure function; caller passes the resolved dossier.
import dq from '@/lib/database/data_quality.json';
import { confidenceBand } from '@/lib/design/tokens';

const PC: Record<string, any> = Object.fromEntries(
  ((dq as any).per_country || []).map((c: any) => [c.iso, c])
);

export interface ConfidenceResult {
  score: number;                 // 0-100
  band: 'high' | 'moderate' | 'low';
  coverage: number;              // % of gate fields sourced
  breakdown: { direct: number; proxy: number; gap: number };
  weakest: string[];             // a few proxy/gap field names
}

function classify(entry: any): 'direct' | 'proxy' | 'gap' | 'skip' {
  if (!entry || typeof entry !== 'object') return 'skip';
  if (entry.method === 'honest_gap') return 'gap';
  if (!entry.source) return 'skip';
  if (entry.weak_citation || entry.inference_note || entry.conflict) return 'proxy';
  const tier = (entry.source && entry.source.tier) || 4;
  if (tier === 3) return 'proxy';
  if (tier <= 2) return 'direct';
  return 'skip';
}

export function computeConfidence(iso: string, d: any): ConfidenceResult {
  const pc = PC[(iso || '').toUpperCase()];
  const prov: Record<string, any> = (d && d.data_provenance) || {};
  let direct = 0, proxy = 0;
  const weak: string[] = [];
  for (const [field, entry] of Object.entries(prov)) {
    if (field.includes('(')) continue;          // operation-log entries, not value claims
    const k = classify(entry);
    if (k === 'direct') direct++;
    else if (k === 'proxy') { proxy++; weak.push(field); }
  }
  const gap = pc ? (pc.gap || 0) : 0;
  const coverage = pc ? (pc.coverage || 0) : (direct + proxy ? Math.round((direct / (direct + proxy + gap)) * 100) : 0);
  const proxyShare = direct + proxy ? proxy / (direct + proxy) : 0;
  const score = Math.max(0, Math.min(100, Math.round(coverage * (1 - 0.4 * proxyShare))));
  return {
    score, band: confidenceBand(score), coverage,
    breakdown: { direct, proxy, gap },
    weakest: weak.slice(0, 4).map(f => f.replace(/_/g, ' ').replace(/\./g, ' / ')),
  };
}
