// Shared number formatting for display surfaces.

/**
 * Population for compact display. Below 0.1M the old 1-decimal "0.0M" read as
 * missing data (audit issue 7b) - small states switch to thousands: "39K".
 */
export function fmtPopulation(n: number | null | undefined): string {
    if (n === null || n === undefined || !Number.isFinite(n) || n <= 0) return '--';
    if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
    if (n >= 1e5) return `${(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3) return `${Math.round(n / 1e3)}K`;
    return String(Math.round(n));
}
