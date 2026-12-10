"use client";

import React, { memo, useState, useCallback, useEffect } from "react";
import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";
import { geoCentroid, geoBounds } from "d3-geo";
import { resolveByNumeric, searchCountries } from "@/lib/countryRegistry";
import mapIndex from "@/lib/database/map_index.json";
import { Search } from "lucide-react";
import { useIsMobile } from "@/lib/useIsMobile";
import type { SieveFilters } from "@/lib/sieve";

const geoUrl = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json";

// We don't need hardcoded tier arrays anymore since we resolve dynamically,
// but for highlighting "rich" vs "proxy", we can check `_is_specific` or evidence tiers.

export type MapMetric = 'press_freedom' | 'connectivity' | 'space_capability' | 'trust_science';

const MemoizedMapGeographies = memo(({
    geographies,
    selectedIsoCode,
    activeMetric,
    onCountryClick,
    getFill,
    setHoveredIso,
    setTooltip,
    sieveFilters,
    highlightSet,
}: any) => {
    return (
        <>
            {geographies.map((geo: any) => {
                const resolved = resolveByNumeric(String(geo.id));
                // Fallback: some territories have no UN numeric code (e.g. Somaliland id=undefined)
                // Resolve them by their properties.name instead
                const NAME_OVERRIDES: Record<string, string> = {
                    'Somaliland': 'XSL',
                };
                const iso3 = resolved?.iso3 || NAME_OVERRIDES[geo.properties?.name] || String(geo.id);
                const displayName = resolved?.name || geo.properties?.name || `Geography ${geo.id}`;
                const isSelected = !!selectedIsoCode && selectedIsoCode === iso3;
                const isHighlighted = !isSelected && !!highlightSet?.has(iso3);

                return (
                    <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        onClick={() => onCountryClick(displayName, iso3)}
                        onMouseEnter={(e: any) => {
                            setHoveredIso(iso3);
                            const rect = (e.target as Element).closest('svg')?.getBoundingClientRect();
                            if (rect) {
                                setTooltip({ iso: iso3, name: displayName, x: e.clientX - rect.left, y: e.clientY - rect.top });
                            }
                        }}
                        onMouseLeave={() => { setHoveredIso(null); setTooltip(null); }}
                        style={{
                            default: {
                                fill: isHighlighted ? "#2563EB" : getFill(iso3, isSelected),
                                stroke: "#F4F6FA",
                                strokeWidth: 0.5,
                                outline: "none",
                                transition: "fill 200ms ease",
                                vectorEffect: "non-scaling-stroke",
                            },
                            hover: {
                                fill: isSelected ? "#0B2447" : "#1976D2",
                                stroke: "#F4F6FA",
                                strokeWidth: 0.6,
                                outline: "none",
                                vectorEffect: "non-scaling-stroke",
                                cursor: "pointer",
                            },
                            pressed: {
                                fill: "#0B2447",
                                stroke: "#F4F6FA",
                                strokeWidth: 0.5,
                                outline: "none",
                                vectorEffect: "non-scaling-stroke",
                            },
                        }}
                    />
                );
            })}
        </>
    );
}, (prev, next) => {
    return prev.geographies === next.geographies &&
        prev.selectedIsoCode === next.selectedIsoCode &&
        prev.activeMetric === next.activeMetric &&
        prev.sieveFilters === next.sieveFilters &&
        prev.highlightSet === next.highlightSet;
});
MemoizedMapGeographies.displayName = "MemoizedMapGeographies";

interface WorldMapProps {
    onCountryClick: (name: string, isoCode: string) => void;
    selectedIsoCode?: string;
    activeMetric?: MapMetric;
    sieveFilters?: SieveFilters;
    /** ISO3 codes the Ask assistant matched · lit in the brand accent blue. */
    highlightIsos?: string[];
}

const WorldMap: React.FC<WorldMapProps> = ({ onCountryClick, selectedIsoCode, activeMetric = 'press_freedom', sieveFilters, highlightIsos }) => {
    // Stable signature so the memoized layer only re-renders when the set changes.
    const highlightKey = (highlightIsos ?? []).join(',');
    const highlightSet = React.useMemo(() => new Set((highlightIsos ?? []).map(s => s.toUpperCase())), [highlightKey]);
    const [hoveredIso, setHoveredIso] = useState<string | null>(null);
    const [tooltip, setTooltip] = useState<{ iso: string, name: string; x: number; y: number } | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<{ name: string, iso3: string }[]>([]);
    const isMobile = useIsMobile();

    // Zoom and pan state
    const positionRef = React.useRef({ coordinates: [0, 0] as [number, number], zoom: 1 });
    const [position, setPositionState] = useState(positionRef.current);
    const [isAutoPanning, setIsAutoPanning] = useState(false);
    const animationRef = React.useRef<number | null>(null);
    const geographyDataRef = React.useRef<any[]>([]);

    const setPosition = useCallback((pos: { coordinates: [number, number], zoom: number }) => {
        positionRef.current = pos;
        setPositionState(pos);
    }, []);

    const onCountryClickRef = React.useRef(onCountryClick);
    useEffect(() => { onCountryClickRef.current = onCountryClick; }, [onCountryClick]);
    const handleGeoClick = useCallback((name: string, iso: string) => {
        onCountryClickRef.current(name, iso);
    }, []);

    useEffect(() => {
        if (animationRef.current) cancelAnimationFrame(animationRef.current);

        let targetCoords: [number, number] = [0, 0];
        let targetZoom = 1;

        if (selectedIsoCode) {
            const targetGeo = geographyDataRef.current.find((geo: any) => {
                const resolved = resolveByNumeric(String(geo.id));
                return (resolved?.iso3 || String(geo.id)) === selectedIsoCode;
            });

            if (targetGeo) {
                targetCoords = geoCentroid(targetGeo) as [number, number];
                const bounds = geoBounds(targetGeo);
                const dx = bounds[1][0] - bounds[0][0];
                const dy = bounds[1][1] - bounds[0][1];
                targetZoom = Math.min(Math.max(100 / Math.max(dx, dy), 2), 6);
            }
        }

        setIsAutoPanning(true);
        const startZoom = positionRef.current.zoom;
        const startCoords = [...positionRef.current.coordinates];
        const startTime = performance.now();
        const duration = 500; // direct smooth animation

        const tick = (now: number) => {
            const progress = Math.min((now - startTime) / duration, 1);
            // EaseOutCubic: fast start, smooth deceleration
            const ease = 1 - Math.pow(1 - progress, 3);

            setPosition({
                coordinates: [
                    startCoords[0] + (targetCoords[0] - startCoords[0]) * ease,
                    startCoords[1] + (targetCoords[1] - startCoords[1]) * ease
                ] as [number, number],
                zoom: startZoom + (targetZoom - startZoom) * ease
            });

            if (progress < 1) {
                animationRef.current = requestAnimationFrame(tick);
            } else {
                setIsAutoPanning(false);
                animationRef.current = null;
            }
        };
        animationRef.current = requestAnimationFrame(tick);

        return () => {
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
        };
    }, [selectedIsoCode, setPosition]);

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        const q = e.target.value;
        setSearchQuery(q);
        if (q.length > 1) {
            setSearchResults(searchCountries(q).slice(0, 5));
        } else {
            setSearchResults([]);
        }
    };

    const selectFromSearch = (name: string, iso3: string) => {
        setSearchQuery("");
        setSearchResults([]);
        onCountryClick(name, iso3);
    };

    const getFill = useCallback((iso3: string, isSelected: boolean) => {
        if (isSelected) return "var(--color-ink)"; // Deep navy for selected

        try {
            const profile = (mapIndex as Record<string, any>)[iso3];
            if (!profile) return "#E8E6E1";

            if (sieveFilters?.active) {
                if (sieveFilters.maxMedianAge < 100 && (profile.median_age || 100) > sieveFilters.maxMedianAge) return "rgba(232, 230, 225, 0.4)";
                if (sieveFilters.minInternet > 0 && (profile.n || 0) < sieveFilters.minInternet) return "rgba(232, 230, 225, 0.4)";
                if (sieveFilters.spaceTiers && !sieveFilters.spaceTiers.includes(profile.tier_numeric || 4)) return "rgba(232, 230, 225, 0.4)";
            }

            if (activeMetric === 'press_freedom') {
                const freedom = profile.p;
                if (freedom === 'good' || freedom === 'satisfactory') return "#10B981"; // Green
                if (freedom === 'problematic') return "#F59E0B"; // Yellow/Amber
                if (freedom === 'difficult' || freedom === 'very_serious') return "#EF4444"; // Red
                return "#E8E6E1"; // Fallback grey
            }
            if (activeMetric === 'connectivity') {
                const pct = profile.n;
                if (!pct) return "#F2EBE1";
                if (pct > 90) return "#2D4B73"; // Dark blue
                if (pct > 70) return "#5C7C9E"; // Med blue
                if (pct > 50) return "#96AEC5"; // Light blue
                return "#DCE4EC"; // Very light
            }
            if (activeMetric === 'space_capability') {
                const tier = profile.c;
                if (tier === 'tier1_leading') return "#1B3022"; // Dark forest
                if (tier === 'tier2_advanced') return "#3A5A40";
                if (tier === 'tier3_emerging') return "#A3B18A";
                if (tier === 'tier4_user' || tier === 'tier4_nascent') return "#DAD7CD"; // Minimal/User
                if (tier === 'tier5_no_agency' || tier === 'tier5_minimal') return "#EBE9E3"; // Very light
                return "#EBE9E3"; // None/Minimal
            }
            if (activeMetric === 'trust_science') {
                const level = profile.t;
                if (level === 'high') return "#3E5C76";
                if (level === 'moderate') return "#748CAB";
                if (level === 'low') return "#F0EFEB"; // Using light colour for low trust
                return "#F0EFEB";
            }
        } catch (e) {
            return "#E8E6E1";
        }
        return "#E8E6E1";
    }, [activeMetric, sieveFilters]);

    // Render legend based on active metric
    const renderLegend = () => {
        let title = "Press Freedom Index";
        let items: { c: string, l: string }[] = [];

        if (activeMetric === 'press_freedom') {
            title = "Media Freedom Index";
            items = [
                { c: '#10B981', l: 'Good / Satisfactory' },
                { c: '#F59E0B', l: 'Problematic' },
                { c: '#EF4444', l: 'Difficult / Very Serious' },
                { c: '#E8E6E1', l: 'Unknown / Unindexed' },
            ];
        } else if (activeMetric === 'connectivity') {
            title = "Internet Access (%)";
            items = [
                { c: '#2D4B73', l: '> 90%' },
                { c: '#5C7C9E', l: '70% - 90%' },
                { c: '#96AEC5', l: '50% - 70%' },
                { c: '#DCE4EC', l: '< 50%' },
            ];
        } else if (activeMetric === 'space_capability') {
            title = "Space Capability";
            items = [
                { c: '#1B3022', l: 'Tier 1 — Leading' },
                { c: '#3A5A40', l: 'Tier 2 — Advanced' },
                { c: '#A3B18A', l: 'Tier 3 — Emerging' },
                { c: '#DAD7CD', l: 'Tier 4 — Nascent' },
                { c: '#EBE9E3', l: 'Tier 5 — Minimal / No Agency' },
            ];
        } else if (activeMetric === 'trust_science') {
            title = "Trust in Science/Scientists";
            items = [
                { c: '#3E5C76', l: 'High' },
                { c: '#748CAB', l: 'Moderate' },
                { c: '#F0EFEB', l: 'Low / Unknown' },
            ];
        }

        return (
            <div className="hidden md:block absolute bottom-4 left-6 rounded-lg p-3 z-40 pointer-events-auto" style={{ background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)', border: '1px solid #E6ECF7', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
                <div className="text-[9px] uppercase tracking-[0.12em] font-semibold mb-2 px-1" style={{ color: '#7C83A1', fontFamily: 'var(--font-display)' }}>{title}</div>
                <div className="flex flex-col gap-2">
                    {items.map((it) => (
                        <div key={it.l} className="flex items-center gap-2.5 px-1">
                            <span style={{ backgroundColor: it.c }} className="w-3 h-3 rounded-[3px] shrink-0" />
                            <span className="text-[10px] font-medium tracking-tight leading-tight" style={{ color: '#0B2447', fontFamily: 'var(--font-display)' }}>{it.l}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="w-full h-full relative overflow-hidden flex flex-col" style={{ background: 'transparent' }}>

            <div
                style={{ flexGrow: 1, width: '100%', background: 'transparent', position: 'relative', cursor: 'crosshair', overflow: 'hidden' }}
            >
                <ComposableMap
                    projection="geoEqualEarth"
                    projectionConfig={{ scale: 160, center: [0, 0] }}
                    width={800}
                    height={400}
                    preserveAspectRatio="xMidYMid meet"
                    style={{ width: '100%', height: '100%', display: 'block', background: 'transparent' }}
                >
                    <ZoomableGroup
                        center={position.coordinates}
                        zoom={position.zoom}
                        maxZoom={8}
                        minZoom={1}
                        translateExtent={[[-200, -50], [1000, 550]]} // Fixed vertical position at -50
                        onMoveEnd={(pos) => {
                            if (!isAutoPanning) {
                                setPosition(pos);
                            }
                        }}
                        style={{
                            transition: 'none' // Removed CSS transition since we manually interpolate
                        }}
                        filterZoomEvent={(evt: any) => {
                            if (evt.type === 'wheel') return !!evt.ctrlKey;
                            return true;
                        }}
                    >
                        <Geographies geography={geoUrl}>
                            {({ geographies }) => {
                                // Store in ref (safe during render)
                                if (geographyDataRef.current.length === 0 && geographies.length > 0) {
                                    geographyDataRef.current = geographies;
                                }
                                return (
                                    <MemoizedMapGeographies
                                        geographies={geographies}
                                        selectedIsoCode={selectedIsoCode}
                                        activeMetric={activeMetric}
                                        sieveFilters={sieveFilters}
                                        onCountryClick={handleGeoClick}
                                        getFill={getFill}
                                        setHoveredIso={setHoveredIso}
                                        setTooltip={setTooltip}
                                        highlightSet={highlightSet}
                                    />
                                );
                            }}
                        </Geographies>
                    </ZoomableGroup>
                </ComposableMap>
            </div>

            {/* Premium Hover Tooltip */}
            {tooltip && hoveredIso && (
                <div className="absolute z-40 rounded-lg p-3 flex flex-col gap-2 min-w-48 pointer-events-none"
                    style={{
                        left: typeof window !== 'undefined' && tooltip.x > window.innerWidth / 2 ? tooltip.x - 220 : tooltip.x + 15,
                        top: typeof window !== 'undefined' && tooltip.y > window.innerHeight - 200 ? tooltip.y - 130 : tooltip.y + 15,
                        background: 'white',
                        border: '1px solid #E6ECF7',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                    }}
                >
                    {(() => {
                        const d = hoveredIso ? (mapIndex as any)[hoveredIso] : null;
                        if (!d) return null;
                        return (
                            <>
                                <div style={{ borderBottom: '1px solid #E6ECF7', paddingBottom: 6, marginBottom: 4 }}>
                                    <div style={{ fontSize: 15, fontWeight: 600, color: '#0B2447', fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>{tooltip.name}</div>
                                    <div style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#10B981', fontFamily: 'var(--font-display)', marginTop: 2 }}>
                                        INDEXED 2026
                                    </div>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontFamily: 'var(--font-display)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#7C83A1' }}>Internet</span>
                                        <span style={{ fontWeight: 600, color: '#0B2447' }}>{d.n || '—'}%</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#7C83A1' }}>Trust (Sci)</span>
                                        <span style={{ fontWeight: 600, color: '#0B2447', textTransform: 'capitalize' }}>{d.t || '—'}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#7C83A1' }}>Space Cap.</span>
                                        <span style={{ fontWeight: 600, color: '#1976D2', textTransform: 'capitalize' }}>{d.c?.split('_')[0] || '—'}</span>
                                    </div>
                                </div>
                            </>
                        )
                    })()}
                </div>
            )}
        </div>
    );
};

export default memo(WorldMap);
