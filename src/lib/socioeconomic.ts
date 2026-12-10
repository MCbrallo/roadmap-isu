// Resolver for the World Bank socio-economic dataset (CC BY 4.0, measured — not modelled).
// Audience-depth signals: tertiary/secondary school enrolment and income inequality (Gini).
// Absent country -> null (honest gap).

import socio from '@/lib/database/socioeconomic.json';

const DB = socio as Record<string, any>;

export interface Socioeconomic {
    iso3: string;
    tertiary_enrolment_pct: number | null;
    secondary_enrolment_pct: number | null;
    gini_index: number | null;
    rd_pct_gdp: number | null;
    researchers_per_million: number | null;
    female_labor_force_pct: number | null;
    secondary_gpi: number | null;
    women_in_parliament_pct: number | null;
    year: number | null;
}

export function getSocioeconomic(iso3?: string): Socioeconomic | null {
    if (!iso3) return null;
    const r = DB[iso3];
    if (!r) return null;
    const year = Math.max(
        r.tertiary_enrolment_pct_year || 0,
        r.secondary_enrolment_pct_year || 0,
        r.gini_index_year || 0,
        r.rd_pct_gdp_year || 0,
        r.researchers_per_million_year || 0,
        r.female_labor_force_pct_year || 0,
        r.women_in_parliament_pct_year || 0,
    ) || null;
    return {
        iso3,
        tertiary_enrolment_pct: r.tertiary_enrolment_pct ?? null,
        secondary_enrolment_pct: r.secondary_enrolment_pct ?? null,
        gini_index: r.gini_index ?? null,
        rd_pct_gdp: r.rd_pct_gdp ?? null,
        researchers_per_million: r.researchers_per_million ?? null,
        female_labor_force_pct: r.female_labor_force_pct ?? null,
        secondary_gpi: r.secondary_gpi ?? null,
        women_in_parliament_pct: r.women_in_parliament_pct ?? null,
        year,
    };
}

// Plain-language reading of the R&D-intensity (% of GDP) — a measured proxy for a country's
// scientific/technical base, i.e. receptivity to space & science communication.
export function scienceBase(rd: number | null): string | null {
    if (rd == null) return null;
    return rd >= 2.5 ? 'Strong R&D base' : rd >= 1.0 ? 'Moderate R&D base' : rd >= 0.4 ? 'Emerging R&D base' : 'Minimal R&D base';
}

// Plain-language reading of the Gini index (income inequality). Higher = more unequal.
export function giniBand(g: number | null): string | null {
    if (g == null) return null;
    return g >= 45 ? 'High inequality' : g >= 35 ? 'Moderate inequality' : 'Lower inequality';
}
