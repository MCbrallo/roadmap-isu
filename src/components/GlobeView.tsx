'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import mapIndex from '@/lib/database/map_index.json';
import type { MapMetric } from './WorldMap';
import type { SieveFilters } from '@/lib/sieve';

// Dynamic import — react-globe.gl uses Three.js/WebGL
const Globe = dynamic(() => import('react-globe.gl').then((m) => m.default), {
    ssr: false,
    loading: () => (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8F9FB' }}>
            <div style={{ textAlign: 'center' }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', border: '2px solid rgba(0,0,0,0.05)', borderTopColor: '#0F172A', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
                <span style={{ fontSize: 11, color: '#64748B', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', fontFamily: 'var(--font-display)' }}>Initializing Globe</span>
            </div>
        </div>
    ),
});

const GEO_URL = 'https://unpkg.com/world-atlas@2.0.2/countries-110m.json';

interface GlobeViewProps {
    onCountryClick: (name: string, isoCode: string) => void;
    selectedIsoCode?: string;
    activeMetric: MapMetric;
    sieveFilters?: SieveFilters;
    /** ISO3 codes the Ask assistant matched · lit on the globe and framed. */
    highlightIsos?: string[];
    /** Bumped each time a new Ask answer arrives, to retrigger the fly-to-fit. */
    highlightNonce?: number;
}

// ISO numeric → ISO3 mapping for world-atlas
const NUM_TO_ISO3: Record<string, string> = {
    '004':'AFG','008':'ALB','010':'ATA','012':'DZA','016':'ASM','020':'AND','024':'AGO','028':'ATG',
    '031':'AZE','032':'ARG','036':'AUS','040':'AUT','044':'BHS','048':'BHR','050':'BGD','051':'ARM',
    '052':'BRB','056':'BEL','060':'BMU','064':'BTN','068':'BOL','070':'BIH','072':'BWA','076':'BRA',
    '084':'BLZ','090':'SLB','096':'BRN','100':'BGR','104':'MMR','108':'BDI','112':'BLR','116':'KHM',
    '120':'CMR','124':'CAN','132':'CPV','140':'CAF','144':'LKA','148':'TCD','152':'CHL','156':'CHN',
    '158':'TWN','170':'COL','174':'COM','178':'COG','180':'COD','184':'COK','188':'CRI','191':'HRV',
    '192':'CUB','196':'CYP','203':'CZE','204':'BEN','208':'DNK','214':'DOM','218':'ECU','222':'SLV',
    '226':'GNQ','231':'ETH','232':'ERI','233':'EST','234':'FRO','238':'FLK','242':'FJI','246':'FIN',
    '250':'FRA','258':'PYF','262':'DJI','266':'GAB','268':'GEO','270':'GMB','275':'PSE','276':'DEU',
    '288':'GHA','296':'KIR','300':'GRC','304':'GRL','308':'GRD','316':'GUM','320':'GTM','324':'GIN',
    '328':'GUY','332':'HTI','340':'HND','348':'HUN','352':'ISL','356':'IND','360':'IDN','364':'IRN',
    '368':'IRQ','372':'IRL','376':'ISR','380':'ITA','384':'CIV','388':'JAM','392':'JPN','398':'KAZ',
    '400':'JOR','404':'KEN','408':'PRK','410':'KOR','414':'KWT','417':'KGZ','418':'LAO','422':'LBN',
    '426':'LSO','428':'LVA','430':'LBR','434':'LBY','438':'LIE','440':'LTU','442':'LUX','450':'MDG',
    '454':'MWI','458':'MYS','462':'MDV','466':'MLI','470':'MLT','478':'MRT','480':'MUS','484':'MEX',
    '492':'MCO','496':'MNG','498':'MDA','499':'MNE','504':'MAR','508':'MOZ','512':'OMN','516':'NAM',
    '520':'NRU','524':'NPL','528':'NLD','540':'NCL','548':'VUT','554':'NZL','558':'NIC','562':'NER',
    '566':'NGA','570':'NIU','578':'NOR','583':'FSM','585':'PLW','586':'PAK','591':'PAN','598':'PNG',
    '600':'PRY','604':'PER','608':'PHL','616':'POL','620':'PRT','624':'GNB','626':'TLS','630':'PRI',
    '634':'QAT','642':'ROU','643':'RUS','646':'RWA','659':'KNA','662':'LCA','670':'VCT','674':'SMR',
    '678':'STP','682':'SAU','686':'SEN','688':'SRB','690':'SYC','694':'SLE','702':'SGP','703':'SVK',
    '704':'VNM','705':'SVN','706':'SOM','710':'ZAF','716':'ZWE','724':'ESP','728':'SSD','729':'SDN',
    '732':'ESH','740':'SUR','748':'SWZ','752':'SWE','756':'CHE','760':'SYR','762':'TJK','764':'THA',
    '768':'TGO','776':'TON','780':'TTO','784':'ARE','788':'TUN','792':'TUR','795':'TKM','798':'TUV',
    '800':'UGA','804':'UKR','807':'MKD','818':'EGY','826':'GBR','834':'TZA','840':'USA','854':'BFA',
    '858':'URY','860':'UZB','862':'VEN','876':'WLF','887':'YEM','894':'ZMB',
    '-99':'CYN',
};

export default function GlobeView({ onCountryClick, selectedIsoCode, activeMetric, sieveFilters, highlightIsos, highlightNonce }: GlobeViewProps) {
    const globeEl = useRef<any>(null);
    const [countries, setCountries] = useState<any[]>([]);
    const [hoveredD, setHoveredD] = useState<any>(null);
    const [dimensions, setDimensions] = useState({ w: 800, h: 600 });
    const containerRef = useRef<HTMLDivElement>(null);
    const [globeReady, setGlobeReady] = useState(false);
    // Set by the power-management effect · call to wake the render loop and re-arm the idle timer.
    const wakeRef = useRef<() => void>(() => {});

    // Set of Ask-highlighted ISO3 codes · lit regardless of the active metric.
    const highlightSet = useMemo(() => new Set((highlightIsos ?? []).map(s => s.toUpperCase())), [highlightIsos]);

    // Load topology & convert to GeoJSON features
    useEffect(() => {
        import('topojson-client').then(topojson => {
            fetch(GEO_URL)
                .then(r => r.json())
                .then(world => {
                    const land = topojson.feature(world, world.objects.countries) as any;
                    setCountries(land.features);
                })
                .catch(() => {
                    // Fallback: try alternative URL
                    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
                        .then(r => r.json())
                        .then(world => {
                            const topojsonClient = require('topojson-client');
                            const land = topojsonClient.feature(world, world.objects.countries) as any;
                            setCountries(land.features);
                        });
                });
        });
    }, []);

    // Track container size
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const obs = new ResizeObserver(entries => {
            const { width, height } = entries[0].contentRect;
            setDimensions({ w: width, h: height });
        });
        obs.observe(el);
        return () => obs.disconnect();
    }, []);

    // Globe controls
    useEffect(() => {
        if (!globeEl.current) return;
        const controls = globeEl.current.controls();
        controls.autoRotate = false;
        controls.autoRotateSpeed = 0.4;
        controls.enableDamping = true;
        controls.dampingFactor = 0.15;
        controls.maxDistance = 500;
        controls.minDistance = 120;

        // Set initial camera
        globeEl.current.pointOfView({ lat: 25, lng: 10, altitude: 2.2 }, 0);
    }, [countries.length > 0]);

    // Focus on selected country
    useEffect(() => {
        if (!selectedIsoCode || !globeEl.current || countries.length === 0) return;
        const feat = countries.find((f: any) => {
            const id = String(f.id || f.properties?.id || '');
            return NUM_TO_ISO3[id] === selectedIsoCode;
        });
        if (!feat) return;

        // Calculate centroid
        const coords = feat.geometry?.coordinates;
        if (!coords) return;
        let lat = 0, lng = 0, count = 0;
        const flatten = (arr: any): void => {
            if (typeof arr[0] === 'number') { lng += arr[0]; lat += arr[1]; count++; }
            else arr.forEach(flatten);
        };
        flatten(coords);
        if (count > 0) {
            globeEl.current.pointOfView({ lat: lat / count, lng: lng / count, altitude: 1.8 }, 800);
        }
    }, [selectedIsoCode, countries]);

    // Frame the Ask-highlighted countries · average their centroids and pull the
    // altitude back proportionally to how spread out they are, so a global answer
    // zooms out and a regional one leans in. Retriggered by highlightNonce.
    useEffect(() => {
        if (!globeEl.current || countries.length === 0 || highlightSet.size === 0) return;
        const cents: Array<{ lat: number; lng: number }> = [];
        for (const feat of countries) {
            const id = String(feat.id || feat.properties?.id || '');
            if (!highlightSet.has(NUM_TO_ISO3[id])) continue;
            const coords = feat.geometry?.coordinates;
            if (!coords) continue;
            let la = 0, ln = 0, c = 0;
            const flat = (arr: any): void => {
                if (typeof arr[0] === 'number') { ln += arr[0]; la += arr[1]; c++; }
                else arr.forEach(flat);
            };
            flat(coords);
            if (c > 0) cents.push({ lat: la / c, lng: ln / c });
        }
        if (!cents.length) return;
        const avLat = cents.reduce((s, p) => s + p.lat, 0) / cents.length;
        const avLng = cents.reduce((s, p) => s + p.lng, 0) / cents.length;
        const lngSpread = Math.max(...cents.map(p => p.lng)) - Math.min(...cents.map(p => p.lng));
        const latSpread = Math.max(...cents.map(p => p.lat)) - Math.min(...cents.map(p => p.lat));
        const spread = Math.max(lngSpread, latSpread);
        const altitude = spread > 120 ? 2.6 : spread > 70 ? 2.2 : spread > 30 ? 1.9 : 1.6;
        globeEl.current.pointOfView({ lat: avLat, lng: avLng, altitude }, 1100);
    }, [highlightNonce, highlightSet, countries]);

    // Power management · the WebGL render loop runs only while it can be seen and
    // something is moving. Hidden tab or offscreen canvas → hard pause. No camera,
    // pointer or data activity for a few seconds → idle pause (autorotate is off,
    // so a paused frame is pixel-identical to a live one). Low-core devices get a
    // lower devicePixelRatio cap. This is what stops the globe from pegging the
    // CPU in background tabs and inside the iPoster iframe.
    useEffect(() => {
        const el = containerRef.current;
        const g = globeEl.current;
        if (!globeReady || !el || !g) return;

        let hidden = document.visibilityState === 'hidden';
        let offscreen = false;
        let idle = false;
        let idleTimer: ReturnType<typeof setTimeout> | undefined;

        const apply = () => { if (hidden || offscreen || idle) g.pauseAnimation(); else g.resumeAnimation(); };
        const wake = () => {
            idle = false;
            apply();
            clearTimeout(idleTimer);
            idleTimer = setTimeout(() => { idle = true; apply(); }, 4000);
        };
        wakeRef.current = wake;

        const onVis = () => { hidden = document.visibilityState === 'hidden'; if (hidden) apply(); else wake(); };
        document.addEventListener('visibilitychange', onVis);

        const io = new IntersectionObserver(([entry]) => {
            offscreen = !entry.isIntersecting;
            if (offscreen) apply(); else wake();
        });
        io.observe(el);

        const pointerEvents = ['pointerdown', 'pointermove', 'wheel', 'touchstart'] as const;
        pointerEvents.forEach(ev => el.addEventListener(ev, wake, { passive: true }));

        // Damping inertia and autorotation go through controls updates · keep frames
        // flowing until the camera actually settles.
        let controls: any;
        try { controls = g.controls(); controls.addEventListener('change', wake); } catch { }

        try {
            const lowEnd = (navigator.hardwareConcurrency || 8) <= 4;
            g.renderer().setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 2));
        } catch { }

        wake();
        return () => {
            clearTimeout(idleTimer);
            document.removeEventListener('visibilitychange', onVis);
            io.disconnect();
            pointerEvents.forEach(ev => el.removeEventListener(ev, wake));
            if (controls) controls.removeEventListener('change', wake);
            wakeRef.current = () => {};
        };
    }, [globeReady]);

    // Repaint-relevant changes (recolors, selection flights, Ask highlights, resizes)
    // need live frames · wake the loop so they render, then let it idle out again.
    useEffect(() => {
        wakeRef.current();
    }, [activeMetric, selectedIsoCode, sieveFilters, highlightSet, highlightNonce, countries, dimensions]);

    // Get ISO3 from feature
    const getIso3 = useCallback((feat: any) => {
        const id = String(feat?.id || feat?.properties?.id || '');
        return NUM_TO_ISO3[id] || feat?.properties?.ISO_A3 || feat?.properties?.iso_a3 || '';
    }, []);

    // Color function - SYNCED WITH 2D
    const getColor = useCallback((feat: any) => {
        const iso3 = getIso3(feat);
        if (!iso3) return '#E8E6E1';
        if (iso3 === selectedIsoCode) return '#000000'; // Dark slate for selected
        // Ask matches are lit in the brand accent blue, above whatever the metric paints.
        if (highlightSet.has(iso3)) return '#2563EB';

        const d = (mapIndex as any)[iso3];
        if (!d) return '#E8E6E1';

        if (sieveFilters?.active) {
            if (sieveFilters.maxMedianAge < 100 && (d.median_age || 100) > sieveFilters.maxMedianAge) return "rgba(232, 230, 225, 0.2)";
            if (sieveFilters.minInternet > 0 && (d.n || 0) < sieveFilters.minInternet) return "rgba(232, 230, 225, 0.2)";
            if (sieveFilters.spaceTiers && !sieveFilters.spaceTiers.includes(d.tier_numeric || 4)) return "rgba(232, 230, 225, 0.2)";
        }

        if (activeMetric === 'press_freedom') {
            const freedom = d.p || '';
            if (freedom === 'good' || freedom === 'satisfactory') return "#10B981";
            if (freedom === 'problematic') return "#F59E0B";
            if (freedom === 'difficult' || freedom === 'very_serious') return "#EF4444";
            return '#E8E6E1';
        }
        if (activeMetric === 'connectivity') {
            const pct = d.n;
            if (!pct) return '#E8E6E1';
            if (pct > 90) return "#2D4B73"; // Dark blue
            if (pct > 70) return "#5C7C9E"; // Med blue
            if (pct > 50) return "#96AEC5"; // Light blue
            if (pct > 0) return "#DCE4EC";
            return '#E8E6E1';
        }
        if (activeMetric === 'trust_science') {
            const t = d.t || '';
            if (t === 'high') return "#3E5C76";
            if (t === 'moderate') return "#748CAB";
            if (t === 'low') return "#F0EFEB";
            return '#E8E6E1';
        }
        // space_capability
        const tier = d.c || '';
        if (tier === 'tier1_leading') return "#1B3022";
        if (tier === 'tier2_advanced') return "#3A5A40";
        if (tier === 'tier3_emerging') return "#A3B18A";
        if (tier === 'tier4_user' || tier === 'tier4_nascent') return "#DAD7CD";
        if (tier === 'tier5_no_agency' || tier === 'tier5_minimal') return "#EBE9E3";
        return '#EBE9E3';
    }, [activeMetric, selectedIsoCode, getIso3, sieveFilters, highlightSet]);

    const handleClick = useCallback((feat: any) => {
        const iso3 = getIso3(feat);
        const name = feat?.properties?.name || feat?.properties?.NAME || iso3;
        if (iso3) onCountryClick(name, iso3);
    }, [getIso3, onCountryClick]);

    const handleHover = useCallback((feat: any) => {
        setHoveredD(feat || null);
        if (globeEl.current) {
            globeEl.current.controls().autoRotate = false; // Never autorotate
        }
    }, []);

    // Tooltip label - LIGHT THEME
    const getLabel = useCallback((feat: any) => {
        const iso3 = getIso3(feat);
        const name = feat?.properties?.name || feat?.properties?.NAME || iso3;
        const d = iso3 ? (mapIndex as any)[iso3] : null;
        if (!d) return `<div style="background:rgba(255,255,255,0.95);backdrop-filter:blur(12px);padding:8px 14px;border-radius:8px;font-family:var(--font-display),system-ui;border:1px solid #E2E8F0;box-shadow:0 10px 25px rgba(0,0,0,0.05)"><div style="font-size:14px;font-weight:700;color:#0F172A;letter-spacing:-0.02em">${name}</div></div>`;
        return `
            <div style="background:rgba(255,255,255,0.95);backdrop-filter:blur(16px);padding:12px 16px;border-radius:10px;min-width:180px;font-family:var(--font-display),system-ui;border:1px solid #E2E8F0;box-shadow:0 10px 30px rgba(0,0,0,0.08)">
                <div style="font-size:15px;font-weight:800;color:#0F172A;letter-spacing:-0.02em;margin-bottom:4px">${name}</div>
                <div style="font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#059669;margin-bottom:8px">INDEXED 2026</div>
                <div style="display:flex;flex-direction:column;gap:3px;font-size:11px">
                    <div style="display:flex;justify-content:space-between"><span style="color:#64748B">Internet</span><span style="color:#0F172A;font-weight:700">${d.n || '—'}%</span></div>
                    <div style="display:flex;justify-content:space-between"><span style="color:#64748B">Trust</span><span style="color:#0F172A;font-weight:700;text-transform:capitalize">${d.t || '—'}</span></div>
                    <div style="display:flex;justify-content:space-between"><span style="color:#64748B">Space</span><span style="color:#0F172A;font-weight:700;text-transform:capitalize">${d.c?.split('_').slice(1).join(' ') || '—'}</span></div>
                </div>
            </div>`;
    }, [getIso3]);

    return (
        <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
            {countries.length > 0 && (
                <Globe
                    ref={globeEl}
                    width={dimensions.w}
                    height={dimensions.h}
                    backgroundColor="rgba(0,0,0,0)"
                    showGlobe={true}
                    globeImageUrl="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'><rect width='10' height='10' fill='%23E0F2FE'/></svg>"
                    showAtmosphere={true}
                    atmosphereColor="#E2E8F0"
                    atmosphereAltitude={0.15}
                    polygonsData={countries}
                    polygonCapColor={getColor}
                    polygonSideColor={() => '#CBD5E1'}
                    polygonStrokeColor={() => '#FFFFFF'}
                    polygonAltitude={(d: any) => { const i = getIso3(d); return i === selectedIsoCode ? 0.04 : highlightSet.has(i) ? 0.03 : 0.01; }}
                    polygonLabel={getLabel}
                    onPolygonClick={handleClick}
                    onPolygonHover={handleHover}
                    animateIn={true}
                    onGlobeReady={() => setGlobeReady(true)}
                />
            )}

            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                .scene-tooltip {
                    background: transparent !important;
                    padding: 0 !important;
                    box-shadow: none !important;
                    color: inherit !important;
                }
            `}</style>
        </div>
    );
}
