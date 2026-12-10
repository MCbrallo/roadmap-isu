// Canonical country-set definition (audit issue 4).
//
// The dataset indexes 208 ENTITIES = 193 UN member states + the 15 non-sovereign
// entities listed below. Every count shown in the UI must derive from this
// module, never from a literal.
//
// Note on the published report's "194 countries": 208 - 15 = 193, so 194 does
// not decompose from this dataset under any definition here (193 UN members;
// +Palestine or +Holy See as UN observers would give 194/195 but both are listed
// non-sovereign in the report's own breakdown). Treated as an erratum of the
// report, not of the tool.

/** The 15 indexed entities that are not UN member states. */
export const NON_SOVEREIGN: Record<string, string> = {
    TWN: 'Taiwan',
    HKG: 'Hong Kong',
    MAC: 'Macao',
    XKX: 'Kosovo',
    PSE: 'Palestine',
    VAT: 'Holy See',
    ESH: 'Western Sahara',
    XSL: 'Somaliland',
    ATA: 'Antarctica',
    PRI: 'Puerto Rico',
    GIB: 'Gibraltar',
    NCL: 'New Caledonia',
    PYF: 'French Polynesia',
    GUF: 'French Guiana',
    GRL: 'Greenland',
};

export function isSovereign(iso3: string): boolean {
    return !(iso3 in NON_SOVEREIGN);
}

/**
 * Entities where a communication receptivity score is conceptually not
 * applicable (no permanent civilian population), as opposed to merely lacking
 * data. They are indexed for completeness but never scored or tiered.
 */
export const NOT_APPLICABLE = new Set(['ATA']);

export type CountryScope = 'all' | 'un';

export const SCOPE_LABELS: Record<CountryScope, { label: string; unit: string }> = {
    all: { label: 'All entities', unit: 'indexed' },
    un: { label: 'UN member states', unit: 'UN members' },
};
