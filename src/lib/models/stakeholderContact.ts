/**
 * ── MODEL: STAKEHOLDER CONTACT ───────────────────────────────────────────────
 * Separate table for multiple contact points per stakeholder.
 *
 * RELATIONAL EQUIVALENT:
 *   CREATE TABLE stakeholder_contacts (
 *     id UUID PRIMARY KEY,
 *     stakeholder_id UUID NOT NULL REFERENCES stakeholders(id) ON DELETE CASCADE,
 *     ...
 *   );
 *
 * ASSOCIATIONS:
 *   stakeholder_contact → belongs_to stakeholder (via stakeholder_id)
 *
 * DESIGN:
 *   - One stakeholder can have many contacts (1:N).
 *   - `channel` references the controlled CONTACT_CHANNELS taxonomy.
 *   - `is_primary` flags the main contact for each channel type.
 *   - Verification is per-contact, not per-stakeholder.
 */

import type { ContactChannelKey, VerificationStatus } from '../constants/stakeholderTaxonomy';

export interface StakeholderContact {
    id: string;                               // UUID
    stakeholder_id: string;                   // FK → stakeholders.id
    channel: ContactChannelKey;               // FK → CONTACT_CHANNELS
    value: string;                            // The actual contact info (email, URL, phone, handle)
    label?: string;                           // Human-readable label ("Press Office", "Dr. X — Head of Comms")
    is_primary: boolean;                      // Is this the main contact for this channel?
    verification_status: VerificationStatus;
    last_verified_at: string | null;          // ISO 8601
    notes?: string;                           // E.g. "Only active during business hours GMT+3"
    created_at: string;
    updated_at: string;
}

export function validateStakeholderContact(c: Partial<StakeholderContact>): string[] {
    const errors: string[] = [];
    if (!c.id) errors.push('id is required');
    if (!c.stakeholder_id) errors.push('stakeholder_id is required');
    if (!c.channel) errors.push('channel is required');
    if (!c.value || c.value.length === 0) errors.push('value is required');
    return errors;
}
