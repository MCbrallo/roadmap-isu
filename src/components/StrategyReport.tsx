// Branded, print-grade 15-year communication strategy report. It mirrors the country
// dossier's editorial printKit so the exported PDF is elegant, ordered and well-explained —
// deliberately distinct from the interactive web view. window.print() -> Save as PDF.
import React from 'react';
import { resolveByISO3 } from '@/lib/countryRegistry';
import { resolveCountryDossier } from '@/lib/dossierResolver';
import { computeRisk } from '@/lib/riskModel';
import { reachByChannel, fmtReach } from '@/lib/reachModel';
import { priorityScore, fmtUsd } from '@/lib/costModel';
import { computeConfidence } from '@/lib/confidence';
import { getStakeholderProfile } from '@/lib/stakeholderResolver';
import { getMediaConsumption } from '@/lib/mediaConsumption';
import { getMediaOutlets } from '@/lib/mediaOutlets';
import { assessReadiness, pickQuickWins, buildChannelRoadmap } from '@/lib/strategyOps';
import type { ComposedStrategy, PhaseOutput } from '@/lib/strategyComposer';
import { color, riskColor } from '@/lib/design/tokens';
import { Radar, HBars, Donut, StanceBar, Timeline } from '@/components/report/figures';
import { ReportShell, Cover, RPage, SectionTitle, StatGrid, Callout, DataTable, Prose, SourceList, FigCaption } from '@/components/report/printKit';
import { GLOSSARY, GLOSSARY_ORDER, SKM_BOX_LABELS } from '@/lib/glossary';

const CAP = (s?: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
const RISK_SHORT: Record<string, string> = { censorship: 'Censorship', pushback: 'Distrust', reach_gap: 'Reach gap', economic: 'Economy', data_confidence: 'Evidence' };

function PhasePage({ s, p, idx, channelRationale }: { s: ComposedStrategy; p: PhaseOutput; idx: number; channelRationale?: string }) {
  return (
    <RPage name={s.countryName} section={`Phase ${p.phaseNumber} · ${p.title}`} pageNo={5 + idx}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
        <span style={{ fontSize: 34, fontWeight: 600, color: color.ink, letterSpacing: '-0.02em', lineHeight: 1 }}>{p.phaseNumber}</span>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: '-0.01em', color: color.ink }}>{p.title}</div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: color.muted }}>{p.timeline}</div>
        </div>
      </div>
      <div style={{ fontSize: 8.5, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: color.muted, margin: '6px 0 2px' }}>Why this phase, and why now</div>
      <Prose>{p.whyThisPhaseHere}</Prose>
      <Prose><strong>Goal.</strong> {p.goal}</Prose>

      <SectionTitle n={`${p.phaseNumber}.1`} title="How to communicate" tone={color.info} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Callout tone={color.info} title="Lead channels" items={p.channels.primary.length ? p.channels.primary : ['None recorded']} />
        <Callout tone={color.success} title="Messengers" items={(p.messengers.types.length ? p.messengers.types : ['None recorded'])} />
      </div>
      {(p.channels.secondary.length > 0 || p.channels.deprioritize.length > 0) && (
        <Prose>
          {p.channels.secondary.length > 0 && <>Also use {p.channels.secondary.join(', ')}. </>}
          {p.channels.deprioritize.length > 0 && <>Avoid here: {p.channels.deprioritize.join(', ')}. </>}
          {channelRationale}
        </Prose>
      )}
      {p.messengers.named.length > 0 && <Prose><strong>Named messengers.</strong> {p.messengers.named.map(n => n.name).join(', ')}.</Prose>}

      <SectionTitle n={`${p.phaseNumber}.2`} title="The plays in full" />
      <Prose>A play is a single, repeatable communication tactic, with a defined benefit, timeline and channel.</Prose>
      {p.plays.slice(0, 7).map((pl, j) => (
        <div key={j} style={{ marginBottom: 12, borderTop: j > 0 ? `1px solid ${color.line}` : 'none', paddingTop: j > 0 ? 10 : 0, breakInside: 'avoid' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: color.ink }}>{pl.strategy_name}</span>
            <span style={{ fontSize: 8.5, fontWeight: 700, color: color.muted, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>{pl.timeline}</span>
          </div>
          <div style={{ fontSize: 10.5, color: color.inkSoft, lineHeight: 1.55, marginTop: 3 }}><strong>What it delivers.</strong> {pl.tangible_benefit}.</div>
          {pl.detailed_description && <div style={{ fontSize: 10.5, color: color.inkSoft, lineHeight: 1.55, marginTop: 3 }}>{pl.detailed_description}</div>}
          {pl.communication_media && <div style={{ fontSize: 9.5, color: color.muted, marginTop: 3 }}>Deployed through {pl.communication_media}.</div>}
          {pl.notes && <div style={{ fontSize: 9.5, color: color.muted, fontStyle: 'italic', marginTop: 3 }}>Note: {pl.notes}</div>}
          {Array.isArray(pl.teitas_pillars) && pl.teitas_pillars.length > 0 && <div style={{ fontSize: 8.5, color: color.muted, marginTop: 3 }}>TEITAS pillars (ethics check): {pl.teitas_pillars.join(', ')}.</div>}
          {Array.isArray(pl.skm_boxes) && pl.skm_boxes.length > 0 && <div style={{ fontSize: 8.5, color: color.muted, marginTop: 2 }}>Audience segments: {(pl.skm_boxes as any[]).map(b => SKM_BOX_LABELS[Number(b)] || `box ${b}`).join('; ')}.</div>}
        </div>
      ))}

      {p.risks.length > 0 && <Callout tone={color.danger} title="Watch in this phase" items={p.risks.slice(0, 3)} />}
      <Prose><strong>By the end of this phase.</strong> {p.expectedOutcome}</Prose>
    </RPage>
  );
}

export default function StrategyReport({ strategy: s }: { strategy: ComposedStrategy }) {
  if (!s) return null;
  const iso2 = (resolveByISO3(s.iso3)?.iso2 || s.iso2 || '').toLowerCase();
  const date = new Date(s.generatedAt).toISOString().split('T')[0];
  const kf = s.keyFigures;

  // Engine figures, recomputed for the report (same helpers the web view uses).
  const doss = resolveCountryDossier(s.iso3);
  const risk = computeRisk(s.iso3, doss);
  const reach = reachByChannel(doss, s.iso3);
  const prio = priorityScore(doss, kf.cfiScore ?? 0, reach);
  const conf = computeConfidence(s.iso3, doss);
  const sp = getStakeholderProfile(s.iso3);
  const media = getMediaConsumption(s.iso3);
  const outlets = getMediaOutlets(s.iso3);
  const readiness = assessReadiness(s, { measuredChannels: !!media });
  const quickWins = pickQuickWins(s, 5);
  const channelPlan = buildChannelRoadmap(s);
  const reachItems = reach.channels.filter((c: any) => c.reach != null).map((c: any) => ({ label: c.label, value: c.reach as number, note: '' }));
  const radarAxes = risk.dimensions.map((x: any) => ({ label: RISK_SHORT[x.key] || x.label, value: x.score }));

  const verdictTone = readiness.verdict === 'ready' ? color.success : readiness.verdict === 'validate' ? color.warn : color.danger;
  const roleWord: Record<string, string> = { primary: 'Lead', secondary: 'Also', avoid: 'Avoid', none: '·' };

  const phaseCount = s.phases.length;
  const measuredAvailable = !!(media && media.forNews.length) || !!(outlets && outlets.trusted.length);

  // Section 4 numbers itself off the blocks that actually render, so a skipped 4.2 never leaves a gap.
  let s4 = 0; const n4 = () => `4.${++s4}`;

  return (
    <ReportShell>
      {/* COVER */}
      <Cover iso2={iso2} name={s.countryName} date={date}
        kicker="Fifteen Year Communication Roadmap"
        title={s.countryName}
        subtitle={s.thesis}
        badges={[
          { label: 'Feasibility (CFI)', value: kf.cfiScore == null ? 'n/a' : String(kf.cfiScore), tone: kf.cfiScore == null ? color.muted : kf.cfiScore >= 50 ? color.success : kf.cfiScore >= 30 ? color.warn : color.danger },
          { label: 'Confidence', value: String(conf.score), tone: conf.score >= 70 ? color.success : conf.score >= 45 ? color.warn : color.danger },
          { label: 'Readiness', value: String(readiness.score), tone: verdictTone },
          { label: 'Comm. risk', value: String(risk.overall), tone: riskColor(risk.overall) },
        ]} />

      {/* P1 · HOW TO READ THIS REPORT */}
      <RPage name={s.countryName} section="How to read this report" pageNo={2}>
        <SectionTitle n="0" title="How to read this report" tone={color.accent} />
        <Prose>This report scores and sequences a fifteen year communication plan from sourced country data, with no AI and no fabrication. Here is what each score and framework means and how to read it.</Prose>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '11px 22px', marginTop: 8 }}>
          {GLOSSARY_ORDER.map(k => {
            const g = GLOSSARY[k];
            return (
              <div key={k} style={{ breakInside: 'avoid' }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: color.ink }}>{g.term}{g.expansion ? <span style={{ fontWeight: 400, color: color.muted }}> ({g.expansion})</span> : null}</div>
                <div style={{ fontSize: 9.5, color: color.inkSoft, lineHeight: 1.5, marginTop: 1 }}>{g.short}</div>
              </div>
            );
          })}
        </div>
      </RPage>

      {/* P2 · CONTEXT & PROVENANCE */}
      <RPage name={s.countryName} section="Context & Provenance" pageNo={3}>
        <Callout tone={verdictTone} title={`Verdict · ${readiness.label}`}>
          <Prose>{readiness.summary}</Prose>
        </Callout>

        <SectionTitle n="1.1" title="The country at a glance" />
        <StatGrid cols={4} stats={[
          { label: 'Feasibility (CFI)', value: kf.cfiScore ?? '—', sub: kf.cfiScore == null ? 'no reliable data' : kf.cfiTier?.name },
          { label: 'Internet', value: kf.internetPenetration != null ? Math.round(kf.internetPenetration) : 'n/a', unit: kf.internetPenetration != null ? '%' : '' },
          { label: 'Trust', value: CAP(kf.institutionalTrust || '') || 'n/a' },
          { label: 'Comm. risk', value: risk.overall, unit: '/100' },
        ]} />
        <Prose>{s.intelligence.environmentSummary}</Prose>
        {kf.agencyName && <Prose><strong>Space posture.</strong> {kf.agencyName}{kf.agencyEstablished ? ` (est. ${kf.agencyEstablished})` : ''}.{kf.keyMissions.length > 0 ? ` Key missions: ${kf.keyMissions.slice(0, 3).join('; ')}.` : ''}</Prose>}

        <SectionTitle n="1.2" title="How this roadmap was built" tone={color.accent} />
        <Prose>It is generated deterministically, with no AI and no fabrication. It blends two sourced inputs: {s.countryName}&apos;s classification as a <strong>Tier {s.tier} {s.archetypeLabel}</strong> profile, and its evidence dossier. You then set four levers: a <strong>{s.actorLabel}</strong> pursuing <strong>{s.objectivesLabels.join(', ')}</strong>, at <strong>{s.ambition}</strong> ambition and <strong>{s.riskTolerance}</strong> risk tolerance. Localization depth ({s.localization}) is read from the country&apos;s own languages.</Prose>
        {s.whyThisStrategy.length > 0 && <Callout tone={color.accent} title="What shaped this roadmap" items={s.whyThisStrategy.slice(0, 5)} />}
        {s.dataGaps.length > 0 && <Callout tone={color.warn} title="Known data gaps (treat as provisional)" items={s.dataGaps.slice(0, 4)} />}
      </RPage>

      {/* START HERE · quick wins + first 12 months */}
      <RPage name={s.countryName} section="Start Here">
        <SectionTitle n="2.1" title="Quick wins to start now" tone={color.success} />
        <Prose>The plays with the most impact, the fastest and the lowest cost, pulled from across the fifteen years. Begin here while the longer arc gets organised.</Prose>
        {quickWins.length > 0
          ? <DataTable cols={[{ key: 'p', label: '#', w: '8%' }, { key: 'n', label: 'Play' }, { key: 'b', label: 'Why it pays off early' }]}
              rows={quickWins.map((qw, i) => ({ p: i + 1, n: qw.play.strategy_name, b: qw.play.tangible_benefit }))} />
          : <Prose>No distinct quick wins surfaced for this configuration.</Prose>}

        <SectionTitle n="2.2" title="The first 12 months" />
        <DataTable cols={[{ key: 'a', label: 'Move' }, { key: 'r', label: 'Why' }, { key: 't', label: 'When', align: 'right', w: '14%' }]}
          rows={s.firstYear.immediateMoves.slice(0, 6).map(m => ({ a: m.action, r: m.rationale, t: m.timeline }))} />
        {s.firstYear.firstActors.filter(a => a.actor).length > 0 && (
          <Prose><strong>Priority contacts.</strong> {s.firstYear.firstActors.filter(a => a.actor).map(a => a.actor!.name).join(', ')}.</Prose>
        )}
      </RPage>

      {/* START HERE · validation + success indicators */}
      {(s.firstYear.validationItems.length > 0 || s.firstYear.successIndicators.length > 0) && (
        <RPage name={s.countryName} section="Start Here">
          <SectionTitle n="2.3" title="Before you commit budget" tone={color.warn} />
          {s.firstYear.validationItems.length > 0 && (
            <Callout tone={color.warn} title="Validate before you commit budget" items={s.firstYear.validationItems.map(v => v.item).slice(0, 6)} />
          )}
          {s.firstYear.successIndicators.length > 0 && (
            <Callout tone={color.success} title="What good looks like (success indicators)" items={s.firstYear.successIndicators.slice(0, 6)} />
          )}
        </RPage>
      )}

      {/* THE ARC · overview + why each phase */}
      <RPage name={s.countryName} section="The Fifteen Year Roadmap">
        <SectionTitle n="3" title="The arc, at a glance" />
        <Prose>The roadmap runs in three phases over fifteen years, each building on the last: first legitimacy, then public embedding, then permanence. Each phase is a precondition for the next, so skipping one removes the foundation the next stands on.</Prose>
        <div style={{ marginTop: 14 }}>
          <Timeline phases={s.phases.map(p => ({ number: p.phaseNumber, title: p.title, timeline: p.timeline }))} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${s.phases.length}, 1fr)`, gap: 16, marginTop: 24 }}>
          {s.phases.map((p, i) => (
            <div key={i} style={{ breakInside: 'avoid' }}>
              <div style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: color.muted, marginBottom: 5 }}>Phase {p.phaseNumber} · why now</div>
              <div style={{ fontSize: 10.5, color: color.inkSoft, lineHeight: 1.55 }}>{p.whyThisPhaseHere}</div>
            </div>
          ))}
        </div>
      </RPage>
      {s.phases.map((p, i) => (
        <PhasePage key={i} s={s} p={p} idx={i + 1} channelRationale={p.channels.rationale} />
      ))}

      {/* CHANNELS & STAKEHOLDERS */}
      <RPage name={s.countryName} section="Channels & Stakeholders" pageNo={6 + phaseCount}>
        {channelPlan.channels.length > 0 && (
          <>
            <SectionTitle n={n4()} title="Channel roadmap by phase" tone={color.info} />
            <Prose>Which channels carry the message in each phase, at a glance.</Prose>
            <DataTable
              cols={[{ key: 'ch', label: 'Channel' }, ...s.phases.map(p => ({ key: `p${p.phaseNumber}`, label: `Phase ${p.phaseNumber}`, align: 'right' as const }))]}
              rows={channelPlan.channels.slice(0, 12).map(ch => {
                const row: any = { ch: CAP(ch) };
                channelPlan.roles[ch].forEach((role, ci) => { row[`p${ci + 1}`] = roleWord[role] || '·'; });
                return row;
              })} />
          </>
        )}

        {measuredAvailable && (
          <>
            <SectionTitle n={n4()} title="Measured audience behaviour" tone={color.success} />
            <Prose>Real, named evidence for {s.countryName} from the Reuters Institute Digital News Report. Use it to ground the modelled channel plan above.</Prose>
            <div style={{ display: 'grid', gridTemplateColumns: media && outlets && outlets.trusted.length ? '1fr 1fr' : '1fr', gap: 16 }}>
              {media && media.forNews.length > 0 && (
                <div>
                  <div style={{ fontSize: 8.5, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: color.muted, marginBottom: 6 }}>Platforms used for news</div>
                  <HBars items={media.forNews.slice(0, 6).map((x: any) => ({ label: x.name, value: x.pct, note: '' }))} fmt={(v: number) => `${v}%`} />
                </div>
              )}
              {outlets && outlets.trusted.length > 0 && (
                <div>
                  <div style={{ fontSize: 8.5, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: color.muted, marginBottom: 6 }}>Most trusted outlets</div>
                  <DataTable cols={[{ key: 'n', label: 'Outlet' }, { key: 't', label: 'Net trust', align: 'right' }]}
                    rows={outlets.trusted.slice(0, 5).map((o: any) => ({ n: o.name, t: o.net != null ? `${o.net > 0 ? '+' : ''}${o.net}` : 'n/a' }))} />
                </div>
              )}
            </div>
            <div style={{ fontSize: 8.5, color: color.muted, fontStyle: 'italic', marginTop: 6 }}>MEASURED · Reuters Institute Digital News Report. Net trust = trust minus distrust.</div>
          </>
        )}

        {s.stakeholderActivation.length > 0 && (
          <>
            <SectionTitle n={n4()} title="Stakeholder map" />
            {sp && (
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 10 }}>
                <Donut size={104} centerTop={`${sp.archetype.skm_distribution.supporters_pct}%`} centerSub="SUPPORT"
                  segments={[{ value: sp.archetype.skm_distribution.supporters_pct, color: color.success, label: 'Support' }, { value: sp.archetype.skm_distribution.neutral_pct, color: color.faint, label: 'Neutral' }, { value: sp.archetype.skm_distribution.opponents_pct, color: color.danger, label: 'Oppose' }]} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: color.muted, marginBottom: 6 }}>Public stance</div>
                  <StanceBar segments={[{ value: sp.archetype.skm_distribution.supporters_pct, color: color.success }, { value: sp.archetype.skm_distribution.neutral_pct, color: color.faint }, { value: sp.archetype.skm_distribution.opponents_pct, color: color.danger }]} />
                  <div style={{ fontSize: 9, color: color.muted, marginTop: 5 }}>{sp.archetype.skm_distribution.supporters_pct}% supportive · {sp.archetype.skm_distribution.neutral_pct}% neutral · {sp.archetype.skm_distribution.opponents_pct}% opposed</div>
                </div>
              </div>
            )}
            <DataTable cols={[{ key: 'n', label: 'Organisation' }, { key: 't', label: 'Type' }, { key: 'r', label: 'Why it matters' }]}
              rows={s.stakeholderActivation.slice(0, 10).map(sa => ({ n: sa.actor.name, t: sa.actor.type.replace(/_/g, ' '), r: sa.whyMatters }))} />
          </>
        )}
      </RPage>

      {/* RISK, EVIDENCE & SOURCES */}
      <RPage name={s.countryName} section="Risk, Evidence & Sources" pageNo={7 + phaseCount}>
        <SectionTitle n="5.1" title="Communication risk & reach" tone={color.danger} />
        <FigCaption>How exposed each communication dimension is, 0 to 100, where higher is worse</FigCaption>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 18, alignItems: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Radar axes={radarAxes} /></div>
          <div>
            {risk.dimensions.map((dim: any) => (
              <div key={dim.key} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0' }}>
                <span style={{ width: '44%', fontSize: 10, color: color.inkSoft }}>{dim.label}</span>
                <div style={{ flex: 1, height: 7, background: color.lineSoft, borderRadius: 999 }}><div style={{ width: `${dim.score}%`, height: '100%', background: riskColor(dim.score), borderRadius: 999 }} /></div>
                <span style={{ width: 22, textAlign: 'right', fontSize: 10, fontWeight: 700, color: riskColor(dim.score) }}>{dim.score}</span>
              </div>
            ))}
            <div style={{ fontSize: 9, color: color.muted, marginTop: 6 }}>Overall communication risk index <strong style={{ color: riskColor(risk.overall) }}>{risk.overall}/100</strong>.</div>
          </div>
        </div>
        {reachItems.length > 0 && (
          <>
            <FigCaption chip="modelled">Reach by channel, the largest audience each can plausibly reach</FigCaption>
            <HBars items={reachItems} fmt={fmtReach} />
            <div style={{ fontSize: 8, color: color.muted, fontStyle: 'italic', marginTop: 4 }}>{reach.reachBasis}. Peak reach {fmtReach(reach.peak?.reach)} via {reach.peak?.label?.toLowerCase() || 'available channels'}, modelled cost {fmtUsd(prio.costPer1k)} per thousand (indexed to local GDP). Reach and cost are modelled estimates, so validate locally before budgeting.</div>
          </>
        )}
        {s.antiPatterns.length > 0 && <Callout tone={color.danger} title="Anti-patterns to avoid" items={s.antiPatterns.slice(0, 5).map(ap => `${ap.condition}: ${ap.guidance}`)} />}

        <SectionTitle n="5.2" title="Evidence & confidence" />
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', marginBottom: 10 }}>
          <Donut size={108} centerTop={String(conf.score)} centerSub="CONFIDENCE"
            segments={[{ value: conf.breakdown.direct, color: color.direct, label: 'Direct' }, { value: conf.breakdown.proxy, color: color.proxy, label: 'Proxy' }, { value: conf.breakdown.gap, color: color.gap, label: 'Gap' }]} />
          <div style={{ flex: 1, fontSize: 10.5, color: color.inkSoft, lineHeight: 1.6 }}>
            <div><span style={{ color: color.direct, fontWeight: 700 }}>● Direct evidence</span> {conf.breakdown.direct} fields measured by an official or survey source.</div>
            <div><span style={{ color: color.proxy, fontWeight: 700 }}>● Proxy / inference</span> {conf.breakdown.proxy} fields from regional or indirect data.</div>
            <div><span style={{ color: color.gap, fontWeight: 700 }}>● Honest gap</span> {conf.breakdown.gap} fields with no authoritative source.</div>
            <div style={{ marginTop: 6, color: color.muted }}>Sourced coverage {conf.coverage}% of gate-enforced fields. Reach and cost figures are modelled estimates.</div>
          </div>
        </div>

        <SectionTitle n="5.3" title="References" />
        <SourceList sources={s.evidenceSources.map(src => ({ title: src.label, publisher: src.type, year: src.year ? Number(src.year) : null }))} />
      </RPage>
    </ReportShell>
  );
}
