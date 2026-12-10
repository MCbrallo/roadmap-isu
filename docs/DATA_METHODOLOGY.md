# Data methodology

How every country value in this tool is sourced, classified, verified, and refreshed.
Scope: the 208-entity dataset in `src/lib/database/audited_dump.json`.

## Core principle
An honest gap beats a fabricated value. A cell is filled only when a primary, localizable
source supports that specific value for that specific entity. Otherwise it stays an explicit
gap and renders as "no reliable data" - never an estimate dressed up as data.

## Data model and pipeline
The dump is a **compiled output**, not the source of truth. The source of truth is the
claim+source table.

- `data/claims.json` - one row per (country, field) value, joined to its source(s), with a
  `status` (sourced / verified / triangulated / gap) and `stakes` (low / med / high).
- `data/field_registry.json` - the 15 gate-enforced fields, each with source_type, cadence,
  stakes, and `gate: true`.
- Each country in the dump carries a `data_provenance` ledger: `field -> {value, year, source
  {title, publisher, url, year, tier, quality}, method, fetched_at, ...flags}`.

Pipeline (`npm run data:compile`):
`build_claims_table.py` (dump+provenance -> claims) -> `compile_snapshot.py` (claims -> dump,
round-trip must be identical) -> `gate_claims.py` (registry gate) -> `build_data_quality.py`.
Integrity (`npm run verify`): claims gate (0 violations) + provenance gate (every present value
has a source) + staleness queue. Run in CI (`.github/workflows/verify.yml`).

## The CFI and missing inputs
The Communication Feasibility Index (0-100) combines internet reach (weight 30), youth share
(20), press freedom (30) and science trust (20). Weights and bands are published and frozen.

Tier bands are defined semantically, as fractions of reachable feasibility - not calibrated
to the score distribution:
- **T1 Highly Receptive (>= 75)**: three quarters or more of reachable feasibility. A score of
  exactly 75 is T1.
- **T2 Accessible / Nuanced (50-74)**: more than half.
- **T3 Friction Heavy (30-49)**: under half but above roughly a third.
- **T4 Severely Constricted (< 30)**: below that.
Because the anchors are fractions of the scale, the bands are NOT recalibrated when the
distribution moves (e.g. after the 2026-07 missing-input revision most countries sit in T2;
that is a finding about the world under this definition, not a banding artifact).

Missing-input policy (2026-07, `src/lib/cfiCalculator.ts`):
- An input absent from the source data is an honest gap: it is **excluded** from the score and
  the remaining components are rescaled to 0-100 ("renormalised"). It is never counted as the
  worst band. This covers the 30 states not ranked by the press freedom source index (mostly
  Caribbean and Pacific small island states) and the 88 entities with science trust "unknown"
  (no survey coverage). Renormalised scores are marked "partial inputs" in the UI.
- If less than 50 of the 100 index weight is observable, no score is produced: the entity
  shows "no reliable data" and carries no tier (currently Somaliland; Antarctica is
  "not applicable" - no permanent civilian population).
- Revision history: until 2026-07-17 a missing press band and trust "unknown" both scored 0
  (the worst band). The April 2026 report's aggregate figures predate this revision; the live
  tool is the corrected record.
- An input that is present but unparseable is a data defect, not a gap: scoring logs a loud
  error and `npm run verify` fails on it.

## Country set
The dataset indexes **208 entities = 193 UN member states + 15 non-sovereign entities**
(Taiwan, Hong Kong, Macao, Kosovo, Palestine, Holy See, Western Sahara, Somaliland,
Antarctica, Puerto Rico, Gibraltar, New Caledonia, French Polynesia, French Guiana,
Greenland). The definition lives in `src/lib/countrySet.ts` and is test-enforced
(`tests/test_country_set.ts`); every count in the UI derives from it. **The canonical
sovereign scope is the 193 UN member states** - /analytics can filter to it. Antarctica is
"not applicable" for scoring (no permanent civilian population). The April 2026 report's
"194 countries" does not decompose from this data under any definition and is treated as an
erratum of the report, not of the tool.

## Source hierarchy by indicator
- **Population / urbanization / internet / GDP**: World Bank Open Data (WDI). Non-WB entities
  (Taiwan, French Guiana, Gibraltar, Vatican) from the national statistics office; IMF is a
  blocked source and is never cited.
- **Literacy**: UNESCO UIS > World Bank > CIA World Factbook (via IndexMundi, with the CIA
  estimate year). High-income entities are mostly old CIA estimates, flagged stale.
- **Press freedom**: RSF World Press Freedom Index (score + tier + rank). Small states RSF does
  not rank carry a labelled Freedom House proxy (see below); the RSF value stays a gap.
- **Institutional / science / media trust**: a direct national or regional survey -
  Afro / Latino / Arab / Asian Barometer, LAPOP, Eurobarometer, Edelman, Wellcome Global
  Monitor, Gallup World Poll, World Values Survey, Reuters Digital News Report, OECD.
- **Legal framework** (Artemis / MTCR / HCoC / Moon Treaty): the primary membership lists
  (NASA, mtcr.info, HCoC, UNOOSA). Never inferred.

## Trust: percentage to level
A survey headline percentage maps to a categorical level by fixed thresholds:

| Dimension | Headline measured | high | moderate | low |
|---|---|---|---|---|
| institutional | % trust / confidence in national government | >= 60 | 40-59 | < 40 |
| science | % who trust scientists / science | >= 75 | 55-74 | < 55 |
| media | % who trust the news media | >= 50 | 35-49 | < 35 |

Accepted construct: a direct "% of people who trust [the dimension]" for that country.
Rejected (kept as gaps): single-outlet figures (one TV channel, one state broadcaster),
single-medium figures used as "media overall" (e.g. Latinobarometro "trust in television"),
0-100 rescaled index means, and regional averages applied to an uncovered country.

## Evidence tiers and dossier badges
Source tier: 1 Official/Multilateral, 2 Survey/Research, 3 Research Summary, 4 Curated Note.
Dossier badges collapse this into three user-facing buckets:
- **Direct evidence (blue, filled dot)** - tier 1-2 source measuring the value directly.
- **Proxy / inference / disputed (amber, half dot)** - tier 3, or a value flagged
  `weak_citation` / `inference_note` (regional inference) / `conflict` (a newer source contests
  it; value kept pending review).
- **Honest gap / curated note (purple/hollow dot)** - no authoritative source (`method:
  honest_gap`) or tier 4.

Provenance flags carried per value: `weak_citation` (cited page too generic), `inference_note`
(regional/neighbour basis), `conflict` (`{suggested_value, source}`), `stale_source` (older than
its cadence). All are surfaced in the dossier badge popover.

## Freedom House press proxy
For the ~20 small states RSF does not rank, `communication_environment.press_freedom_proxy`
holds the Freedom House "Freedom of Expression and Belief" category D (0-16) + FIW status +
edition. It is shown as a separate, clearly labelled row and is **not comparable to the RSF
0-100 scale**. It never closes the RSF press-freedom gate gap.

## Stakeholder directory
The directory of organisations per country (`src/lib/database/stakeholders.json`, 1,787
records) is built differently from the country indicators. Candidate organisations were
proposed by a language model (Gemini 2.5 Pro with Google Search grounding) in
`scripts/ingest_stakeholders.ts` and `scripts/enrich_stakeholders.ts`, then compiled with
`scripts/compile_stakeholders.ts`.

The `verification_status` field was set during generation and is not a human review. What was
checked independently is the official website: `scripts/check_stakeholder_urls.py` and
`scripts/recheck_stakeholder_urls.py` request every URL and store the result in `url_check`
(1,209 live, 251 unreachable, 207 blocking automated requests, 117 dead, 3 without a URL at the
last check). The interface only marks an organisation as checked when its site answered, and
the strategy builder treats every other record as unverified.

## Refresh cadence
`data/source_calendar.json` records each source's release schedule, the fields it feeds, and the
command to re-pull it. `npm run refresh:plan` reads the staleness queue and prints what is
actionable now versus upcoming. Release calendar: RSF ~May, Reuters DNR ~June, Edelman ~January,
Freedom House ~Feb/Mar, World Bank ~September; Wellcome/Gallup and the regional barometers are
rolling/irregular. After a refresh, bump `last_wave` in the calendar.

## Verification discipline
Automated searches find and fetch sources; they never assert facts. Every value they return passes
a deterministic guard before it is written: the source URL must re-probe live, and the reported
figure must appear in a verbatim quote from that source. High-stakes survey fills additionally pass
an **independent second check** that re-opens the source to confirm or refute the figure and
construct; refuted values revert to honest gaps. In the 2026 trust campaign this rejected roughly
a third of the figures found, on construct mismatch or unverifiable sources, which is the
intended outcome.
