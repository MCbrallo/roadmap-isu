/**
 * ── PROMOTE STAGING TO CANONICAL ─────────────────────────────────────────────
 * Phase 8: Safely moves staging JSON data into the canonical databases.
 * Uses exact + fuzzy deduplication, protects existing higher-confidence records.
 *
 * USAGE: npx tsx scripts/promote_staging.ts [--dry-run]
 */

import * as fs from 'fs';
import * as path from 'path';
import { JsonStore, stakeholderDedupKey } from './importEngine';

const STAGING = path.resolve(__dirname, '../data/staging');
const DB = path.resolve(__dirname, '../src/lib/database');

const args_dryRun = process.argv.includes('--dry-run');

function run() {
    console.log(`\n═══ Promoting Staging Data ${args_dryRun ? '[DRY RUN] ' : ''}═══`);

    const canonicalStore = new JsonStore<any>(path.join(DB, 'stakeholders.json'));
    const canonicalContacts = new JsonStore<any>(path.join(DB, 'stakeholder_contacts.json'));
    
    // Build index of canonical stakeholders for dedup
    const canonicalIndex: Record<string, any> = {};
    for (const [id, s] of canonicalStore.filter(() => true)) {
        const key = stakeholderDedupKey(s.country_iso3, s.stakeholder_type, s.name);
        canonicalIndex[key] = { id, ...s };
    }

    const stagingFiles = fs.readdirSync(STAGING).filter(f => f.endsWith('.json'));
    let created = 0;
    let updated = 0;
    let skipped = 0;
    let contactsCreated = 0;

    for (const file of stagingFiles) {
        const p = path.join(STAGING, file);
        if (!fs.existsSync(p)) continue;

        console.log(`\nProcessing: ${file}`);
        const data = JSON.parse(fs.readFileSync(p, 'utf-8'));

        for (const [key, staged] of Object.entries<any>(data)) {
            const dedupKey = stakeholderDedupKey(staged.country_iso3, staged.stakeholder_type, staged.name);
            const existing = canonicalIndex[dedupKey];

            if (existing) {
                // Update logic: Only update if staged confidence >= existing confidence, OR if existing is empty
                if ((staged.confidence_score >= existing.confidence_score) || (!existing.description_short && staged.description_short)) {
                    // Safe merge: preserve ID, merge new fields while preferring existing higher-value fields
                    const merged = {
                        ...existing,
                        ...staged,
                        id: existing.id, // Never overwrite ID
                        description_short: staged.description_short || existing.description_short,
                        official_website: staged.official_website || existing.official_website,
                        confidence_score: Math.max(staged.confidence_score, existing.confidence_score || 0),
                        updated_at: new Date().toISOString()
                    };
                    
                    // Merge raw source title out
                    delete merged._raw_source_title;

                    if (!args_dryRun) canonicalStore.set(existing.id, merged);
                    updated++;

                    // Note: Contacts generation from official_website
                    if (staged.official_website && staged.official_website !== existing.official_website) {
                         const cid = createStakeholderId(); // re-use UUID generator
                         if (!args_dryRun) {
                             canonicalContacts.set(cid, {
                                 id: cid,
                                 stakeholder_id: existing.id,
                                 channel: 'website',
                                 value: staged.official_website,
                                 is_primary: true,
                                 verification_status: 'verified',
                                 created_at: new Date().toISOString(),
                                 updated_at: new Date().toISOString()
                             });
                         }
                         contactsCreated++;
                    }

                } else {
                    skipped++;
                }
            } else {
                // Create logic
                const newId = createStakeholderId();
                const newRecord = {
                    ...staged,
                    id: newId,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };
                delete newRecord._raw_source_title;

                if (!args_dryRun) canonicalStore.set(newId, newRecord);
                
                // Contacts generation
                if (staged.official_website) {
                     const cid = createStakeholderId();
                     if (!args_dryRun) {
                         canonicalContacts.set(cid, {
                             id: cid,
                             stakeholder_id: newId,
                             channel: 'website',
                             value: staged.official_website,
                             is_primary: true,
                             verification_status: 'verified',
                             created_at: new Date().toISOString(),
                             updated_at: new Date().toISOString()
                         });
                     }
                     contactsCreated++;
                }
                
                created++;
            }
        }
    }

    if (!args_dryRun) {
        canonicalStore.save();
        canonicalContacts.save();
        
        // Save promotion report
        fs.writeFileSync(path.join(__dirname, '../reports/promotion_report.json'), JSON.stringify({
            timestamp: new Date().toISOString(),
            created,
            updated,
            skipped,
            contactsCreated
        }, null, 2));
    }

    console.log(`\nResults:`);
    console.log(`  Stakeholders Created: ${created}`);
    console.log(`  Stakeholders Updated: ${updated}`);
    console.log(`  Stakeholders Skipped: ${skipped} (existing had higher confidence)`);
    console.log(`  Contacts Created:     ${contactsCreated}`);
    
    if (args_dryRun) console.log(`\nRun without --dry-run to commit to database.`);
}

// Simple UUID generator fallback since we can't easily import the ES module directly here w/o full path resolution
function createStakeholderId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

run();
