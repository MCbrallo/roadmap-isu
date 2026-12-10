export interface SieveFilters {
    active: boolean;
    maxMedianAge: number;
    minInternet: number;
    minLiteracy: number;
    spaceTiers: number[]; // e.g. [1, 2, 3, 4]
}

export const defaultSieve: SieveFilters = {
    active: false,
    maxMedianAge: 100,
    minInternet: 0,
    minLiteracy: 0,
    spaceTiers: [1, 2, 3, 4, 5]
};
