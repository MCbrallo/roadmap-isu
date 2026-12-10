'use client';

import React, { useState, useEffect, Suspense } from "react";
import dynamic from 'next/dynamic';
import { useSearchParams, useRouter } from 'next/navigation';
import { trackPageView } from '@/lib/analytics';
import { MapMetric } from "@/components/WorldMap";
import TopNav from '@/components/TopNav';
import EvidencePanel from "@/components/EvidencePanel";
import FloatingToolsBox from "@/components/FloatingToolsBox";
import CommandPalette from "@/components/CommandPalette";
import OnboardingModal from "@/components/OnboardingModal";
import CountryComparisonOverlay from "@/components/CountryComparisonOverlay";
import ScenarioStudio from "@/components/ScenarioStudio";
import { getCountryDetails } from "@/app/actions";
import { useLanguage } from '@/components/LanguageProvider';
import { useIsMobile } from '@/lib/useIsMobile';
import { useLocalStorage } from '@/lib/useLocalStorage';
import CountryReport from '@/components/CountryReport';
import { FileDown, X } from 'lucide-react';
import MapLegend from '@/components/MapLegend';
import AskLauncher from '@/components/AskLauncher';
import CampaignDrawer from '@/components/CampaignDrawer';
import { SieveFilters, defaultSieve } from '@/lib/sieve';

import WorldMap from "@/components/WorldMap";

const GlobeView = dynamic(() => import('@/components/GlobeView'), { ssr: false });
import StrategyWorkspace from '@/components/StrategyWorkspace';
import { translateScenarioToStrategy } from '@/lib/scenarioTranslator';
import type { StrategyInputs } from '@/lib/strategyComposer';

function HomeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const viewParam = searchParams.get('view');
  const showStrategy = viewParam === 'strategy';
  // Embed mode · the app framed inside the IAC 2026 iPoster. Triggered by
  // ?embed=1 or by actually being inside an iframe (so internal navigation that
  // drops the query param keeps embed behaviour). At poster size (~728×300) the
  // chrome is minimal and the 2D map leads; at lightbox size (>=900×480) the
  // FULL tool is available: TopNav, Ask, Compare, Sieve, 3D. Only the first-visit
  // onboarding stays suppressed inside a frame - it would cover the whole box.
  const [framed, setFramed] = useState(false);
  useEffect(() => {
    try { setFramed(window.self !== window.top); } catch { setFramed(true); }
  }, []);
  const isEmbed = searchParams.get('embed') === '1' || framed;
  const [selectedCountryInfo, setSelectedCountryInfo] = useState<any>(null);
  const [selectedIsoCode, setSelectedIsoCode] = useState<string | undefined>(undefined);
  const [initialStrategyInputs, setInitialStrategyInputs] = useState<Partial<StrategyInputs> | undefined>(undefined);
  const [panelState, setPanelState] = useState<'empty' | 'evidence' | 'studio'>('empty');
  const [loadingMapData, setLoadingMapData] = useState(false);
  const [campaignRoster, setCampaignRoster] = useLocalStorage<any[]>('roadmap_campaign_v1', []);
  const [campaignName, setCampaignName] = useLocalStorage<string>('roadmap_campaign_name', 'Active Campaign');
  const [campaignDrawerOpen, setCampaignDrawerOpen] = useState(false);
  const [printMode, setPrintMode] = useState<'single' | 'campaign'>('single');
  const [reportPreview, setReportPreview] = useState<null | 'single' | 'campaign'>(null);
  const [sieveFilters, setSieveFilters] = useState<SieveFilters>(defaultSieve);

  const [activeMetric, setActiveMetric] = useState<MapMetric>('space_capability');
  const [comparisonMode, setComparisonMode] = useState(false);
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  // Embeds (iPoster poster box) show the 3D globe, centred with breathing room so
  // the northern landmass no longer crowds the metric switcher at the top edge.
  const [mapMode, setMapMode] = useState<'3D' | '2D'>('3D');

  // In embed mode the iPoster lightbox can grow the box to ~1600×900. Track the
  // viewport so the compact chrome relaxes (and 3D becomes available) with room.
  const [embedRoomy, setEmbedRoomy] = useState(false);
  useEffect(() => {
    if (!isEmbed) return;
    const update = () => setEmbedRoomy(window.innerWidth >= 900 && window.innerHeight >= 480);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [isEmbed]);
  const embedCompact = isEmbed && !embedRoomy;
  // Below ~620px the compact 728-wide poster layout cannot fit its chrome, so
  // render the app on a 728px virtual canvas and scale it down to the real
  // width (same treatment as the podcast + campaign iPoster embeds).
  const [embedFit, setEmbedFit] = useState<{ scale: number; h: number } | null>(null);
  useEffect(() => {
    if (!isEmbed) { setEmbedFit(null); return; }
    let lastW = -1, lastH = -1;
    const update = () => {
      const w = window.innerWidth, h = window.innerHeight;
      if (w === lastW && h === lastH) return;
      lastW = w; lastH = h;
      if (w > 0 && w < 620) {
        const scale = w / 728;
        setEmbedFit({ scale, h: Math.round(h / scale) });
      } else {
        setEmbedFit(null);
      }
    };
    update();
    window.addEventListener('resize', update);
    // The iPoster resizes the iframe after load without a reliable resize
    // event reaching the frame - poll as a fallback (no-op when unchanged).
    const iv = window.setInterval(update, 800);
    return () => { window.removeEventListener('resize', update); window.clearInterval(iv); };
  }, [isEmbed]);
  // Embeds now use the 3D globe too (previously forced to 2D at poster size).
  const effectiveMapMode = mapMode;
  const [embedMenuOpen, setEmbedMenuOpen] = useState(false);

  // Ask assistant · ISO3 codes its latest answer matched, lit on the globe.
  const [askHighlight, setAskHighlight] = useState<string[]>([]);
  const [askNonce, setAskNonce] = useState(0);
  const handleAskHighlight = (isos: string[]) => { setAskHighlight(isos); setAskNonce(n => n + 1); };

  // First-visit onboarding (re-openable via the "?" in the top bar → /?help=1)
  const [onboarded, setOnboarded] = useLocalStorage<boolean>('roadmap_onboarded_v1', false);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpParam = searchParams.get('help');
  // Never AUTO-open onboarding inside the poster iframe (it would cover the box);
  // opening it deliberately via the "?" button still works at any size.
  const onboardingOpen = (!isEmbed && !onboarded) || helpOpen;

  const isMobile = useIsMobile();

  useEffect(() => { trackPageView('/map'); }, []);

  // Open onboarding when arrived via the "?" link from another page.
  useEffect(() => {
    if (helpParam) {
      setHelpOpen(true);
      router.replace('/');
    }
  }, [helpParam, router]);

  // ⌘K global shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCmdPaletteOpen(o => !o);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleCountryClick = async (name: string, isoCode: string) => {
    setLoadingMapData(true);
    setSelectedIsoCode(isoCode);
    setPanelState('evidence');
    try {
      const data = await getCountryDetails(isoCode);
      if (data) {
        setSelectedCountryInfo({ ...data, _clickedName: name });
      } else {
        setSelectedCountryInfo({ name, iso_code: isoCode, data_confidence: 'low', summary: 'No curated data indexed.', metrics: [] });
      }
    } catch {
      setSelectedCountryInfo({ name, iso_code: isoCode, data_confidence: 'error', summary: 'Failed to resolve data.', metrics: [] });
    } finally {
      setLoadingMapData(false);
    }
  };

  const isoOf = (c: any) => (c.iso_code || c.iso || '').toUpperCase();
  const handleAddToCampaign = (countryData: any) => {
    setCampaignRoster((prev) => {
      if (prev.find(c => isoOf(c) === isoOf(countryData))) return prev;
      return [...prev, countryData];
    });
  };
  const handleReorder = (iso: string, dir: -1 | 1) => {
    setCampaignRoster((prev) => {
      const i = prev.findIndex(c => isoOf(c) === iso);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };
  const handleUpdateItem = (iso: string, patch: any) => {
    setCampaignRoster((prev) => prev.map(c => isoOf(c) === iso ? { ...c, ...patch } : c));
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const initIso = urlParams.get('iso');
    if (initIso) {
      // Small timeout to ensure everything is mounted
      setTimeout(() => handleCountryClick(initIso, initIso), 50);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const panelOpen = panelState !== 'empty';
  // Single source of truth for the right-hand dossier width, reused to slide the Ask button clear of it.
  const DOSSIER_WIDTH = 'max(460px, min(540px, 42vw))';

  return (
    <>
    <div id="main-app-container" style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', background: '#F8F9FB', ...(embedFit ? { position: 'fixed' as const, top: 0, left: 0, width: 728, height: embedFit.h, transform: `scale(${embedFit.scale})`, transformOrigin: '0 0' } : {}) }}>

      {/* ── TOP NAV (hidden only at poster size · at lightbox size the embed is the full tool) ── */}
      {(!isEmbed || embedRoomy) && (
      <TopNav
        onOpenSearch={() => setCmdPaletteOpen(true)}
        mapMode={mapMode}
        setMapMode={setMapMode}
        campaignCount={campaignRoster.length}
        onOpenCampaign={() => setCampaignDrawerOpen(true)}
        strategyActive={showStrategy}
      />
      )}

      {/* ── MAIN ── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>

        {/* MAP CANVAS */}
        <div style={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          transition: 'flex 500ms cubic-bezier(0.16,1,0.3,1)',
          // In the compact poster embed, drop the map down a little so the globe
          // clears the metric switcher / legend and no longer touches the top edge.
          ...(embedCompact ? { paddingTop: 30, paddingBottom: 12 } : {}),
        }}>
          {effectiveMapMode === '3D' ? (
            <GlobeView
              onCountryClick={handleCountryClick}
              selectedIsoCode={selectedIsoCode}
              activeMetric={activeMetric}
              sieveFilters={sieveFilters}
              highlightIsos={askHighlight}
              highlightNonce={askNonce}
            />
          ) : (
            <WorldMap
              onCountryClick={handleCountryClick}
              selectedIsoCode={selectedIsoCode}
              activeMetric={activeMetric}
              sieveFilters={sieveFilters}
              highlightIsos={askHighlight}
            />
          )}


          {/* ── Legend (bottom left) ── */}
          <div style={{ position: 'absolute', bottom: embedCompact ? 10 : 24, left: embedCompact ? 10 : 24, zIndex: 10 }}>
            <MapLegend activeMetric={activeMetric} compact={embedCompact} />
          </div>

          {/* ── Metric switcher (top-center, clear of the legend) ── */}
          <div style={{
            position: 'absolute', top: embedCompact ? 8 : 16, left: '50%', transform: 'translateX(-50%)',
            zIndex: 10,
          }}>
            <FloatingToolsBox
              activeMetric={activeMetric}
              setActiveMetric={setActiveMetric}
              comparisonMode={comparisonMode}
              setComparisonMode={setComparisonMode}
              sieveFilters={sieveFilters}
              setSieveFilters={setSieveFilters}
              compact={embedCompact}
            />
          </div>

          {/* ── Embed chrome (top right) · escape hatch to the canonical URL, plus a
               compact section menu at poster size (TopNav covers navigation when roomy). ── */}
          {isEmbed && (
            <div style={{ position: 'absolute', top: 8, right: 10, zIndex: 20, display: 'flex', alignItems: 'center', gap: 6 }}>
              {embedCompact && (
                <div style={{ position: 'relative' }}>
                  <button onClick={() => setEmbedMenuOpen(o => !o)} aria-label="Sections" title="Sections"
                    style={{ display: 'flex', alignItems: 'center', padding: '5px 9px', borderRadius: 8, background: embedMenuOpen ? '#0F172A' : 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)', border: '1px solid #E2E8F0', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', cursor: 'pointer', color: embedMenuOpen ? '#FFFFFF' : '#0F172A', fontSize: 10.5, fontWeight: 800, fontFamily: 'var(--font-display)', letterSpacing: '0.08em' }}>
                    ☰
                  </button>
                  {embedMenuOpen && (
                    <div style={{ position: 'absolute', top: 32, right: 0, background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 10, boxShadow: '0 10px 30px rgba(0,0,0,0.12)', padding: 4, display: 'flex', flexDirection: 'column', minWidth: 130 }}>
                      {[['/', 'Map'], ['/analytics', 'Analytics'], ['/data-quality', 'Data Quality'], ['/?view=strategy', 'Strategy']].map(([href, label]) => (
                        <a key={label} href={href} onClick={() => setEmbedMenuOpen(false)}
                          style={{ padding: '7px 12px', borderRadius: 7, textDecoration: 'none', color: '#0F172A', fontSize: 11.5, fontWeight: 600, fontFamily: 'var(--font-display)' }}
                          onMouseEnter={e => (e.currentTarget.style.background = '#F1F5F9')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                          {label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {comparisonMode && (
            <CountryComparisonOverlay
              initialBaseIso={selectedIsoCode}
              onClose={() => setComparisonMode(false)}
            />
          )}
        </div>

        {/* ── DETAIL PANEL (right column on desktop, bottom sheet on mobile) ── */}
        {panelOpen && (
          <div style={isMobile ? {
            position: 'fixed', left: 0, right: 0, bottom: 0, height: '82vh',
            display: 'flex', flexDirection: 'column', background: '#FFFFFF',
            borderTopLeftRadius: 18, borderTopRightRadius: 18,
            boxShadow: '0 -8px 30px rgba(0,0,0,0.18)', zIndex: 40, overflow: 'hidden',
            animation: 'slide-up 360ms cubic-bezier(0.16,1,0.3,1)',
          } : {
            width: DOSSIER_WIDTH, flexShrink: 0,
            display: 'flex', flexDirection: 'column', background: '#FFFFFF',
            borderLeft: '1px solid #E6ECF7', position: 'relative', zIndex: 30, overflow: 'hidden',
            animation: 'slide-in-right 400ms cubic-bezier(0.16,1,0.3,1)',
          }}>
            {isMobile && <div style={{ flexShrink: 0, display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}><div style={{ width: 38, height: 4, borderRadius: 999, background: '#CBD5E1' }} /></div>}
            {loadingMapData && (
              <div style={{
                position: 'absolute', inset: 0, zIndex: 50,
                background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(8px)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
              }}>
                <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid #E8EDF6', borderTopColor: '#1D4ED8', animation: 'spin 0.7s linear infinite' }} />
                <span style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600, letterSpacing: '0.02em' }}>Loading country dossier…</span>
              </div>
            )}

            {panelState === 'evidence' && selectedCountryInfo && !loadingMapData && (
              <EvidencePanel
                data={selectedCountryInfo}
                onClose={() => { setPanelState('empty'); setSelectedIsoCode(undefined); }}
                onAddToCampaign={() => handleAddToCampaign(selectedCountryInfo)}
                onBuildStrategy={() => setPanelState('studio')}
                onPrint={() => { setPrintMode('single'); setReportPreview('single'); }}
              />
            )}

            {panelState === 'studio' && selectedCountryInfo && (
              <ScenarioStudio country={selectedCountryInfo} onSubmit={(formData) => {
                  const base = translateScenarioToStrategy(selectedCountryInfo.iso_code, formData);
                  // The onboarding's Advanced step provides explicit engine inputs; let them win.
                  const inputs: Partial<StrategyInputs> = {
                    ...base,
                    ...(formData.actorType ? { actorType: formData.actorType } : {}),
                    ...(formData.objectives?.length ? { objectives: formData.objectives } : {}),
                    ...(formData.ambition ? { ambition: formData.ambition } : {}),
                    ...(formData.riskTolerance ? { riskTolerance: formData.riskTolerance } : {}),
                  };
                  setInitialStrategyInputs(inputs);
                  setPanelState('evidence');
                  router.push('?view=strategy');
              }} onCancel={() => setPanelState('evidence')} />
            )}
          </div>
        )}
      </div>

      {/* ── COMMAND PALETTE ── */}
      <CommandPalette
        open={cmdPaletteOpen}
        onClose={() => setCmdPaletteOpen(false)}
        onSelectCountry={handleCountryClick}
      />

      {/* ── ONBOARDING ── */}
      <OnboardingModal
        open={onboardingOpen}
        onClose={() => { setOnboarded(true); setHelpOpen(false); }}
      />

      {/* ── ASK · natural-language assistant grounded in ROADMAP's data ── */}
      {/* When the dossier opens on the right (desktop), slide the launcher left so it stays over the map. */}
      {/* Hidden only at poster size · the floating chat would cover most of a 728×300 box. */}
      {(!isEmbed || embedRoomy) && (
      <AskLauncher
        onHighlight={handleAskHighlight}
        onOpenCountry={handleCountryClick}
        offsetRight={panelOpen && !isMobile ? `calc(${DOSSIER_WIDTH} + 24px)` : undefined}
      />
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slide-in-right { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes slide-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.3; } 100% { opacity: 1; } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>

    <CampaignDrawer
      open={campaignDrawerOpen}
      onClose={() => setCampaignDrawerOpen(false)}
      campaign={campaignRoster}
      name={campaignName}
      onRename={setCampaignName}
      onRemove={(iso) => setCampaignRoster(prev => prev.filter(c => isoOf(c) !== iso))}
      onReorder={handleReorder}
      onUpdateItem={handleUpdateItem}
      onGenerate={() => { setPrintMode('campaign'); setReportPreview('campaign'); }}
    />
    
      <div id="print-container-wrapper" style={{ display: 'none' }}>
        {printMode === 'single' ? (
          <CountryReport country={selectedCountryInfo} />
        ) : (
          campaignRoster.map((campaignCountry, idx) => (
            <div key={idx} style={{ breakBefore: idx > 0 ? 'page' : 'auto' }}>
              <CountryReport country={campaignCountry} />
            </div>
          ))
        )}
      </div>

      {/* ── REPORT PREVIEW (before exporting) ── */}
      {reportPreview && (
        <div className="report-preview" style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(11,18,32,0.55)', backdropFilter: 'blur(4px)', display: 'flex', flexDirection: 'column', animation: 'fadeIn 0.2s ease-out', fontFamily: 'var(--font-display)' }}>
          {/* Toolbar */}
          <div style={{ flexShrink: 0, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 18px', background: '#FFFFFF', borderBottom: '1px solid #E8EDF6' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <FileDown size={16} color="#0B1220" strokeWidth={1.8} />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#0B1220' }}>Report preview</span>
              <span style={{ fontSize: 11, color: '#8597B3', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                A4 · {reportPreview === 'single' ? (selectedCountryInfo?._clickedName || selectedCountryInfo?.name || 'Country') : `${campaignRoster.length} ${campaignRoster.length === 1 ? 'country' : 'countries'}`}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button onClick={() => setReportPreview(null)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 13px', borderRadius: 8, border: '1px solid #E8EDF6', background: '#FFFFFF', color: '#64748B', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                <X size={13} /> Close
              </button>
              <button onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', borderRadius: 8, border: '1px solid #0F172A', background: '#0F172A', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', boxShadow: '0 1px 3px rgba(15,23,42,0.18)' }}
                onMouseEnter={e => (e.currentTarget.style.background = '#1E293B')} onMouseLeave={e => (e.currentTarget.style.background = '#0F172A')}>
                <FileDown size={13} /> Export PDF
              </button>
            </div>
          </div>
          {/* Scrollable page preview */}
          <div style={{ flex: 1, overflow: 'auto', padding: '26px 16px 60px' }} onClick={e => { if (e.target === e.currentTarget) setReportPreview(null); }}>
            <div style={{ width: 794, maxWidth: '94vw', margin: '0 auto', background: '#FFFFFF', boxShadow: '0 24px 70px rgba(0,0,0,0.32)', borderRadius: 2 }}>
              {reportPreview === 'single' ? (
                <CountryReport country={selectedCountryInfo} />
              ) : (
                campaignRoster.map((c, idx) => <div key={idx}><CountryReport country={c} /></div>)
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── STRATEGY OVERLAY ── */}
      {showStrategy && (
        <div className="strategy-overlay" style={{
          position: 'fixed', top: isEmbed && !embedRoomy ? 0 : 52, left: 0, right: 0, bottom: 0, zIndex: 90, background: '#F6F8FC',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <StrategyWorkspace initialIso3={selectedIsoCode} initialInputs={initialStrategyInputs} />
        </div>
      )}
    </>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div style={{ width: '100vw', height: '100vh', background: '#F8F9FB' }} />}>
      <HomeContent />
    </Suspense>
  );
}
