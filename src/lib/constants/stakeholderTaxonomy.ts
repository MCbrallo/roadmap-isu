/**
 * ── STAKEHOLDER TAXONOMY ─────────────────────────────────────────────────────
 * Controlled vocabulary for stakeholder classification.
 * 
 * DESIGN NOTES:
 * - Primary types map 1:1 to the Strategy Matrix VL 4.19 stakeholder column.
 * - Subtypes are optional and provide granular segmentation within each type.
 * - When migrating to Supabase/Postgres, these become a `stakeholder_types`
 *   lookup table with `type_key` as primary key.
 * - All keys are snake_case for DB portability.
 */

// ── PRIMARY STAKEHOLDER TYPES ────────────────────────────────────────────────

export const STAKEHOLDER_TYPES = {
    government:                 { key: 'government',                 label: 'Government',                  sort: 1 },
    space_agency:               { key: 'space_agency',               label: 'Space Agency',                sort: 2 },
    private_company:            { key: 'private_company',            label: 'Private Company',             sort: 3 },
    academia:                   { key: 'academia',                   label: 'Academia',                    sort: 4 },
    investor:                   { key: 'investor',                   label: 'Investor',                    sort: 5 },
    international_institution:  { key: 'international_institution',  label: 'International Institution',   sort: 6 },
    ngo:                        { key: 'ngo',                        label: 'NGO / Civil Society',         sort: 7 },
} as const;

export type StakeholderTypeKey = keyof typeof STAKEHOLDER_TYPES;

// ── SUBTYPES (per primary type) ──────────────────────────────────────────────

export const STAKEHOLDER_SUBTYPES: Record<StakeholderTypeKey, readonly { key: string; label: string }[]> = {
    government: [
        { key: 'ministry',           label: 'Ministry / Department' },
        { key: 'regulator',          label: 'Regulator' },
        { key: 'legislature',        label: 'Legislature / Parliament' },
        { key: 'executive',          label: 'Head of State / Executive' },
        { key: 'military',           label: 'Defence / Military' },
    ],
    space_agency: [
        { key: 'national_agency',    label: 'National Space Agency' },
        { key: 'regional_body',      label: 'Regional Space Organisation' },
        { key: 'public_research',    label: 'Public Research Body' },
    ],
    private_company: [
        { key: 'upstream',           label: 'Upstream (Launch, Manufacturing)' },
        { key: 'midstream',          label: 'Midstream (Satellite Ops, Ground Segment)' },
        { key: 'downstream',         label: 'Downstream (Data, Applications, Services)' },
        { key: 'support_services',   label: 'Support Services (Insurance, Legal, Consulting)' },
    ],
    academia: [
        { key: 'university',         label: 'University / Faculty' },
        { key: 'research_institute', label: 'Research Institute' },
        { key: 'think_tank',         label: 'Think Tank / Policy Lab' },
    ],
    investor: [
        { key: 'vc',                 label: 'Venture Capital' },
        { key: 'sovereign_fund',     label: 'Sovereign Wealth Fund' },
        { key: 'development_bank',   label: 'Development Bank / DFI' },
        { key: 'private_equity',     label: 'Private Equity' },
        { key: 'corporate_vc',       label: 'Corporate Venture Capital' },
    ],
    international_institution: [
        { key: 'un_body',            label: 'UN Body (UNOOSA, ITU, COPUOS)' },
        { key: 'multilateral',       label: 'Multilateral Organisation' },
        { key: 'regional_bloc',      label: 'Regional Bloc (EU, AU, ASEAN)' },
    ],
    ngo: [
        { key: 'advocacy',           label: 'Advocacy / Campaigning' },
        { key: 'grassroots',         label: 'Grassroots / Community' },
        { key: 'professional_assoc', label: 'Professional Association' },
        { key: 'media_org',          label: 'Media Organisation' },
    ],
} as const;

// ── CONTACT CHANNEL TYPES ────────────────────────────────────────────────────

export const CONTACT_CHANNELS = {
    official_email:   { key: 'official_email',   label: 'Official Email' },
    press_email:      { key: 'press_email',      label: 'Press / Media Email' },
    office_phone:     { key: 'office_phone',     label: 'Office Phone' },
    website:          { key: 'website',           label: 'Website' },
    contact_form:     { key: 'contact_form',     label: 'Contact Form URL' },
    linkedin:         { key: 'linkedin',         label: 'LinkedIn' },
    x_twitter:        { key: 'x_twitter',        label: 'X (Twitter)' },
    spokesperson:     { key: 'spokesperson',     label: 'Spokesperson / Public Affairs' },
} as const;

export type ContactChannelKey = keyof typeof CONTACT_CHANNELS;

// ── VERIFICATION STATUSES ────────────────────────────────────────────────────

export const VERIFICATION_STATUSES = {
    unverified:      { key: 'unverified',      label: 'Unverified',        sort: 0 },
    pending_review:  { key: 'pending_review',  label: 'Pending Review',    sort: 1 },
    verified:        { key: 'verified',        label: 'Verified',          sort: 2 },
    outdated:        { key: 'outdated',        label: 'Outdated',          sort: 3 },
    disputed:        { key: 'disputed',        label: 'Disputed',          sort: 4 },
} as const;

export type VerificationStatus = keyof typeof VERIFICATION_STATUSES;
