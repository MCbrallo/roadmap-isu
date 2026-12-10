// Communication Feasibility Index (CFI), 0-100.
// Components and weights (unchanged, published): internet reach 30, youth share 20,
// press freedom 30, science trust 20.
//
// Missing-data policy (methodology note, 2026-07):
// - A missing input is NEVER scored as the worst band. When an input is absent
//   from the source data (an honest gap), the score is computed over the
//   available components and rescaled to 0-100 ("renormalised"). This covers
//   the 30 states not covered by the press-freedom source index AND, since the
//   2026-07-17 revision, science trust "unknown" (no survey coverage, 88
//   entities) - previously scored 0, the same as "low", which biased against
//   states without survey infrastructure.
// - If less than half of the index weight is observable (< 50 of 100), no score
//   is produced: the country shows "no reliable data" and receives no tier.
// - An input that is PRESENT but unparseable (e.g. prose in a numeric field) is
//   a data defect, not a gap: it is excluded from scoring and reported loudly.

export type CfiComponentKey = 'internet' | 'youth' | 'press' | 'trust';

export interface CfiComponent {
    key: CfiComponentKey;
    earned: number;
    max: number;
    /** False when the input is absent (honest gap) or invalid → excluded and renormalised. */
    present: boolean;
}

export interface CfiDetail {
    /** Renormalised 0-100 score, or null when observable weight < MIN_OBSERVABLE_WEIGHT. */
    score: number | null;
    components: CfiComponent[];
    /** Component keys excluded from scoring (gap or invalid). */
    missing: CfiComponentKey[];
    /** True when the score was computed over less than the full 100 weight. */
    renormalised: boolean;
    /** Sum of max over present components (0-100). */
    availableWeight: number;
    /** Inputs that were present but unparseable — a data defect, reported loudly. */
    invalid: CfiComponentKey[];
}

/** Below this observable weight no score is produced (e.g. Somaliland, Antarctica). */
export const MIN_OBSERVABLE_WEIGHT = 50;

const PRESS_POINTS: Record<string, number> = {
    good: 30, satisfactory: 25, problematic: 15, difficult: 5, very_serious: 0,
};
const TRUST_POINTS: Record<string, number> = { high: 20, moderate: 10, low: 0 };

function warnInvalid(iso: string, key: CfiComponentKey, value: unknown) {
    // Loud by design: an invalid CFI input is a data defect that must not pass silently.
    // scripts/check_cfi_inputs.mjs enforces the same rules at verify/CI time.
    console.error(`[CFI] invalid ${key} input for ${iso}:`, JSON.stringify(value)?.slice(0, 120));
}

export function calculateCFIDetail(iso: string, data: any): CfiDetail {
    const components: CfiComponent[] = [];
    const invalid: CfiComponentKey[] = [];

    // 1. Internet reach (max 30) · users_pct in [0, 100]
    const netRaw = data?.internet?.users_pct;
    if (netRaw === null || netRaw === undefined) {
        components.push({ key: 'internet', earned: 0, max: 30, present: false });
    } else {
        const net = Number(netRaw);
        if (!Number.isFinite(net) || net < 0 || net > 100) {
            warnInvalid(iso, 'internet', netRaw);
            invalid.push('internet');
            components.push({ key: 'internet', earned: 0, max: 30, present: false });
        } else {
            components.push({ key: 'internet', earned: (net / 100) * 30, max: 30, present: true });
        }
    }

    // 2. Youth share (max 20) · banded
    const pop = data?.population;
    const youthRaw = pop && typeof pop === 'object' ? pop.youth_share_pct : undefined;
    if (youthRaw === null || youthRaw === undefined) {
        components.push({ key: 'youth', earned: 0, max: 20, present: false });
    } else {
        const youth = Number(youthRaw);
        if (!Number.isFinite(youth) || youth < 0 || youth > 100) {
            warnInvalid(iso, 'youth', youthRaw);
            invalid.push('youth');
            components.push({ key: 'youth', earned: 0, max: 20, present: false });
        } else {
            components.push({ key: 'youth', earned: youth > 50 ? 20 : youth > 30 ? 10 : 5, max: 20, present: true });
        }
    }

    // 3. Press freedom (max 30) · five source-index bands
    const press = data?.communication_environment?.press_freedom_tier;
    if (press === null || press === undefined || press === '') {
        components.push({ key: 'press', earned: 0, max: 30, present: false });
    } else if (press in PRESS_POINTS) {
        components.push({ key: 'press', earned: PRESS_POINTS[press], max: 30, present: true });
    } else {
        warnInvalid(iso, 'press', press);
        invalid.push('press');
        components.push({ key: 'press', earned: 0, max: 30, present: false });
    }

    // 4. Science trust (max 20) · "unknown" = no survey coverage, an honest gap
    const trust = data?.trust?.science_trust;
    if (trust === null || trust === undefined || trust === '' || trust === 'unknown') {
        components.push({ key: 'trust', earned: 0, max: 20, present: false });
    } else if (trust in TRUST_POINTS) {
        components.push({ key: 'trust', earned: TRUST_POINTS[trust], max: 20, present: true });
    } else {
        warnInvalid(iso, 'trust', trust);
        invalid.push('trust');
        components.push({ key: 'trust', earned: 0, max: 20, present: false });
    }

    const availableWeight = components.reduce((a, c) => a + (c.present ? c.max : 0), 0);
    const missing = components.filter(c => !c.present).map(c => c.key);
    const earned = components.reduce((a, c) => a + (c.present ? c.earned : 0), 0);

    const score = availableWeight >= MIN_OBSERVABLE_WEIGHT
        ? Math.round((earned / availableWeight) * 100)
        : null;

    return { score, components, missing, renormalised: availableWeight < 100, availableWeight, invalid };
}

/** Renormalised CFI, or null when too little of the index is observable. */
export function calculateCFI(iso: string, data: any): number | null {
    return calculateCFIDetail(iso, data).score;
}

export function getCFITier(cfi: number | null) {
    if (cfi === null || cfi === undefined || !Number.isFinite(cfi)) {
        return { label: '—', name: 'No reliable data', color: 'bg-slate-500/10 text-slate-500 ring-slate-500/20' };
    }
    if (cfi >= 75) return { label: 'T1', name: 'Highly Receptive', color: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20' };
    if (cfi >= 50) return { label: 'T2', name: 'Accessible / Nuanced', color: 'bg-blue-500/10 text-blue-700 ring-blue-500/20' };
    if (cfi >= 30) return { label: 'T3', name: 'Friction Heavy', color: 'bg-amber-500/10 text-amber-700 ring-amber-500/20' };
    return { label: 'T4', name: 'Severely Constricted', color: 'bg-red-500/10 text-red-700 ring-red-500/20' };
}
