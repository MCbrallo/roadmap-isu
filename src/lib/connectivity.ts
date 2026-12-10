// Resolver for the World Bank connectivity dataset (CC BY 4.0, measured — not modelled).
// Surfaces a country's mobile/broadband/internet access and a derived access-profile label,
// always with World Bank provenance. Absent country -> null (honest gap).

import conn from '@/lib/database/connectivity.json';

const DB = conn as Record<string, any>;

export interface Connectivity {
    iso3: string;
    mobile_subs_per_100: number | null;
    fixed_bb_per_100: number | null;
    internet_users_pct: number | null;
    electricity_access_pct: number | null;
    year: number | null;
}

export interface ConnectivitySource {
    title: string;
    publisher: string;
    year: number | null;
    url: string;
    quality_score: number;
}

export function getConnectivity(iso3?: string): Connectivity | null {
    if (!iso3) return null;
    const r = DB[iso3];
    if (!r) return null;
    const year = Math.max(
        r.mobile_subs_per_100_year || 0,
        r.fixed_bb_per_100_year || 0,
        r.internet_users_pct_year || 0,
        r.electricity_access_pct_year || 0,
    ) || null;
    return {
        iso3,
        mobile_subs_per_100: r.mobile_subs_per_100 ?? null,
        fixed_bb_per_100: r.fixed_bb_per_100 ?? null,
        internet_users_pct: r.internet_users_pct ?? null,
        electricity_access_pct: r.electricity_access_pct ?? null,
        year,
    };
}

export function connectivitySource(c: Connectivity): ConnectivitySource {
    return {
        title: 'Mobile, broadband & internet subscriptions',
        publisher: 'World Bank Open Data',
        year: c.year,
        url: 'https://data.worldbank.org',
        quality_score: 1,
    };
}

// Derived (from measured World Bank values) access profile. Fixed-broadband penetration is the
// strongest signal of whether an audience is reachable beyond mobile.
export function accessProfile(c: Connectivity | null): { label: string; note: string } | null {
    if (!c || c.fixed_bb_per_100 == null) return null;
    const bb = c.fixed_bb_per_100;
    const label = bb >= 25 ? 'Fixed-capable'
        : bb >= 8 ? 'Mixed access'
        : bb >= 1 ? 'Mobile-first'
        : 'Mobile-only';
    let note = label === 'Mobile-only'
        ? 'Almost no fixed broadband, so reach the audience on mobile and offline channels.'
        : label === 'Mobile-first'
        ? 'Fixed broadband is marginal: mobile leads, with offline as a complement.'
        : label === 'Mixed access'
        ? 'Mobile dominates but a fixed broadband segment is reachable.'
        : 'A substantial fixed broadband base supports longer form and desktop formats.';
    const elec = c.electricity_access_pct;
    if (elec != null && elec < 70) {
        note += ` Only ${Math.round(elec)}% have electricity, so broadcast and digital are constrained; radio and community channels lead.`;
    }
    return { label, note };
}
