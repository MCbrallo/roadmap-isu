# Source Registry & Field Extraction Rules

This document outlines the strict guidelines for sourcing, validating, and extracting stakeholder intelligence data to prevent hallucinations and maintain high-confidence records.

## 1. Source Family Priority

All data extraction must follow this strict priority order. If a lower-tier source contradicts a higher-tier source, the higher-tier source prevails.

### TIER A — Official / Authoritative (Priority)
- Official government portals (e.g., `*.gov`, `*.gov.uk`, `*.gouv.fr`)
- Official space agencies (e.g., `nasa.gov`, `cnes.fr`)
- Official regulators (e.g., FAA, ITU national delegations)
- UNOOSA and UN source registries
- Official university domains (e.g., `*.edu`, `*.ac.uk`)
- Official company and investor domains
- Official NGO domains

### TIER B — Structured Trusted Registries (Secondary)
- **ROR (Research Organization Registry)**: For academia and research institutes
- **OpenAlex**: For academic publication volume proxy
- **GLEIF**: For checking corporate legal entities
- **UNESCO UIS**: For demographic/statistical truth
- **ITU DataHub**: For telecoms structural truth
- **RSF**: For press freedom confidence limits

### TIER C — Supporting / Discovery Only (Never Sole Verification)
- Wikipedia and similar crowdsourced directories (use ONLY to find candidate names, never to verify facts)
- Commercial business directories (e.g., ZoomInfo, Crunchbase) — use ONLY for discovering investors/companies, verify via Tier A domains.

## 2. Forbidden Practices
- **NO INFERRING EMAILS**: Do not guess `info@agency.gov` if it is not explicitly published.
- **NO HALLUCINATING STAKEHOLDERS**: Do not invent a "Space Policy Office" for a country unless evidence proves it exists.
- **NO SCRAPING BEHIND LOGINS**: Data must be publicly verifiable without authentication.
- **NO CAPTCHA BYPASSING**: If a site blocks automated access, log it as `blocked_by_site` and send to manual review.

## 3. Stakeholder Extraction Rules

### A. Government
* **Preferred Source:** Official ministerial websites, UNOOSA member lists.
* **Extraction:** Find the exact ministry responsible for science, technology, telecom, or defense (if space is militarized). Example: "Ministry of Science and ICT (MSIT)".

### B. Agencies
* **Preferred Source:** UNOOSA list, agency official website.
* **Extraction:** Exact agency name, establishment year (for baseline), primary URL.

### C. Private Companies
* **Preferred Source:** Corporate websites.
* **Extraction:** Only extract deep-tech, remote sensing, EO, launch, or upstream/midstream suppliers. Ignore generic IT contractors unless explicit space relevance is proven. Sort by sub-type (upstream, midstream, downstream).

### D. Academia
* **Preferred Source:** University domains, ROR.
* **Extraction:** Look for explicit Space Systems, Aerospace Engineering, Astronomy, or Earth Observation departments.

### E. Investors
* **Preferred Source:** Fund website portfolios.
* **Extraction:** Sovereign wealth funds, space-focused VCs, development banks. The strategic value is capital leverage.

### F. NGOs / Civil Society
* **Preferred Source:** Official NGO sites.
* **Extraction:** Planetary protection, STEM outreach, space policy think-tanks.

## 4. Field Confidence & Verification Mapping

| Field | Requirement | Fallback value |
|-------|-------------|----------------|
| `description_short` | Must reflect explicit mandate or published achievements | Blank |
| `official_website` | Must resolve to a valid HTTP 200 response | Blank |
| `contacts` | Must be explicitly published for public inbound | None |
| `verification_status` | `verified` only if backed by Tier A source | `pending_review` or `unverified` |
| `confidence_score`| 90+ for Tier A; 70-89 for Tier B; <70 for Tier C or structural inference | 50 (Baseline Seed) |

## 5. Handling Missing Data
If data is searched for and confirms as absent, DO NOT invent it. The system depends on honest missingness:
- Use `null`, empty string, or explicit status flags.
- This feeds the `readiness_report` accurately so human analysts know where to deploy manual curation effort.
