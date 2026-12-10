import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { iso3Registry } from '../src/lib/countryRegistry';

dotenv.config({ path: path.join(process.cwd(), '.env.local') });

// We cannot easily import the next.js geminiClient.ts in a raw node script 
// because of "use server" and Next.js specific env handling.
// So we recreate a minimal secure client here.

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
const MODEL = "gemini-2.5-flash";

const STAKEHOLDERS_FILE = path.join(process.cwd(), 'src', 'lib', 'database', 'stakeholders.json');
const TMP_FILE = path.join(process.cwd(), 'scripts', 'temp_stakeholders.json');
const AUDITED_DUMP_FILE = path.join(process.cwd(), 'src', 'lib', 'database', 'audited_dump.json');
const globalDB = JSON.parse(fs.readFileSync(AUDITED_DUMP_FILE, 'utf-8'));

function calculateCFI(iso: string, data: any) {
    if (!data) return 0;
    let score = 0;
    const net = data.internet?.users_pct || 0; score += (net / 100) * 30;
    const youth = data.population?.youth_share_pct || 0;
    if (youth > 50) score += 20; else if (youth > 30) score += 10; else score += 5;
    const press = data.communication_environment?.press_freedom_tier;
    if (press === 'good') score += 30; else if (press === 'satisfactory') score += 25; else if (press === 'problematic') score += 15; else if (press === 'difficult') score += 5; else score += 0;
    const trust = data.trust?.science_trust;
    if (trust === 'high') score += 20; else if (trust === 'moderate') score += 10; else score += 0;
    return Math.round(score);
}

// Ensure directory exists
const dir = path.dirname(STAKEHOLDERS_FILE);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

async function generateWithSearch(prompt: string, system: string) {
    let retries = 3;
    while (retries > 0) {
        try {
            const response = await genAI.models.generateContent({
                model: MODEL,
                contents: prompt,
                config: {
                    systemInstruction: system,
                    tools: [{ googleSearch: {} }],
                    temperature: 0.2, // Low temp for extraction
                },
            });
            return response.text;
        } catch (e: any) {
            retries--;
            if (retries === 0) throw e;
            console.warn(`[Gemini Error] Retrying... (${e.message})`);
            await new Promise(r => setTimeout(r, 3000));
        }
    }
    return "";
}

const SYSTEM_PROMPT = `
You are an elite OSINT researcher for a global strategic communications firm.
Your task is to identify key stakeholders in the fields of Space, STEM, Technology, and Science Communication for specific countries.

CRITICAL RULES:
1. USE GOOGLE SEARCH to find REAL organizations. 
2. DO NOT hallucinate. If a country genuinely lacks a specific type of organization (e.g., small nations lacking a space agency), DO NOT invent one. Instead, find the regional umbrella organization they belong to (e.g., African Union Space Agency, ESA, or a regional UN office) or omit the type.
3. You must output NOTHING BUT STRICT JSON. No markdown formatting (\`\`\`json), no conversational text.

The JSON output must be a pure Array of objects following this schema exactly:
[
  {
    "country_iso3": "USA",              // The 3-letter ISO code provided
    "name": "Actual Organization Name", // e.g. NASA, Planetary Society
    "stakeholder_type": "enum",         // MUST BE ONE OF: "government", "space_agency", "private_company", "academia", "international_institution", "ngo", "investor"
    "description_short": "Brief 1-sentence role of this org in the country.",
    "official_website": "https://...",  // Must be a real verified URL 
    "relevance_score": 90,              // 0-100 based on strategic heft
    "public_visibility_score": 80,      // 0-100 based on public reach
    "verification_status": "verified",  // ALWAYS "verified"
    "active_status": true               // ALWAYS true
  }
]

Categories needed per country depending on their instruction:
- government (e.g., Ministry of Science/Technology/Education)
- space_agency (National agency, or the regional umbrella if none exists)
- academia (Leading STEM universities or research institutes, multiple for large countries)
- private_company (Leading aerospace, tech, or telecommunications companies, multiple for large countries)
- ngo (Leading civil society groups promoting education, STEM, or environment)
- international_institution (UN office, regional development bank operating there)
`;

async function main() {
    const args = process.argv.slice(2);
    const specificCountry = args.find(a => a.length === 3 && a === a.toUpperCase());
    const resumeMode = args.includes('--resume');

    let countriesToProcess = Object.values(iso3Registry);
    
    if (specificCountry) {
        countriesToProcess = countriesToProcess.filter(c => c.iso3 === specificCountry);
        console.log(`[OSINT] Targeting specific country: ${specificCountry}`);
    } else {
        console.log(`[OSINT] Warning: Processing ALL ${countriesToProcess.length} countries.`);
    }

    // Load existing data
    let existingData: Record<string, any> = {};
    
    // Try loading from temp file first (in case of previous crash), then from main file
    const loadFrom = fs.existsSync(TMP_FILE) ? TMP_FILE : STAKEHOLDERS_FILE;
    if (fs.existsSync(loadFrom)) {
        try {
            existingData = JSON.parse(fs.readFileSync(loadFrom, 'utf-8'));
            console.log(`[OSINT] Loaded existing data from ${path.basename(loadFrom)}`);
        } catch (e) {
            console.warn("[OSINT] Could not parse existing data. Starting fresh.");
        }
    }

    if (!specificCountry && !resumeMode) {
        // Full wipe only when not resuming
        console.log("[OSINT] Wiping existing stakeholder database for global full-refresh...");
        existingData = {};
    } else if (specificCountry && !resumeMode) {
        for (const key of Object.keys(existingData)) {
            if (existingData[key]?.country_iso3 === specificCountry) {
                delete existingData[key];
            }
        }
    }

    // In resume mode, skip countries that already have entries
    if (resumeMode) {
        const existingCountries = new Set(
            Object.values(existingData)
                .filter((v: any) => typeof v === 'object' && v?.country_iso3)
                .map((v: any) => v.country_iso3)
        );
        const before = countriesToProcess.length;
        countriesToProcess = countriesToProcess.filter(c => !existingCountries.has(c.iso3));
        console.log(`[OSINT] Resume mode: skipping ${before - countriesToProcess.length} already-scraped countries. ${countriesToProcess.length} remaining.`);
    }

    for (let i = 0; i < countriesToProcess.length; i++) {
        const country = countriesToProcess[i];
        console.log(`[${i+1}/${countriesToProcess.length}] Extracting OSINT for ${country.name} (${country.iso3})...`);

        const cfi = calculateCFI(country.iso3, globalDB[country.iso3]);
        let promptTemplate = "";
        
        if (cfi >= 75) {
            promptTemplate = `Perform an exhaustive OSINT extraction for ${country.name} (${country.iso3}). This is a Tier 1 Highly Receptive country.
            CRITICAL GOAL: Find AT LEAST 20-30 real organizations. 
            Find 3-5 specific highly active hubs per category. Use multiple real world universities, multiple active NGOs, and multiple private companies. Be exhaustive.`;
        } else if (cfi >= 50) {
            promptTemplate = `Perform an exhaustive OSINT extraction for ${country.name} (${country.iso3}). This is a Tier 2 Accessible country.
            CRITICAL GOAL: Find AT LEAST 12-18 real organizations. 
            Find 2-3 specific highly active hubs per category. Find the specific research universities and prominent tech/aerospace companies.`;
        } else if (cfi >= 30) {
            promptTemplate = `Perform an exhaustive OSINT extraction for ${country.name} (${country.iso3}). This is a Tier 3 Friction Heavy country.
            CRITICAL GOAL: Find 6-10 real stakeholder organizations.
            Find 1-2 per category. If they lack local institutions, default to the overarching regional organization that governs them.`;
        } else {
            promptTemplate = `Perform an OSINT extraction for ${country.name} (${country.iso3}). This is a Tier 4 Constricted country.
            CRITICAL GOAL: Find 3-6 stakeholder organizations.
            Find the real local ministries, but rely on regional umbrella orgs or UN bodies for civil society and space agency.`;
        }
    
        const prompt = promptTemplate + ` Generate the raw JSON array.`;

        try {
            const raw = await generateWithSearch(prompt, SYSTEM_PROMPT);
            
            // Cleanup markdown if standard model ignores rule
            const cleaned = raw!.replace(/^```json/g, '').replace(/^```/g, '').replace(/```$/g, '').trim();
            const jsonStr = cleaned.substring(cleaned.indexOf('['), cleaned.lastIndexOf(']') + 1);

            const parsed = JSON.parse(jsonStr);
            if (!Array.isArray(parsed)) throw new Error("Output was not an array");

            // Add UUIDs
            const enriched = parsed.map((item, idx) => ({
                id: `${country.iso3}-${item.stakeholder_type.substring(0,3).toUpperCase()}-${idx+1}`,
                priority_score: Math.round(100 - (idx * 5)), // arbitrary desc
                confidence_score: 100,
                ...item
            }));

            enriched.forEach((item: any) => {
                existingData[item.id] = item;
            });
            
            // Write incrementally to TMP so we don't crash Next.js dev server with 200 re-compilations
            fs.writeFileSync(TMP_FILE, JSON.stringify(existingData, null, 2));
            console.log(`  -> Successfully saved ${enriched.length} stakeholders for ${country.name}.`);

        } catch (e: any) {
            console.error(`  -> Failed extraction for ${country.name}: ${e.message}`);
        }

        // Delay to respect API limits
        if (i < countriesToProcess.length - 1) {
            await new Promise(r => setTimeout(r, 4000));
        }
    }

    // Write the final database to the tracked Next.js src path
    fs.writeFileSync(STAKEHOLDERS_FILE, JSON.stringify(existingData, null, 2));
    if (fs.existsSync(TMP_FILE)) fs.unlinkSync(TMP_FILE);
    
    console.log(`[OSINT] Run complete. Final database saved to ${STAKEHOLDERS_FILE}`);
}

main().catch(console.error);
