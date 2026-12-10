/**
 * ── DATA MODEL INDEX ─────────────────────────────────────────────────────────
 * Barrel export + association documentation for the stakeholder intelligence layer.
 *
 * ┌─────────────────────────────────────────────────────────────────────────────┐
 * │                        ENTITY RELATIONSHIP MAP                              │
 * │                                                                             │
 * │  ┌──────────────────────┐                                                   │
 * │  │ Country              │  (existing: countryRegistry.ts + audited_dump)    │
 * │  │ PK: iso3             │                                                   │
 * │  └──────────┬───────────┘                                                   │
 * │             │ 1:N                                                           │
 * │             ▼                                                               │
 * │  ┌──────────────────────┐     ┌──────────────────────────┐                  │
 * │  │ Stakeholder          │────▶│ StakeholderContact        │                 │
 * │  │ PK: id (UUID)        │ 1:N │ PK: id (UUID)            │                 │
 * │  │ FK: country_iso3     │     │ FK: stakeholder_id        │                 │
 * │  │ FK: stakeholder_type │     └──────────────────────────┘                  │
 * │  └──────────┬───────────┘                                                   │
 * │             │ 1:N                                                           │
 * │             ▼                                                               │
 * │  ┌──────────────────────┐                                                   │
 * │  │ StakeholderSource    │                                                   │
 * │  │ PK: id (UUID)        │                                                   │
 * │  │ FK: stakeholder_id   │                                                   │
 * │  └──────────────────────┘                                                   │
 * │                                                                             │
 * │  Country (iso3) ────── 1:1 ─────▶ CountryCommunicationProfile              │
 * │                                    FK: country_iso3                         │
 * │                                    FK: archetype_key → ARCHETYPES          │
 * │                                                                             │
 * │  LOOKUP TABLES (constants/):                                                │
 * │  ├── STAKEHOLDER_TYPES      (stakeholderTaxonomy.ts)                       │
 * │  ├── STAKEHOLDER_SUBTYPES   (stakeholderTaxonomy.ts)                       │
 * │  ├── CONTACT_CHANNELS       (stakeholderTaxonomy.ts)                       │
 * │  ├── VERIFICATION_STATUSES  (stakeholderTaxonomy.ts)                       │
 * │  ├── TIERS                  (archetypeRegistry.ts)                          │
 * │  ├── ARCHETYPES             (archetypeRegistry.ts)                          │
 * │  ├── SKM_BOXES              (archetypeRegistry.ts)                          │
 * │  ├── AGE_COHORTS            (archetypeRegistry.ts)                          │
 * │  ├── TEITAS_PILLARS         (archetypeRegistry.ts)                          │
 * │  └── COMMUNICATION_PHASES   (archetypeRegistry.ts)                          │
 * └─────────────────────────────────────────────────────────────────────────────┘
 *
 * NON-BREAKING GUARANTEES:
 * 1. No existing file is modified by these models.
 * 2. No existing type interface is extended or altered.
 * 3. Country linkage uses `iso3` string (same as countryRegistry.ts + audited_dump.json).
 * 4. All new data lives in separate JSON stores (future: separate Supabase tables).
 * 5. Existing queries (`resolveCountryDossier`, `getRealTemporalHistory`) are untouched.
 * 6. Every model file is self-contained with its own validation function.
 * 7. All changes are reversible: delete models/ + constants/ directories to fully revert.
 */

// ── Models ───────────────────────────────────────────────────────────────────
export type { Stakeholder } from './stakeholder';
export type { StakeholderContact } from './stakeholderContact';
export type { StakeholderSource, SourceType } from './stakeholderSource';
export type { CountryCommunicationProfile } from './countryCommunicationProfile';

// ── Validators ───────────────────────────────────────────────────────────────
export { validateStakeholder, createStakeholderId } from './stakeholder';
export { validateStakeholderContact } from './stakeholderContact';
export { validateStakeholderSource } from './stakeholderSource';
export { validateCountryCommunicationProfile } from './countryCommunicationProfile';

// ── Constants (re-export for convenience) ────────────────────────────────────
export {
    STAKEHOLDER_TYPES,
    STAKEHOLDER_SUBTYPES,
    CONTACT_CHANNELS,
    VERIFICATION_STATUSES,
} from '../constants/stakeholderTaxonomy';

export type { StakeholderTypeKey, ContactChannelKey, VerificationStatus } from '../constants/stakeholderTaxonomy';

export {
    TIERS, ARCHETYPES, SKM_BOXES, AGE_COHORTS, TEITAS_PILLARS, COMMUNICATION_PHASES,
    classifyTierBySpaceCapability, classifyArchetype,
} from '../constants/archetypeRegistry';

export type { TierNumber, ArchetypeKey, AgeCohortKey, TeitasPillarKey } from '../constants/archetypeRegistry';
