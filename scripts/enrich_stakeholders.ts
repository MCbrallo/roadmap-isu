/**
 * ── ENRICH STAKEHOLDERS PIPELINE ──────────────────────────────────────────────
 * High-signal OSINT enrichment using Gemini 2.5 Pro with Google Search Grounding.
 *
 * USAGE: 
 *   node --env-file=.env.local -r tsx scripts/enrich_stakeholders.ts --iso3=FRA
 *   node --env-file=.env.local -r tsx scripts/enrich_stakeholders.ts --all
 */

import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
    console.error('Error: GEMINI_API_KEY is not set in environment.');
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const STAGING_DIR = path.join(process.cwd(), 'data', 'staging');
if (!fs.existsSync(STAGING_DIR)) {
    fs.mkdirSync(STAGING_DIR, { recursive: true });
}

// ── SCHEMA DEFINITION ─────────────────────────────────────────────────────────

const StakeholderSchema = {
    type: Type.ARRAY,
    description: "List of highly verified space-related stakeholders for the country.",
    items: {
        type: Type.OBJECT,
        properties: {
            country_iso3: { type: Type.STRING, description: "3-letter ISO code" },
            name: { type: Type.STRING, description: "Official name of the organization" },
            stakeholder_type: { 
                type: Type.STRING, 
                description: "Must be one of: government, space_agency, private_company, academia, investor, international_institution, ngo"
            },
            subtype: { type: Type.STRING, description: "E.g., upstream, downstream, university, national_agency, ministry" },
            description_short: { type: Type.STRING, description: "1-2 sentence description including key capabilities/missions" },
            official_website: { type: Type.STRING, description: "Valid URL of the organization, e.g. https://www.nasa.gov" },
            priority_score: { type: Type.NUMBER, description: "0-100 strategic priority" },
            relevance_score: { type: Type.NUMBER, description: "0-100 relevance to civil/commercial space" },
            public_visibility_score: { type: Type.NUMBER, description: "0-100 general public awareness" },
            confidence_score: { type: Type.NUMBER, description: "How confident are you in this data (0-100)" },
            verification_status: { type: Type.STRING, description: "Must be 'pending_review'" },
            skm_box_primary: { type: Type.NUMBER, description: "1-9 stakeholder mapping box (usually 9 for prime agencies, 6-8 for top tier)" }
        },
        required: [
            "country_iso3", "name", "stakeholder_type", "subtype", 
            "description_short", "priority_score", "relevance_score", 
            "confidence_score", "verification_status"
        ]
    }
};

// ── PROMPT ENGINEERING ────────────────────────────────────────────────────────

const buildPrompt = (iso3: string) => `
You are a senior geopolitical space intelligence analyst.
Conduct a rigorous OSINT search for space-sector stakeholders in the country with ISO3 code: ${iso3}.

REQUIREMENTS:
1. Find top-tier real organizations:
   - The primary National Space Agency or equivalent Ministry.
   - 1-3 Major Domestic Aerospace Companies (Upstream or Downstream).
   - 1-2 Top Universities with active aerospace/satellite programs.
   - Any major scientific NGOs or government space-military branches if civilian-aligned.
2. DO NOT INVENT entries. If the country has none, return an empty array.
3. Every entry MUST be a real, verifiable organization.
4. Set 'verification_status' strictly to 'pending_review'.
5. Set confidence_score high (80-95) if grounded securely, lower if inferred.
6. Provide their official website. If not found, omit it.

7. RETURN STRICTLY A RAW JSON ARRAY AND NOTHING ELSE. Do not use Markdown blocks.
[{ "country_iso3": "...", "name": "...", "stakeholder_type": "...", "subtype": "...", "description_short": "...", "official_website": "...", "priority_score": 90, "relevance_score": 90, "public_visibility_score": 80, "confidence_score": 90, "verification_status": "pending_review" }]
`;

// ── RUNNER ────────────────────────────────────────────────────────────────────

async function enrichCountry(iso3: string) {
    console.log(`\n[ENRICH] Processing ISO3: ${iso3}`);
    console.log(`[ENRICH] Invoking Gemini Search-Grounded OSINT...`);
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: buildPrompt(iso3),
            config: {
                tools: [{ googleSearch: {} }],
                temperature: 0.1 // minimal hallucination
            }
        });

        const rawText = response.text || "[]";
        // Clean markdown backticks if present
        const text = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        let records: any[] = [];
        try {
            records = JSON.parse(text);
        } catch(e) {
            console.error(`[ENRICH] JSON Parse failed for ${iso3}. Raw text:`, text);
            return;
        }

        if (records.length === 0) {
            console.log(`[ENRICH] No reliable stakeholders found for ${iso3}.`);
            return;
        }

        // Format to staging format (Record map)
        // using deduplication key pattern: iso3_type_name
        const stagingMap: Record<string, any> = {};
        for(const r of records) {
            // Light normalization
            r.stakeholder_type = r.stakeholder_type.toLowerCase().trim();
            const safeName = r.name.toLowerCase().replace(/[^a-z0-9]/g, '');
            const key = `${r.country_iso3}_${r.stakeholder_type}_${safeName}`;
            
            // Fallbacks & security
            r.verification_status = 'pending_review';
            if (r.priority_score > 100) r.priority_score = 100;
            if (!r.official_website || !r.official_website.startsWith('http')) {
                delete r.official_website;
            }

            stagingMap[key] = r;
        }

        const outPath = path.join(STAGING_DIR, `enriched_agencies_${iso3.toLowerCase()}.json`);
        fs.writeFileSync(outPath, JSON.stringify(stagingMap, null, 2));
        
        console.log(`[ENRICH] Successfully wrote ${records.length} stakeholders for ${iso3} to: ${outPath}`);

    } catch (e) {
        console.error(`[ENRICH] API Call failed for ${iso3}:`, e);
    }
}

async function runAll() {
    const DB_PATH = path.join(process.cwd(), 'src', 'lib', 'database', 'audited_dump.json');
    if (!fs.existsSync(DB_PATH)) {
        console.error(`[ENRICH] Cannot find database at ${DB_PATH}`);
        return;
    }
    
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    const isoCodes = Object.keys(db);
    
    console.log(`[ENRICH] Found ${isoCodes.length} countries. Starting sequential enrichment...`);
    
    for (let i = 0; i < isoCodes.length; i++) {
        const iso3 = isoCodes[i];
        console.log(`\n[ENRICH] Progress: ${i+1}/${isoCodes.length}`);
        await enrichCountry(iso3);
        
        if (i < isoCodes.length - 1) {
            await new Promise(r => setTimeout(r, 2000));
        }
    }
    
    console.log(`\n[ENRICH] All requested countries processed! Run 'npx tsx scripts/promote_staging.ts' to merge.`);
}

async function run() {
    const args = process.argv.slice(2);
    
    if (args.includes('--all')) {
        await runAll();
    } else {
        const isoArg = args.find(a => a.startsWith('--iso3='));
        if (isoArg) {
            const iso3 = isoArg.split('=')[1].toUpperCase();
            await enrichCountry(iso3);
        } else {
            console.error("Please provide --iso3=XXX or --all");
        }
    }
}

run();
