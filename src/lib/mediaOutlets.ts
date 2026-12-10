// Resolver for named news outlets per country (Reuters Institute Digital News Report 2025,
// CC BY 4.0, measured). Real, cited candidate trusted messengers — never invented names.
// Absent market -> null (honest gap; DNR covers 48 markets).

import outlets from '@/lib/database/media_outlets.json';

const DB = outlets as Record<string, any>;

export interface Outlet { name: string; net?: number; trust?: number; weekly?: number }
export interface MediaOutlets {
    iso3: string;
    year: number | null;
    trusted: Outlet[];   // sorted by net trust (trust% − distrust%)
    mostUsed: Outlet[];  // sorted by weekly reach %
}

export function getMediaOutlets(iso3?: string): MediaOutlets | null {
    if (!iso3) return null;
    const r = DB[iso3];
    if (!r || (!r.trusted && !r.most_used)) return null;
    return {
        iso3,
        year: r.year ?? null,
        trusted: (r.trusted || []) as Outlet[],
        mostUsed: (r.most_used || []) as Outlet[],
    };
}

export function mediaOutletsSource(m: MediaOutlets) {
    return {
        title: 'Most-trusted and most-used news brands',
        publisher: 'Reuters Institute Digital News Report',
        year: m.year,
        url: 'https://www.digitalnewsreport.org/',
        quality_score: 2,
    };
}
