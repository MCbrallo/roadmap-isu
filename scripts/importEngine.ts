/**
 * ── IMPORT ENGINE ────────────────────────────────────────────────────────────
 * Core import infrastructure: file loading, deduplication, dry-run, logging.
 * Used by all import scripts. Does NOT touch existing data paths.
 *
 * Convention: follows existing `scripts/*.ts` pattern (npx tsx scripts/...).
 */

import * as fs from 'fs';
import * as path from 'path';

// ── IMPORT RESULT TRACKING ───────────────────────────────────────────────────

export interface ImportResult {
    created: number;
    updated: number;
    skipped: number;
    invalid: number;
    errors: { row: number; field?: string; message: string }[];
    warnings: string[];
    total: number;
}

export function emptyResult(): ImportResult {
    return { created: 0, updated: 0, skipped: 0, invalid: 0, errors: [], warnings: [], total: 0 };
}

export function printResult(label: string, result: ImportResult, dryRun: boolean): void {
    const prefix = dryRun ? '[DRY RUN] ' : '';
    console.log(`\n${prefix}═══ ${label} ═══`);
    console.log(`  Total rows:  ${result.total}`);
    console.log(`  Created:     ${result.created}`);
    console.log(`  Updated:     ${result.updated}`);
    console.log(`  Skipped:     ${result.skipped}`);
    console.log(`  Invalid:     ${result.invalid}`);
    if (result.errors.length > 0) {
        console.log(`\n  ── Errors (${result.errors.length}) ──`);
        result.errors.slice(0, 20).forEach(e => {
            console.log(`    Row ${e.row}: ${e.field ? `[${e.field}] ` : ''}${e.message}`);
        });
        if (result.errors.length > 20) console.log(`    ... and ${result.errors.length - 20} more`);
    }
    if (result.warnings.length > 0) {
        console.log(`\n  ── Warnings (${result.warnings.length}) ──`);
        result.warnings.slice(0, 10).forEach(w => console.log(`    ⚠ ${w}`));
    }
    console.log('');
}

// ── FILE LOADING ─────────────────────────────────────────────────────────────

export function loadJsonFile<T = any>(filePath: string): T {
    const abs = path.resolve(filePath);
    if (!fs.existsSync(abs)) throw new Error(`File not found: ${abs}`);
    const raw = fs.readFileSync(abs, 'utf-8');
    return JSON.parse(raw) as T;
}

export function loadCsvFile(filePath: string): Record<string, string>[] {
    const abs = path.resolve(filePath);
    if (!fs.existsSync(abs)) throw new Error(`File not found: ${abs}`);
    const raw = fs.readFileSync(abs, 'utf-8').trim();
    const lines = raw.split('\n');
    if (lines.length < 2) throw new Error('CSV must have at least a header and one data row');

    const headers = parseCsvLine(lines[0]);
    const rows: Record<string, string>[] = [];

    for (let i = 1; i < lines.length; i++) {
        const values = parseCsvLine(lines[i]);
        const row: Record<string, string> = {};
        headers.forEach((h, idx) => { row[h.trim()] = (values[idx] || '').trim(); });
        rows.push(row);
    }
    return rows;
}

function parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (const char of line) {
        if (char === '"') { inQuotes = !inQuotes; continue; }
        if (char === ',' && !inQuotes) { result.push(current); current = ''; continue; }
        current += char;
    }
    result.push(current);
    return result;
}

// ── DATA STORE (JSON-backed, keyed storage) ──────────────────────────────────

export class JsonStore<T extends { id?: string }> {
    private data: Record<string, T>;
    private filePath: string;

    constructor(filePath: string) {
        this.filePath = path.resolve(filePath);
        const raw = fs.existsSync(this.filePath)
            ? JSON.parse(fs.readFileSync(this.filePath, 'utf-8'))
            : {};
        // Strip metadata keys (start with _)
        this.data = {};
        for (const [k, v] of Object.entries(raw)) {
            if (!k.startsWith('_')) this.data[k] = v as T;
        }
    }

    get(key: string): T | undefined { return this.data[key]; }
    has(key: string): boolean { return key in this.data; }
    set(key: string, value: T): void { this.data[key] = value; }
    all(): Record<string, T> { return { ...this.data }; }
    count(): number { return Object.keys(this.data).length; }

    /** Find first record matching predicate */
    find(predicate: (value: T, key: string) => boolean): [string, T] | undefined {
        for (const [k, v] of Object.entries(this.data)) {
            if (predicate(v, k)) return [k, v];
        }
        return undefined;
    }

    /** Find all records matching predicate */
    filter(predicate: (value: T, key: string) => boolean): [string, T][] {
        return Object.entries(this.data).filter(([k, v]) => predicate(v, k));
    }

    save(): void {
        const output = {
            _schema_version: '1.0.0',
            _last_import: new Date().toISOString(),
            _record_count: Object.keys(this.data).length,
            ...this.data,
        };
        fs.writeFileSync(this.filePath, JSON.stringify(output, null, 2), 'utf-8');
    }
}

// ── DEDUPLICATION HELPERS ────────────────────────────────────────────────────

/** Normalize string for dedup matching: lowercase, trim, collapse whitespace */
export function normalizeKey(s: string): string {
    return s.toLowerCase().trim().replace(/\s+/g, ' ');
}

/** Build a composite dedup key for stakeholders: country + type + normalized name */
export function stakeholderDedupKey(countryIso3: string, type: string, name: string): string {
    return `${countryIso3.toUpperCase()}::${type}::${normalizeKey(name)}`;
}

/** Build a composite dedup key for contacts: stakeholder_id + channel */
export function contactDedupKey(stakeholderId: string, channel: string): string {
    return `${stakeholderId}::${channel}`;
}

// ── COUNTRY VALIDATION ───────────────────────────────────────────────────────

let _countrySet: Set<string> | null = null;

export function getValidCountryCodes(): Set<string> {
    if (_countrySet) return _countrySet;
    const dbPath = path.resolve(__dirname, '../src/lib/database/audited_dump.json');
    if (fs.existsSync(dbPath)) {
        const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
        _countrySet = new Set(Object.keys(db));
    } else {
        _countrySet = new Set();
    }
    return _countrySet;
}

export function isValidCountry(iso3: string): boolean {
    return getValidCountryCodes().has(iso3.toUpperCase());
}

// ── CLI HELPERS ──────────────────────────────────────────────────────────────

export interface CliArgs {
    filePath: string;
    dryRun: boolean;
}

export function parseCliArgs(): CliArgs {
    const args = process.argv.slice(2);
    const dryRun = args.includes('--dry-run') || args.includes('-n');
    const filePath = args.find(a => !a.startsWith('-')) || '';

    if (!filePath) {
        console.error('Usage: npx tsx scripts/<importer>.ts <file_path> [--dry-run]');
        console.error('  --dry-run, -n  Preview changes without writing');
        process.exit(1);
    }

    return { filePath, dryRun };
}

export function timestamp(): string {
    return new Date().toISOString();
}
