// Shared, token-based UI primitives for the redesign. Presentational, no state.
import React from 'react';
import { Info } from 'lucide-react';
import { color, space, radius, shadow, type as T } from '@/lib/design/tokens';

// A small info symbol that reveals a plain-language explanation of a stat on hover or focus.
export function InfoTip({ text, size = 11 }: { text: string; size?: number }) {
  return (
    <span title={text} aria-label={text} tabIndex={0} style={{ display: 'inline-flex', alignItems: 'center', color: color.faint, cursor: 'help', flexShrink: 0 }}>
      <Info size={size} strokeWidth={2} />
    </span>
  );
}

export function Card({ children, pad = space.lg, style }: { children: React.ReactNode; pad?: number; style?: React.CSSProperties }) {
  return (
    <div style={{ background: color.surface, border: `1px solid ${color.line}`, borderRadius: radius.lg, boxShadow: shadow.xs, padding: pad, ...style }}>
      {children}
    </div>
  );
}

export function SectionHeading({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', margin: '22px 0 8px', paddingBottom: 5, borderBottom: `2px solid ${color.ink}` }}>
      <span style={{ ...T.section }}>{title}</span>
      {right}
    </div>
  );
}

export function Pill({ text, tone = color.muted, bg }: { text: string; tone?: string; bg?: string }) {
  return (
    <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: tone, background: bg || 'transparent', border: `1px solid ${tone}33`, borderRadius: radius.sm, padding: '2px 6px', whiteSpace: 'nowrap' }}>
      {text}
    </span>
  );
}

export function Meter({ value, tone = color.accent, height = 6 }: { value: number; tone?: string; height?: number }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div style={{ flex: 1, height, background: color.lineSoft, borderRadius: radius.pill, overflow: 'hidden' }}>
      <div style={{ width: `${v}%`, height: '100%', background: tone, borderRadius: radius.pill, transition: 'width 200ms cubic-bezier(0.16,1,0.3,1)' }} />
    </div>
  );
}

export function KpiStat({ label, value, unit, sub, accent = color.ink, badge, info, compact = false }: {
  label: string; value: React.ReactNode; unit?: string; sub?: string; accent?: string; badge?: React.ReactNode; info?: string; compact?: boolean;
}) {
  return (
    <div style={{ padding: compact ? '6px 8px' : '8px 11px', textAlign: 'left', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: compact ? 2 : 4 }}>
        <span style={{ ...T.label, fontSize: compact ? 7.5 : (T.label as { fontSize?: number }).fontSize, whiteSpace: 'nowrap' }}>{label}</span>
        {info && <InfoTip text={info} size={compact ? 9 : 11} />}
        {badge}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
        <span style={{ fontSize: compact ? 15 : 18, fontWeight: 600, letterSpacing: '-0.02em', color: accent, lineHeight: 1 }}>{value}</span>
        {unit && <span style={{ fontSize: 9.5, color: color.muted, fontWeight: 600 }}>{unit}</span>}
      </div>
      {sub && <div style={{ fontSize: compact ? 8 : 9, color: color.faint, marginTop: compact ? 2 : 3, lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: compact ? 1 : 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{sub}</div>}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div style={{ padding: 28, textAlign: 'center', color: color.muted }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: color.inkSoft, marginBottom: 4 }}>{title}</div>
      {hint && <div style={{ fontSize: 11, color: color.faint }}>{hint}</div>}
    </div>
  );
}
