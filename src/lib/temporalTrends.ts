import temporalDump from './database/temporal_dump.json';

export interface TrendDataPoint {
    year: number;
    internet: number | null;
    urban: number | null;
    life: number | null;
}

/**
 * Returns raw historical data points spanning 2013-2023 from the World Bank Audit DB.
 */
export function getRealTemporalHistory(iso3: string): TrendDataPoint[] {
    const rawData = (temporalDump as Record<string, any[]>)[iso3];
    if (!rawData) {
        // Fallback for territories missing WB data
        return [];
    }
    return rawData;
}
