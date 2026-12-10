// Print-crisp SVG figures for the reports. No animation, no deps - render identically on screen
// and in PDF. All sized via viewBox so they scale cleanly. Colors from design tokens.
import React from 'react';
import { color, riskColor } from '@/lib/design/tokens';

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg - 90) * (Math.PI / 180);
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

// ── Semicircular gauge (CFI, confidence) ──────────────────────────────────────
export function Gauge({ value, max = 100, label, sub, tone, size = 150 }: { value: number; max?: number; label: string; sub?: string; tone?: string; size?: number }) {
  const v = Math.max(0, Math.min(max, value));
  const pct = v / max;
  const r = 56, cx = 80, cy = 76, sw = 13;
  const arc = (frac: number) => {
    const [sx, sy] = polar(cx, cy, r, -90);
    const [ex, ey] = polar(cx, cy, r, -90 + frac * 180);
    // Gauge sweep is always ≤180°, so large-arc-flag is always 0. (Using frac>0.5 here drew
    // the reflex arc and split the stroke into disconnected blobs.)
    return `M ${sx} ${sy} A ${r} ${r} 0 0 1 ${ex} ${ey}`;
  };
  const c = tone || (pct >= 0.66 ? color.success : pct >= 0.4 ? color.warn : color.danger);
  return (
    <svg viewBox="0 0 160 104" width={size} height={size * 0.65} style={{ display: 'block' }}>
      <path d={arc(1)} fill="none" stroke={color.lineSoft} strokeWidth={sw} strokeLinecap="round" />
      <path d={arc(pct)} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" />
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize={30} fontWeight={700} fill={color.ink} letterSpacing="-0.02em">{Math.round(v)}</text>
      <text x={cx} y={cy + 13} textAnchor="middle" fontSize={9} fill={color.faint}>/ {max}</text>
      <text x={cx} y={98} textAnchor="middle" fontSize={9} fontWeight={700} fill={color.muted} letterSpacing="0.08em">{label.toUpperCase()}</text>
    </svg>
  );
}

// ── Radar (risk dimensions) ──────────────────────────────────────────────────
export function Radar({ axes, size = 230, tone = color.danger }: { axes: { label: string; value: number }[]; size?: number; tone?: string }) {
  const cx = 130, cy = 120, R = 78, n = axes.length || 1;
  const ring = (frac: number) => axes.map((_, i) => polar(cx, cy, R * frac, (i * 360) / n).join(',')).join(' ');
  const pts = axes.map((a, i) => polar(cx, cy, R * (Math.max(0, Math.min(100, a.value)) / 100), (i * 360) / n).join(',')).join(' ');
  return (
    <svg viewBox="0 0 260 240" width={size} height={size * 0.92} style={{ display: 'block' }}>
      {[0.25, 0.5, 0.75, 1].map((f, i) => <polygon key={i} points={ring(f)} fill="none" stroke={color.lineSoft} strokeWidth={1} />)}
      {axes.map((_, i) => { const [x, y] = polar(cx, cy, R, (i * 360) / n); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke={color.lineSoft} strokeWidth={1} />; })}
      <polygon points={pts} fill={tone + '22'} stroke={tone} strokeWidth={2} />
      {axes.map((a, i) => { const [x, y] = polar(cx, cy, R * (a.value / 100), (i * 360) / n); return <circle key={i} cx={x} cy={y} r={2.6} fill={tone} />; })}
      {axes.map((a, i) => {
        const [x, y] = polar(cx, cy, R + 16, (i * 360) / n);
        return <text key={i} x={x} y={y} textAnchor={x < cx - 5 ? 'end' : x > cx + 5 ? 'start' : 'middle'} dominantBaseline="middle" fontSize={7.5} fontWeight={600} fill={color.muted}>{a.label}</text>;
      })}
    </svg>
  );
}

// ── Horizontal bars (channel reach / cost) ────────────────────────────────────
export function HBars({ items, max, fmt = (n: number) => String(n), size = 320 }: { items: { label: string; value: number; tone?: string; note?: string }[]; max?: number; fmt?: (n: number) => string; size?: number }) {
  const m = max || Math.max(1, ...items.map(i => i.value));
  const rowH = 26, padL = 110, w = 460, barW = w - padL - 70;
  const h = items.length * rowH + 6;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ display: 'block', maxWidth: size * 1.6 }}>
      {items.map((it, i) => {
        const y = i * rowH + 6, bw = Math.max(1, (it.value / m) * barW);
        return (
          <g key={i}>
            <text x={padL - 8} y={y + 11} textAnchor="end" fontSize={9} fontWeight={600} fill={color.inkSoft} dominantBaseline="middle">{it.label}</text>
            <rect x={padL} y={y + 3} width={barW} height={13} fill={color.lineSoft} rx={3} />
            <rect x={padL} y={y + 3} width={bw} height={13} fill={it.tone || color.accent} rx={3} />
            <text x={padL + bw + 6} y={y + 11} fontSize={9} fontWeight={700} fill={color.ink} dominantBaseline="middle">{fmt(it.value)}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Donut (risk spread / stance) ──────────────────────────────────────────────
export function Donut({ segments, size = 130, centerTop, centerSub }: { segments: { value: number; color: string; label: string }[]; size?: number; centerTop?: string; centerSub?: string }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const cx = 70, cy = 70, r = 52, sw = 22;
  let acc = 0;
  const circ = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} style={{ display: 'block' }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color.lineSoft} strokeWidth={sw} />
      {segments.map((s, i) => {
        const frac = s.value / total, dash = frac * circ;
        const el = <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={sw}
          strokeDasharray={`${dash} ${circ - dash}`} strokeDashoffset={-acc * circ} transform={`rotate(-90 ${cx} ${cy})`} />;
        acc += frac; return el;
      })}
      {centerTop && <text x={cx} y={cy - 2} textAnchor="middle" fontSize={20} fontWeight={700} fill={color.ink}>{centerTop}</text>}
      {centerSub && <text x={cx} y={cy + 13} textAnchor="middle" fontSize={8} fill={color.faint} letterSpacing="0.06em">{centerSub}</text>}
    </svg>
  );
}

// ── Stance / segmented bar ────────────────────────────────────────────────────
export function StanceBar({ segments, height = 12 }: { segments: { value: number; color: string }[]; height?: number }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  return (
    <div style={{ display: 'flex', height, borderRadius: 999, overflow: 'hidden', background: color.lineSoft }}>
      {segments.map((s, i) => <div key={i} style={{ width: `${(s.value / total) * 100}%`, background: s.color }} />)}
    </div>
  );
}

// ── Roadmap timeline (3-phase band) ───────────────────────────────────────────
export function Timeline({ phases }: { phases: { number: number; title: string; timeline: string }[] }) {
  const tones = [color.info, '#0891B2', color.success];
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {phases.map((p, i) => (
        <div key={i} style={{ flex: 1, position: 'relative' }}>
          <div style={{ height: 6, background: tones[i % 3], borderRadius: 999 }} />
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 8, fontWeight: 800, letterSpacing: '0.08em', color: tones[i % 3], textTransform: 'uppercase' }}>Phase {p.number} · {p.timeline}</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: color.ink, marginTop: 2, lineHeight: 1.25 }}>{p.title}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export { riskColor };
