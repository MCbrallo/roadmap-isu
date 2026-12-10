// Presentation-grade Country Communication Dossier. Engine-powered, chart-rich, board-ready.
// Renders inside the hidden print container; window.print() -> Save as PDF.
import React from 'react';
import { resolveCountryDossier } from '@/lib/dossierResolver';
import { resolveByISO3 } from '@/lib/countryRegistry';
import { calculateCFIDetail, getCFITier } from '@/lib/cfiCalculator';
import { fmtPopulation } from '@/lib/format';
import { computeConfidence } from '@/lib/confidence';
import { computeRisk } from '@/lib/riskModel';
import { reachByChannel, fmtReach } from '@/lib/reachModel';
import { priorityScore, fmtUsd } from '@/lib/costModel';
import { getClassifiedProfile } from '@/lib/profileResolver';
import { getStakeholderProfile } from '@/lib/stakeholderResolver';
import { getRealTemporalHistory } from '@/lib/temporalTrends';
import { getMediaConsumption, mediaConsumptionSource } from '@/lib/mediaConsumption';
import { getMediaOutlets, mediaOutletsSource } from '@/lib/mediaOutlets';
import { getSocioeconomic, scienceBase } from '@/lib/socioeconomic';
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import { color, riskColor } from '@/lib/design/tokens';
import { Gauge, Radar, HBars, Donut, StanceBar } from '@/components/report/figures';
import { ReportShell, Cover, RPage, SectionTitle, StatGrid, Callout, DataTable, Prose, SourceList } from '@/components/report/printKit';
import { GLOSSARY } from '@/lib/glossary';

// The metric terms that actually appear in the country dossier.
const COUNTRY_GLOSSARY_KEYS = ['cfi', 'confidence', 'risk', 'peak_reach', 'cost_per_1k', 'net_trust', 'tier', 'archetype'] as const;

const RISK_SHORT: Record<string, string> = { censorship: 'Censorship', pushback: 'Distrust', reach_gap: 'Reach gap', economic: 'Economy', data_confidence: 'Evidence' };
const CAP = (s?: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
// Align a generated summary's trust adjective to the dossier's sourced trust band, so the
// subtitle never says "low institutional trust" while the trust page says the opposite.
const reconcileTrust = (sum?: string, band?: string | null) =>
  (sum && band) ? sum.replace(/\b(very\s+low|low|moderate|high|very\s+high|strong|weak)\s+institutional\s+trust\b/gi, `${band} institutional trust`) : sum;

export default function CountryReport({ country }: { country: any }) {
  if (!country) return null;
  const iso3 = (country.iso_code || country.meta?.ISO_A3 || country.iso || '').toUpperCase();
  const d: any = (iso3 ? resolveCountryDossier(iso3) : null) || country;
  const name = country._clickedName || country.name || resolveByISO3(iso3)?.name || iso3;
  const iso2 = (resolveByISO3(iso3)?.iso2 || country.meta?.ISO_A2 || '').toLowerCase();
  const date = new Date().toISOString().split('T')[0];

  // Engines
  const cfiDetail = calculateCFIDetail(iso3, d);
  // Unscored countries (observable weight < 50) fall back to 0 ONLY for the
  // engine math; every displayed figure checks cfiNA and reads "no reliable
  // data" instead of a fabricated 0/100.
  const cfiNA = cfiDetail.score === null;
  const cfi = cfiDetail.score ?? 0; const cfiT = getCFITier(cfiDetail.score);
  const conf = computeConfidence(iso3, d);
  const risk = computeRisk(iso3, d);
  const reach = reachByChannel(d, iso3);
  const prio = priorityScore(d, cfi, reach);
  const profile = getClassifiedProfile(iso3);
  const sp = getStakeholderProfile(iso3);

  // Measured (not modelled) signals · Reuters DNR + World Bank · null for uncovered markets
  const media = getMediaConsumption(iso3);
  const outlets = getMediaOutlets(iso3);
  const socio = getSocioeconomic(iso3);
  const isRegionalFallback = d?._is_specific === false;

  // Figures
  const popRaw = typeof d.population === 'number' ? d.population : d.population?.total;
  const population = fmtPopulation(popRaw);
  const gdp = d.gdp_per_capita ? `$${Math.round(d.gdp_per_capita).toLocaleString()}` : '--';
  const medianAge = d.population?.median_age ?? (d.demographics?.age_profile_note?.match(/median age (\d+\.?\d*)/i)?.[1]);
  const internet = d.internet?.users_pct != null ? Math.round(d.internet.users_pct) : null;
  const literacy = d.demographics?.literacy_pct;
  const pf = d.communication_environment?.press_freedom_score != null ? Math.round(d.communication_environment.press_freedom_score) : null;
  const reachItems = reach.channels.filter((c: any) => c.reach != null).map((c: any) => ({ label: c.label, value: c.reach, note: '' }));
  const costItems = reach.channels.filter((c: any) => c.cost != null).map((c: any) => ({ label: c.label, value: c.cost, tone: '#0891B2' }));
  const radarAxes = risk.dimensions.map((x: any) => ({ label: RISK_SHORT[x.key] || x.label, value: x.score }));

  const trust = d.trust || {};
  const allSources = [d.population?.source, d.demographics?.source, d.internet?.source, d.languages?.source,
    ...(d.communities?.sources || []), ...(d.communication_environment?.sources || []), d.trust?.survey_source,
    ...(d.space_support?.sources || []), d.space_capability?.source, ...(d.space_culture?.sources || [])]
    .flat().filter(Boolean) as any[];
  // Credit the measured datasets (Reuters DNR, World Bank) when they actually feed this report.
  const measuredSources = [
    media ? mediaConsumptionSource(media) : null,
    outlets ? mediaOutletsSource(outlets) : null,
    socio && (socio.rd_pct_gdp != null || socio.researchers_per_million != null)
      ? { title: 'Socioeconomic & research indicators', publisher: 'World Bank', year: socio.year, url: 'https://data.worldbank.org/' }
      : null,
  ].filter(Boolean) as any[];

  const subtitle = reconcileTrust(profile?.environment_summary, d.trust?.institutional_trust) || d.space_culture?.summary
    || `A communication environment profile for ${name}: audience access, trust, channels, risk and recommended posture.`;

  // ── Plain-language layer · turns the engine numbers into a board reader's "so what" ──
  const verdict = cfiNA
    ? { label: 'Not assessable', tone: color.muted, line: 'too few sourced inputs to score this environment. Validate locally before drawing conclusions.' }
    : cfi >= 50 && risk.overall < 55
      ? { label: 'Proceed', tone: color.success, line: 'a receptive environment. Lead now and scale deliberately.' }
      : cfi >= 30
        ? { label: 'Proceed with conditions', tone: color.warn, line: 'workable but full of friction. Enter on a narrow channel, prove it, then widen.' }
        : { label: 'Hold and build groundwork first', tone: color.danger, line: 'severely constricted. Earn trust through local messengers before any broad push.' };
  const evidenceCaveat = conf.score < 45
    ? ` Treat this as a starting view: evidence confidence is only ${conf.score}/100, so validate locally before committing budget.`
    : '';
  const locDepthNote: Record<string, string> = {
    minimal: 'Light touch. Global framing carries, so translate rather than rebuild.',
    moderate: 'Adapt examples, imagery and messengers to the national context.',
    deep: 'Rebuild around local language, culture and trusted institutions.',
    high: 'Rebuild around local language, culture and trusted institutions.',
  };
  const topOpportunity = profile?.strategy?.opportunity_notes?.[0];
  const topRisk = risk.key_risks?.[0] || profile?.strategy?.risk_notes?.[0];
  const hasPlaybook = !!profile;

  return (
    <ReportShell>
      {/* COVER */}
      <Cover iso2={iso2} name={name} date={date}
        kicker="Country Communication Dossier" title={name} subtitle={subtitle}
        badges={[
          { label: 'Feasibility (CFI)', value: cfiNA ? 'n/a' : String(cfi), tone: cfiNA ? color.muted : cfi >= 50 ? color.success : cfi >= 30 ? color.warn : color.danger },
          { label: 'Confidence', value: String(conf.score), tone: conf.score >= 80 ? color.success : conf.score >= 55 ? color.warn : color.danger },
          { label: 'Comm. risk', value: String(risk.overall), tone: riskColor(risk.overall) },
          { label: 'Peak reach', value: fmtReach(reach.peak?.reach) },
          { label: 'Cost / 1k', value: fmtUsd(prio.costPer1k) },
        ]} />

      {/* P1 HOW TO READ THIS DOSSIER */}
      <RPage name={name} section="How to read this dossier" pageNo={2}>
        <SectionTitle n="0" title="How to read this dossier" tone={color.accent} />
        <Prose>Every value here is either measured from a named source or recorded as an honest gap, never invented. Here is what each score means and how to read it.</Prose>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 22px', marginTop: 8 }}>
          {COUNTRY_GLOSSARY_KEYS.map(k => {
            const g = GLOSSARY[k];
            return (
              <div key={k} style={{ breakInside: 'avoid' }}>
                <div style={{ fontSize: 10.5, fontWeight: 800, color: color.ink }}>{g.term}{g.expansion ? <span style={{ fontWeight: 400, color: color.muted }}> ({g.expansion})</span> : null}</div>
                <div style={{ fontSize: 9.5, color: color.inkSoft, lineHeight: 1.5, marginTop: 1 }}>{g.whatItIs}</div>
                <div style={{ fontSize: 9, color: color.muted, lineHeight: 1.45, marginTop: 2 }}>{g.howToUse}</div>
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 14, fontSize: 9, color: color.muted }}>
          <span><strong style={{ color: color.success }}>MEASURED</strong> from a named source.</span>
          <span><strong style={{ color: color.info }}>MODELLED</strong> estimate, validate locally.</span>
          <span><strong style={{ color: color.warn }}>PROXY</strong> regional or indirect.</span>
        </div>
      </RPage>

      {/* P2 EXECUTIVE SNAPSHOT */}
      <RPage name={name} section="Executive Snapshot" pageNo={3}>
        {isRegionalFallback && (
          <Callout tone={color.warn} title="Heads up. Built from regional defaults">
            <Prose>No country specific dossier is indexed for {name}, so the figures below are a regional pattern rather than measured local data. Treat them as a starting view and validate on the ground before committing budget.</Prose>
          </Callout>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'center', marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-around', border: `1px solid ${color.line}`, borderRadius: 12, padding: '12px 8px' }}>
            <Gauge value={cfi} label="Feasibility" sub={cfiNA ? 'No reliable data' : cfiDetail.renormalised ? `${cfiT.name} · partial inputs` : cfiT.name} />
            <Gauge value={conf.score} label="Confidence" tone={conf.score >= 80 ? color.success : conf.score >= 55 ? color.warn : color.danger} />
          </div>
          <StatGrid cols={3} stats={[
            { label: 'Population', value: population },
            { label: 'Median age', value: medianAge || '--', unit: medianAge ? 'yr' : '' },
            { label: 'GDP / capita', value: gdp },
            { label: 'Internet', value: internet != null ? internet : '--', unit: internet != null ? '%' : '' },
            { label: 'Press freedom', value: pf != null ? pf : '--', unit: pf != null ? '/100' : '' },
            { label: 'Literacy', value: literacy != null ? literacy : '--', unit: literacy != null ? '%' : '' },
          ]} />
        </div>

        {profile && (
          <Callout tone={color.accent} title={`Tier ${profile.tier} · ${profile.tier_label} · ${profile.archetype_label}`}>
            <Prose>{reconcileTrust(profile.environment_summary, d.trust?.institutional_trust)}</Prose>
            {profile.archetype_strategic_implication && <div style={{ fontSize: 11, fontWeight: 600, color: color.ink }}>Strategic implication: {profile.archetype_strategic_implication}</div>}
          </Callout>
        )}

        <Callout tone={verdict.tone} title={`Bottom line · ${verdict.label}`}>
          <Prose>{name} is {verdict.line}{evidenceCaveat}</Prose>
        </Callout>

        <SectionTitle n="1.1" title="Executive summary" />
        <Prose>
          For a space message to land, an audience has to be <strong>reachable</strong>, <strong>free enough</strong> to hear it, and <strong>inclined to trust</strong> it. {cfiNA
            ? <>{name} cannot be scored on that combined test: too few of its inputs are covered by a reliable source, so it carries <strong>no reliable data</strong> instead of an invented figure.</>
            : <>{name} scores <strong>{cfi}/100</strong> on that combined test, which places it in the <strong>{cfiT.name}</strong> band.</>} The read rests on <strong>{conf.score}/100</strong> evidence confidence, with {conf.coverage}% of the profile measured from sources rather than inferred.
        </Prose>
        <Prose>
          At full effort, the audience you can realistically reach peaks near <strong>{fmtReach(reach.peak?.reach)}</strong>, led by <strong>{reach.peak?.label?.toLowerCase() || 'available channels'}</strong>, at roughly <strong>{fmtUsd(prio.costPer1k)}</strong> per thousand people reached. The dominant headwind is <strong>{(risk.dimensions[0]?.label || 'mixed signals').toLowerCase()}</strong> (risk index {risk.overall}/100). The pages that follow turn each of these numbers into who to reach, where, with whom, and what to watch.
        </Prose>
        {(topOpportunity || topRisk) && (
          <div style={{ display: 'grid', gridTemplateColumns: topOpportunity && topRisk ? '1fr 1fr' : '1fr', gap: 10 }}>
            {topOpportunity && <Callout tone={color.success} title="Biggest opening" items={[topOpportunity]} />}
            {topRisk && <Callout tone={color.danger} title="Watch most closely" items={[topRisk]} />}
          </div>
        )}
      </RPage>

      {/* P3 AUDIENCE & ACCESS */}
      <RPage name={name} section="Audience & Access" pageNo={4}>
        <SectionTitle n="2.1" title="Population & connectivity" />
        <Prose>{d.demographics?.age_profile_note || `Population of ${population} with a median age of ${medianAge || 'n/a'}.`} {d.demographics?.connectivity_profile || ''}</Prose>
        <StatGrid cols={4} stats={[
          { label: 'Population', value: population },
          { label: 'Urbanisation', value: d.population?.urbanization_pct != null ? d.population.urbanization_pct : '--', unit: d.population?.urbanization_pct != null ? '%' : '' },
          { label: 'Youth share', value: d.population?.youth_share_pct != null ? d.population.youth_share_pct : '--', unit: d.population?.youth_share_pct != null ? '%' : '' },
          { label: 'Internet users', value: internet != null ? internet : '--', unit: internet != null ? '%' : '' },
        ]} />

        <SectionTitle n="2.2" title="Modelled reach by channel" tone={color.info} />
        {reachItems.length > 0 ? <HBars items={reachItems} fmt={fmtReach} /> : <Prose>Reach cannot be modelled without population and internet figures (honest gap for this entity).</Prose>}
        <div style={{ fontSize: 8.5, color: color.faint, fontStyle: 'italic', marginTop: 4 }}>{reach.reachBasis}; cost {reach.costBasis.replace(/^Modelled · /, '').toLowerCase()}. ✓ = measured channel; ~ = modelled estimate.</div>

        <SectionTitle n="2.3" title="Channel suitability vs. reach" />
        <DataTable cols={[{ key: 'ch', label: 'Channel' }, { key: 'fit', label: 'Suitability' }, { key: 'reach', label: 'Reach', align: 'right' }, { key: 'cost', label: 'Est. cost', align: 'right' }]}
          rows={reach.channels.map((c: any) => ({
            ch: c.label, fit: CAP((d.channel_suitability as any)?.[c.key]) || '—',
            reach: c.reach != null ? (c.measured ? `${fmtReach(c.reach)} ✓` : `~${fmtReach(c.reach)}`) : '—', cost: c.cost != null ? fmtUsd(c.cost) : '—',
          }))} />
        {media && media.forNews.length > 0 && (
          <>
            <SectionTitle n="2.4" title="How people actually get news" tone={color.success} />
            <Prose>Measured, not modelled. This is the share of {name}&apos;s online public that uses each platform <em>for news</em>. Put your message where attention already is.</Prose>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
              {media.forNews.slice(0, 6).map((p: any) => (
                <span key={p.key} style={{ fontSize: 10.5, fontWeight: 600, color: color.ink, border: `1px solid ${color.line}`, borderRadius: 999, padding: '4px 11px' }}>
                  {p.name} <strong style={{ color: color.success }}>{p.pct}%</strong>
                </span>
              ))}
            </div>
            <div style={{ fontSize: 8.5, color: color.faint, fontStyle: 'italic', marginTop: 5 }}>MEASURED · Reuters Institute Digital News Report{media.year ? ` ${media.year}` : ''}.</div>
          </>
        )}
      </RPage>

      {/* P4 TRUST & INFORMATION ENVIRONMENT */}
      <RPage name={name} section="Trust & Information Environment" pageNo={5}>
        <SectionTitle n="3.1" title="Public trust profile" />
        <Prose>Reach without trust is just noise. These three bands say how far a credible source travels here before it has to start overcoming doubt, and which institutions people still tend to believe.</Prose>
        <DataTable cols={[{ key: 'dim', label: 'Dimension' }, { key: 'lvl', label: 'Level' }, { key: 'note', label: 'Basis' }]}
          rows={[
            { dim: 'Institutional trust', lvl: CAP(trust.institutional_trust) || 'No reliable data', note: 'Confidence in national government' },
            { dim: 'Science trust', lvl: CAP(trust.science_trust) || 'No reliable data', note: 'Trust in scientists / science' },
            { dim: 'Media trust', lvl: CAP(trust.media_trust) || 'No reliable data', note: 'Trust in the news media' },
          ]} />
        {trust.key_findings && trust.key_findings.length > 0 && <Callout tone={color.info} title="Survey findings" items={trust.key_findings.slice(0, 4)} />}

        <SectionTitle n="3.2" title="Information environment" />
        <DataTable cols={[{ key: 'k', label: 'Indicator' }, { key: 'v', label: 'Value' }]}
          rows={[
            { k: 'Press freedom (RSF)', v: pf != null ? `${pf}/100 · ${CAP(d.communication_environment?.press_freedom_tier)}` : (d.communication_environment?.press_freedom_proxy ? `Freedom House proxy: ${CAP(d.communication_environment.press_freedom_proxy.fiw_status)} (not comparable to RSF)` : 'No reliable data') },
            { k: 'Internet freedom', v: CAP(d.communication_environment?.internet_freedom?.replace(/_/g, ' ')) || 'No reliable data' },
          ]} />
        {d.communication_environment?.digital_restrictions_note && <Prose>{d.communication_environment.digital_restrictions_note}</Prose>}
        {d.communication_environment?.broadcast_environment_note && <Prose>{d.communication_environment.broadcast_environment_note}</Prose>}
        {profile && profile.strategy.opportunity_notes.length > 0 && <Callout tone={color.success} title="Communication opportunities" items={profile.strategy.opportunity_notes.slice(0, 4)} />}
      </RPage>

      {/* P5 RISK REGISTER */}
      <RPage name={name} section="Communication Risk Register" pageNo={6}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 20, alignItems: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Radar axes={radarAxes} /></div>
          <div>
            <SectionTitle n="4.1" title="Risk dimensions" tone={color.danger} />
            {risk.dimensions.map((dim: any) => (
              <div key={dim.key} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
                <span style={{ width: '46%', fontSize: 10, color: color.inkSoft }}>{dim.label}</span>
                <div style={{ flex: 1, height: 7, background: color.lineSoft, borderRadius: 999 }}><div style={{ width: `${dim.score}%`, height: '100%', background: riskColor(dim.score), borderRadius: 999 }} /></div>
                <span style={{ width: 22, textAlign: 'right', fontSize: 10, fontWeight: 700, color: riskColor(dim.score) }}>{dim.score}</span>
              </div>
            ))}
            <div style={{ fontSize: 9, color: color.muted, marginTop: 6 }}>Overall communication risk index <strong style={{ color: riskColor(risk.overall) }}>{risk.overall}/100</strong>.</div>
          </div>
        </div>
        <SectionTitle n="4.2" title="Key risks" tone={color.danger} />
        {risk.key_risks.length > 0 ? <Callout tone={color.danger} title="Identified systemic risks" items={risk.key_risks.slice(0, 6)} /> : <Prose>No country specific systemic risks recorded.</Prose>}
        {risk.data_gaps.length > 0 && <Callout tone={color.warn} title="Known data gaps (what we do not yet know)" items={risk.data_gaps.slice(0, 5)} />}
        {d.risks?.local_validation_needed?.length > 0 && <Callout tone={color.muted} title="Recommended local validation" items={d.risks.local_validation_needed.slice(0, 5)} />}
      </RPage>

      {/* P6 SPACE POSTURE & STAKEHOLDERS */}
      <RPage name={name} section="Space Posture & Stakeholders" pageNo={7}>
        <SectionTitle n="5.1" title="Space posture & capability" />
        <Prose>{d.space_culture?.summary || 'No extensive national space legacy recorded.'}</Prose>
        <DataTable cols={[{ key: 'k', label: 'Indicator' }, { key: 'v', label: 'Value' }]}
          rows={[
            { k: 'Capability tier', v: CAP(d.space_capability?.capability_tier?.replace(/_/g, ' ')) || 'Unknown' },
            { k: 'Agency', v: d.space_capability?.agency_name ? `${d.space_capability.agency_name}${d.space_capability.agency_established ? ` (est. ${d.space_capability.agency_established})` : ''}` : 'None recorded' },
            { k: 'Key missions', v: (Array.isArray(d.space_capability?.key_missions) ? d.space_capability.key_missions : [d.space_capability?.key_missions].filter(Boolean)).slice(0, 3).join('; ') || '—' },
          ]} />
        {socio && (socio.rd_pct_gdp != null || socio.researchers_per_million != null) && (
          <Callout tone={color.info} title="Science and research base (measured)">
            <Prose>
              {scienceBase(socio.rd_pct_gdp) || 'Research intensity'}{socio.rd_pct_gdp != null ? `. R&D spending is ${socio.rd_pct_gdp}% of GDP` : ''}{socio.researchers_per_million != null ? `, with ${Math.round(socio.researchers_per_million).toLocaleString()} researchers per million people` : ''}. A deeper research base usually means a more receptive audience for science and space messaging. <em>(World Bank{socio.year ? `, ${socio.year}` : ''}.)</em>
            </Prose>
          </Callout>
        )}
        {(() => { const t = getRealTemporalHistory(iso3); if (!t.length) return null; return (
          <>
            <SectionTitle n="5.2" title="How the country has changed (2013 to 2023)" />
            <LineChart width={660} height={150} data={t} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={color.lineSoft} />
              <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 8, fill: color.muted }} />
              <YAxis yAxisId="l" domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 8, fill: color.muted }} />
              <Line isAnimationActive={false} yAxisId="l" type="monotone" dataKey="internet" stroke="#4F46E5" strokeWidth={2} dot={false} />
              <Line isAnimationActive={false} yAxisId="l" type="monotone" dataKey="urban" stroke={color.success} strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
            </LineChart>
            <div style={{ fontSize: 8.5, color: color.muted }}>● Internet %　● Urbanisation % · World Bank time series</div>
          </>
        ); })()}

        <SectionTitle n="5.3" title="Stakeholder landscape" />
        {sp ? (
          <>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 10 }}>
              <Donut size={110} centerTop={String(sp.archetype.skm_distribution.supporters_pct) + '%'} centerSub="SUPPORT"
                segments={[{ value: sp.archetype.skm_distribution.supporters_pct, color: color.success, label: 'Support' }, { value: sp.archetype.skm_distribution.neutral_pct, color: color.faint, label: 'Neutral' }, { value: sp.archetype.skm_distribution.opponents_pct, color: color.danger, label: 'Oppose' }]} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: color.muted, marginBottom: 6 }}>Public stance distribution</div>
                <StanceBar segments={[{ value: sp.archetype.skm_distribution.supporters_pct, color: color.success }, { value: sp.archetype.skm_distribution.neutral_pct, color: color.faint }, { value: sp.archetype.skm_distribution.opponents_pct, color: color.danger }]} />
                <div style={{ fontSize: 9, color: color.muted, marginTop: 5 }}>{sp.archetype.skm_distribution.supporters_pct}% supportive · {sp.archetype.skm_distribution.neutral_pct}% neutral · {sp.archetype.skm_distribution.opponents_pct}% opposed</div>
              </div>
            </div>
            <DataTable cols={[{ key: 'n', label: 'Organisation' }, { key: 't', label: 'Type' }, { key: 'p', label: 'Phase', align: 'right' }]}
              rows={sp.actors.filter((a: any) => a.relevance === 'primary').slice(0, 10).map((a: any) => ({ n: a.name, t: a.type.replace(/_/g, ' '), p: a.engagement_phase }))} />
          </>
        ) : <Prose>No stakeholder directory indexed for this entity (honest gap).</Prose>}
      </RPage>

      {/* P6 RECOMMENDED APPROACH · the playbook (only when a classified profile exists) */}
      {profile && (
        <RPage name={name} section="Recommended Approach" pageNo={8}>
          <Callout tone={color.accent} title={`The play · ${profile.archetype_label}`}>
            <Prose>{profile.archetype_description} {profile.archetype_strategic_implication}</Prose>
          </Callout>

          <SectionTitle n="6.1" title="Lead with these channels" tone={color.info} />
          <Prose>Concentrate effort on the channels below. They fit {name}&apos;s media diet and reach profile best. Treat the support set as amplifiers once the lead channels are proven.</Prose>
          <div style={{ display: 'grid', gridTemplateColumns: profile.strategy.secondary_channels?.length ? '1fr 1fr' : '1fr', gap: 10 }}>
            <Callout tone={color.info} title="Lead channels" items={profile.strategy.primary_channels} />
            {profile.strategy.secondary_channels?.length > 0 && <Callout tone={color.muted} title="Support channels" items={profile.strategy.secondary_channels} />}
          </div>

          <SectionTitle n="6.2" title="Who should carry the message" />
          <Prose>Credibility here travels through specific voices. Brief and equip these messengers before launch, because a trusted face moves more than added spend.</Prose>
          <Callout tone={color.success} title="Trusted messengers" items={profile.strategy.trusted_messengers} />
          {outlets && outlets.trusted.length > 0 && (
            <>
              <Prose>And concretely, the news brands {name}&apos;s own public trusts most (net of distrust). Real, named candidates to approach first, never invented:</Prose>
              <DataTable cols={[{ key: 'n', label: 'Outlet' }, { key: 't', label: 'Net trust', align: 'right' }]}
                rows={outlets.trusted.slice(0, 5).map((o: any) => ({ n: o.name, t: o.net != null ? `${o.net > 0 ? '+' : ''}${o.net}` : (o.trust != null ? `${o.trust}%` : '—') }))} />
              <div style={{ fontSize: 8.5, color: color.faint, fontStyle: 'italic', marginTop: 4 }}>MEASURED · Reuters Institute Digital News Report{outlets.year ? ` ${outlets.year}` : ''}.</div>
            </>
          )}

          <SectionTitle n="6.3" title="How far to localise" />
          <StatGrid cols={2} stats={[
            { label: 'Localisation depth', value: CAP(profile.strategy.localization_depth) || '—' },
            { label: 'Recommended entry phase', value: profile.strategy.phase_entry ? `Phase ${profile.strategy.phase_entry}` : '—' },
          ]} />
          <div style={{ marginTop: 10 }}>
            <Prose>{locDepthNote[profile.strategy.localization_depth] || 'Match the depth of adaptation to how far this audience sits from your default framing.'}</Prose>
          </div>

          <SectionTitle n="6.4" title="Openings & cautions" tone={color.warn} />
          {profile.strategy.opportunity_notes?.length > 0 && <Callout tone={color.success} title="Lean into these" items={profile.strategy.opportunity_notes.slice(0, 5)} />}
          {profile.strategy.risk_notes?.length > 0 && <Callout tone={color.danger} title="Plan around these" items={profile.strategy.risk_notes.slice(0, 5)} />}
        </RPage>
      )}

      {/* P7 METHODOLOGY & SOURCES */}
      <RPage name={name} section="Methodology & Sources" pageNo={hasPlaybook ? 9 : 8}>
        <SectionTitle n={hasPlaybook ? '7.1' : '6.1'} title="Evidence & confidence" />
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', marginBottom: 12 }}>
          <Donut size={120} centerTop={String(conf.score)} centerSub="CONFIDENCE"
            segments={[{ value: conf.breakdown.direct, color: color.direct, label: 'Direct' }, { value: conf.breakdown.proxy, color: color.proxy, label: 'Proxy' }, { value: conf.breakdown.gap, color: color.gap, label: 'Gap' }]} />
          <div style={{ flex: 1, fontSize: 10.5, color: color.inkSoft, lineHeight: 1.6 }}>
            <div><span style={{ color: color.direct, fontWeight: 700 }}>● Direct evidence</span> {conf.breakdown.direct} fields: official or survey source measures the value directly.</div>
            <div><span style={{ color: color.proxy, fontWeight: 700 }}>● Proxy / inference</span> {conf.breakdown.proxy} fields: regional inference or indirect measure.</div>
            <div><span style={{ color: color.gap, fontWeight: 700 }}>● Honest gap</span> {conf.breakdown.gap} fields: no authoritative source; shown as &ldquo;no reliable data&rdquo;.</div>
            <div style={{ marginTop: 6, color: color.muted }}>Overall sourced coverage {conf.coverage}% of the fields the gate enforces.</div>
          </div>
        </div>
        <Prose>Every value is sourced or recorded as an honest gap; reach and cost figures are modelled estimates and are labelled as such. Trust levels map survey percentages to bands (institutional ≥60/≥40, science ≥75/≥55, media ≥50/≥35). Risk is computed from press freedom, audience trust, digital reach, economy and evidence strength.</Prose>
        <SectionTitle n={hasPlaybook ? '7.2' : '6.2'} title="Source bibliography" />
        <SourceList sources={[...allSources, ...measuredSources]} />
      </RPage>
    </ReportShell>
  );
}
