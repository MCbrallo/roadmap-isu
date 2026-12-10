// Design tokens - the single source of truth for the elegant redesign.
// Evolves the existing Swiss/fintech palette into semantic tokens reused by all new surfaces.

export const color = {
  ink: '#0B1220', inkSoft: '#334155', muted: '#64748B', faint: '#94A3B8',
  line: '#E8EDF6', lineSoft: '#EEF2FA', hairline: '#F1F5FB',
  surface: '#FFFFFF', surfaceMuted: '#F6F8FC', surfaceAlt: '#F8FAFD',
  accent: '#0F172A', accentSoft: '#1E293B',
  blue: '#2563EB', blueHover: '#1D4ED8', blueTint: '#EFF6FF',
  success: '#059669', warn: '#D97706', danger: '#DC2626', info: '#1D4ED8',
  // evidence buckets - match SourceBadge + the data-quality legend
  direct: '#1D4ED8', proxy: '#92400E', gap: '#7E22CE',
} as const;

// Single categorical palette for ALL charts (dashboard, comparison, report figures).
// On-brand, cool, mutually distinct. No earth tones.
export const chart = ['#0F172A', '#2563EB', '#0F766E', '#7E22CE', '#D97706', '#0891B2'] as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 4, md: 8, lg: 14, pill: 999 } as const;
export const shadow = {
  xs: '0 1px 2px rgba(15,23,42,0.04)',
  sm: '0 2px 8px rgba(15,23,42,0.06)',
  md: '0 8px 24px rgba(15,23,42,0.10)',
} as const;
export const font = {
  display: 'var(--font-display), system-ui, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
} as const;
export const motion = { fast: '120ms', med: '200ms', ease: 'cubic-bezier(0.16,1,0.3,1)' } as const;

export const type = {
  label: { fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' as const, color: color.muted },
  section: { fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' as const, color: color.ink },
  kpi: { fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em', color: color.ink },
  body: { fontSize: 13, color: color.ink },
} as const;

// Risk / level -> color. Higher risk score = redder.
export function riskColor(score: number): string {
  return score >= 66 ? color.danger : score >= 33 ? color.warn : color.success;
}
// Categorical trust/level -> color (high good / low bad).
export function levelColor(level?: string): string {
  const l = (level || '').toLowerCase();
  if (/high|good|free|strong/.test(l)) return color.success;
  if (/moderate|medium|partly|satisfactory/.test(l)) return color.warn;
  if (/low|difficult|not_free|very_serious|weak/.test(l)) return color.danger;
  return color.faint;
}
// Confidence band label from a 0-100 score.
export function confidenceBand(score: number): 'high' | 'moderate' | 'low' {
  return score >= 80 ? 'high' : score >= 55 ? 'moderate' : 'low';
}
