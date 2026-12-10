// Print design kit: cover page, A4 page frame with running header/footer + page numbers,
// section titles, stat grids, callouts, tables, source lists. Editorial, board-ready.
import React from 'react';
import { color } from '@/lib/design/tokens';

export const REPORT_FONT = 'var(--font-display), system-ui, sans-serif';

export function ReportShell({ children }: { children: React.ReactNode }) {
  return <div className="print-page" style={{ fontFamily: REPORT_FONT, color: color.ink, background: '#FFFFFF', lineHeight: 1.5 }}>{children}</div>;
}

export function Cover({ iso2, kicker, title, subtitle, name, badges, date }: {
  iso2?: string | null; kicker: string; title: string; subtitle?: string; name: string;
  badges?: { label: string; value: string; tone?: string }[]; date: string;
}) {
  return (
    <div style={{ minHeight: '24cm', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '8px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `2px solid ${color.ink}`, paddingBottom: 12 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="ROADMAP" style={{ height: 20, width: 'auto', objectFit: 'contain' }} />
          <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.04em' }}>ROADMAP<span style={{ fontWeight: 400, fontStyle: 'italic' }}> project</span></span>
        </span>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: color.muted }}>Confidential · Internal</span>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '40px 0' }}>
        {iso2 && <img src={`https://flagcdn.com/w160/${iso2.toLowerCase()}.png`} alt="" style={{ width: 96, height: 60, objectFit: 'cover', border: `1px solid ${color.line}`, marginBottom: 28 }} />}
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.18em', textTransform: 'uppercase', color: color.muted, marginBottom: 14 }}>{kicker}</div>
        <h1 style={{ fontSize: 58, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 0.98, margin: 0 }}>{title}</h1>
        {subtitle && <p style={{ fontSize: 16, color: color.inkSoft, marginTop: 18, maxWidth: '70%', lineHeight: 1.5 }}>{subtitle}</p>}
        {badges && badges.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${badges.length}, 1fr)`, border: `1px solid ${color.line}`, borderRadius: 12, overflow: 'hidden', marginTop: 30 }}>
            {badges.map((b, i) => (
              <div key={i} style={{ padding: '14px 16px', borderRight: i < badges.length - 1 ? `1px solid ${color.line}` : 'none' }}>
                <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: color.muted, marginBottom: 6 }}>{b.label}</div>
                <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', color: b.tone || color.ink }}>{b.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: color.muted, textTransform: 'uppercase', letterSpacing: '0.1em', borderTop: `1px solid ${color.line}`, paddingTop: 12 }}>
        <span>{name} Intelligence</span><span>Generated {date}</span>
      </div>
    </div>
  );
}

export function RPage({ children, name, section, first }: { children: React.ReactNode; name: string; section: string; pageNo?: number; first?: boolean }) {
  return (
    <div className="report-page" style={{ breakBefore: first ? 'auto' : 'page', paddingTop: first ? 0 : 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `2px solid ${color.ink}`, paddingBottom: 8, marginBottom: 18 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" style={{ height: 14, width: 'auto', objectFit: 'contain' }} />
          <h2 style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>{name}</h2>
        </span>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: color.muted }}>{section}</span>
      </div>
      {children}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8.5, color: color.faint, textTransform: 'uppercase', letterSpacing: '0.1em', borderTop: `1px solid ${color.line}`, paddingTop: 8, marginTop: 22 }}>
        <span>ROADMAP Project · {name}</span><span>{section}</span>
      </div>
    </div>
  );
}

export function SectionTitle({ n, title, tone = color.ink }: { n?: string; title: string; tone?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, borderBottom: `1px solid ${color.line}`, paddingBottom: 6, margin: '20px 0 12px' }}>
      {n && <span style={{ fontSize: 11, fontWeight: 800, color: tone, fontFamily: 'var(--font-mono, monospace)' }}>{n}</span>}
      <span style={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: tone }}>{title}</span>
    </div>
  );
}

export function StatGrid({ stats, cols }: { stats: { label: string; value: React.ReactNode; unit?: string; sub?: string; accent?: string }[]; cols?: number }) {
  const c = cols || stats.length;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${c}, 1fr)`, border: `1px solid ${color.line}`, borderRadius: 10, overflow: 'hidden', breakInside: 'avoid' }}>
      {stats.map((s, i) => (
        <div key={i} style={{ padding: '11px 13px', borderRight: (i + 1) % c !== 0 ? `1px solid ${color.line}` : 'none', borderTop: i >= c ? `1px solid ${color.line}` : 'none' }}>
          <div style={{ fontSize: 8.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: color.muted, marginBottom: 5 }}>{s.label}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
            <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: s.accent || color.ink }}>{s.value}</span>
            {s.unit && <span style={{ fontSize: 10, color: color.muted, fontWeight: 600 }}>{s.unit}</span>}
          </div>
          {s.sub && <div style={{ fontSize: 8.5, color: color.faint, marginTop: 3 }}>{s.sub}</div>}
        </div>
      ))}
    </div>
  );
}

export function Callout({ tone = color.ink, title, items, children }: { tone?: string; title: string; items?: string[]; children?: React.ReactNode }) {
  return (
    <div style={{ border: `1px solid ${tone}33`, borderLeft: `3px solid ${tone}`, background: tone + '08', borderRadius: '0 8px 8px 0', padding: '11px 14px', marginBottom: 10, breakInside: 'avoid' }}>
      <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: tone, marginBottom: 6 }}>{title}</div>
      {items && <ul style={{ margin: 0, paddingLeft: 16, fontSize: 11, color: color.inkSoft, lineHeight: 1.55 }}>{items.map((it, i) => <li key={i} style={{ marginBottom: 3 }}>{it}</li>)}</ul>}
      {children}
    </div>
  );
}

export function DataTable({ cols, rows }: { cols: { key: string; label: string; w?: string; align?: 'left' | 'right' }[]; rows: any[] }) {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10.5 }}>
      <thead>
        <tr>{cols.map(c => <th key={c.key} style={{ textAlign: c.align || 'left', fontSize: 8.5, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: color.muted, padding: '6px 8px', borderBottom: `1.5px solid ${color.ink}`, width: c.w }}>{c.label}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{cols.map(c => <td key={c.key} style={{ textAlign: c.align || 'left', padding: '6px 8px', borderBottom: `1px solid ${color.line}`, color: color.inkSoft, verticalAlign: 'top' }}>{r[c.key]}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <p style={{ fontSize: 11.5, color: color.inkSoft, lineHeight: 1.62, margin: '0 0 10px' }}>{children}</p>;
}

// Small provenance chip so a figure or section header carries its evidence basis on the page itself.
export function Chip({ kind }: { kind: 'measured' | 'modelled' | 'proxy' }) {
  const map = {
    measured: { c: '#047857', bg: '#ECFDF5', bd: '#A7F3D0', t: 'MEASURED' },
    modelled: { c: '#1D4ED8', bg: '#EFF4FF', bd: '#DCE6FB', t: 'MODELLED' },
    proxy: { c: '#B45309', bg: '#FFFBEB', bd: '#FDE68A', t: 'PROXY' },
  }[kind];
  return <span style={{ display: 'inline-block', fontSize: 7.5, fontWeight: 800, letterSpacing: '0.09em', color: map.c, background: map.bg, border: `1px solid ${map.bd}`, borderRadius: 999, padding: '1px 7px', verticalAlign: 'middle' }}>{map.t}</span>;
}

// A plain-language caption that sits above a figure so a screenshotted chart still explains itself.
export function FigCaption({ children, chip }: { children: React.ReactNode; chip?: 'measured' | 'modelled' | 'proxy' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7, margin: '12px 0 6px' }}>
      <span style={{ fontSize: 8.5, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: color.muted }}>{children}</span>
      {chip && <Chip kind={chip} />}
    </div>
  );
}

export function SourceList({ sources }: { sources: { title?: string; publisher?: string; year?: number | null; url?: string }[] }) {
  const uniq = Array.from(new Map(sources.filter(Boolean).map(s => [s.url || s.title, s])).values());
  return (
    <div style={{ columns: 2, columnGap: 24 }}>
      {uniq.map((s, i) => (
        <div key={i} style={{ breakInside: 'avoid', marginBottom: 8, fontSize: 9.5, color: color.inkSoft, lineHeight: 1.4 }}>
          <span style={{ fontWeight: 600 }}>{s.title || s.publisher}</span>
          {s.publisher && s.title && <span style={{ color: color.muted }}>, {s.publisher}</span>}{s.year ? <span style={{ color: color.muted }}> ({s.year})</span> : ''}
          {s.url && <div style={{ fontSize: 8, color: '#2563EB', wordBreak: 'break-all' }}>{s.url}</div>}
        </div>
      ))}
    </div>
  );
}
