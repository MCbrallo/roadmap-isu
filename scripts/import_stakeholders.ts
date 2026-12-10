/**
 * ── IMPORT: STAKEHOLDERS ─────────────────────────────────────────────────────
 * Imports stakeholder records from a CSV or JSON file into stakeholders.json.
 *
 * USAGE:
 *   npx tsx scripts/import_stakeholders.ts data/stakeholders.csv
 *   npx tsx scripts/import_stakeholders.ts data/stakeholders.csv --dry-run
 *   npx tsx scripts/import_stakeholders.ts data/stakeholders.json
 *
 * DEDUP STRATEGY:
 *   Match on: country_iso3 + stakeholder_type + normalized(name)
 *   If match found → update (upsert). If not → create with new UUID.
 *
 * CSV COLUMNS (header row required):
 *   country_iso3, name, name_local, stakeholder_type, subtype,
 *   description_short, official_website, priority_score, relevance_score,
 *   public_visibility_score, confidence_score, verification_status,
 *   engagement_phase, skm_box_primary, notes, active_status
 *
 * JSON FORMAT:
 *   Array of objects with same field names.
 */

import * as path from 'path';
import {
    parseCliArgs, loadJsonFile, loadCsvFile, JsonStore,
    stakeholderDedupKey, normalizeKey, isValidCountry,
    emptyResult, printResult, timestamp, type ImportResult,
} from './importEngine';

const VALID_TYPES = ['government', 'space_agency', 'private_company', 'academia', 'investor', 'international_institution', 'ngo'];
const VALID_VERIF = ['unverified', 'pending_review', 'verified', 'outdated', 'disputed'];

const DB_PATH = path.resolve(__dirname, '../src/lib/database/stakeholders.json');

function run() {
    const { filePath, dryRun } = parseCliArgs();
    const isJson = filePath.endsWith('.json');

    console.log(`\nImporting stakeholders from: ${filePath}`);
    console.log(`Mode: ${dryRun ? 'DRY RUN (no writes)' : 'LIVE'}\n`);

    // Load input
    const rows: Record<string, any>[] = isJson
        ? loadJsonFile<any[]>(filePath)
        : loadCsvFile(filePath);

    // Load existing store
    const store = new JsonStore<any>(DB_PATH);
    const result: ImportResult = emptyResult();
    result.total = rows.length;

    // Build dedup index from existing data
    const dedupIndex = new Map<string, string>(); // dedupKey → store key (UUID)
    for (const [key, record] of Object.entries(store.all())) {
        const dk = stakeholderDedupKey(record.country_iso3, record.stakeholder_type, record.name);
        dedupIndex.set(dk, key);
    }

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowNum = i + 1;

        // ── Validate required fields ──
        if (!row.country_iso3 || !row.name || !row.stakeholder_type) {
            result.invalid++;
            result.errors.push({ row: rowNum, message: 'Missing required: country_iso3, name, or stakeholder_type' });
            continue;
        }

        const iso3 = String(row.country_iso3).toUpperCase().trim();
        const type = String(row.stakeholder_type).toLowerCase().trim();
        const name = String(row.name).trim();

        // ── Validate country ──
        if (!isValidCountry(iso3)) {
            result.invalid++;
            result.errors.push({ row: rowNum, field: 'country_iso3', message: `Unknown country: ${iso3}` });
            continue;
        }

        // ── Validate type ──
        if (!VALID_TYPES.includes(type)) {
            result.invalid++;
            result.errors.push({ row: rowNum, field: 'stakeholder_type', message: `Invalid type: ${type}. Valid: ${VALID_TYPES.join(', ')}` });
            continue;
        }

        // ── Validate scores ──
        const scoreFields = ['priority_score', 'relevance_score', 'public_visibility_score', 'confidence_score'];
        let scoreError = false;
        for (const sf of scoreFields) {
            if (row[sf] !== undefined && row[sf] !== '') {
                const val = Number(row[sf]);
                if (isNaN(val) || val < 0 || val > 100) {
                    result.invalid++;
                    result.errors.push({ row: rowNum, field: sf, message: `Must be 0–100, got: ${row[sf]}` });
                    scoreError = true;
                    break;
                }
            }
        }
        if (scoreError) continue;

        // ── Validate verification_status ──
        const verif = row.verification_status ? String(row.verification_status).toLowerCase().trim() : 'unverified';
        if (!VALID_VERIF.includes(verif)) {
            result.invalid++;
            result.errors.push({ row: rowNum, field: 'verification_status', message: `Invalid status: ${verif}` });
            continue;
        }

        // ── Build record ──
        const now = timestamp();
        const dedupKey = stakeholderDedupKey(iso3, type, name);
        const existingId = dedupIndex.get(dedupKey);

        const record = {
            id: existingId || crypto.randomUUID(),
            country_iso3: iso3,
            name,
            name_local: row.name_local || undefined,
            stakeholder_type: type,
            subtype: row.subtype || undefined,
            description_short: row.description_short || undefined,
            official_website: row.official_website || undefined,
            priority_score: row.priority_score !== undefined && row.priority_score !== '' ? Number(row.priority_score) : 50,
            relevance_score: row.relevance_score !== undefined && row.relevance_score !== '' ? Number(row.relevance_score) : 50,
            public_visibility_score: row.public_visibility_score !== undefined && row.public_visibility_score !== '' ? Number(row.public_visibility_score) : 50,
            confidence_score: row.confidence_score !== undefined && row.confidence_score !== '' ? Number(row.confidence_score) : 30,
            verification_status: verif,
            source_count: 0,
            last_verified_at: verif === 'verified' ? now : null,
            active_status: row.active_status !== undefined ? String(row.active_status).toLowerCase() !== 'false' : true,
            created_at: existingId ? (store.get(existingId)?.created_at || now) : now,
            updated_at: now,
            engagement_phase: row.engagement_phase ? Number(row.engagement_phase) : undefined,
            skm_box_primary: row.skm_box_primary ? Number(row.skm_box_primary) : undefined,
            notes: row.notes || undefined,
        };

        if (existingId) {
            store.set(existingId, record);
            result.updated++;
        } else {
            store.set(record.id, record);
            dedupIndex.set(dedupKey, record.id);
            result.created++;
        }
    }

    // ── Write ──
    if (!dryRun) {
        store.save();
        console.log(`✓ Written to ${DB_PATH}`);
    }

    printResult('Stakeholder Import', result, dryRun);
}

run();
