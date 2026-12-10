# -*- coding: utf-8 -*-
"""Step 5: provenance-completeness gate. Fails (non-zero) if any country presents a
KEY quantitative/factual field without a data_provenance source. Honest gaps
(field is null/absent) are allowed; what is forbidden is a *value with no source*."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUMP = os.path.join(ROOT, 'src', 'lib', 'database', 'audited_dump.json')
dump = json.load(open(DUMP, encoding='utf-8'))
COUNTRIES = [k for k in dump if not k.startswith('_')]

# key field -> (accessor returning value-or-None, provenance key(s) that satisfy it)
def g(d, *path):
    for p in path:
        d = d.get(p) if isinstance(d, dict) else None
    return d

KEYS = [
    ('population.total', lambda d: g(d, 'population', 'total'), ['population.total']),
    ('population.urbanization_pct', lambda d: g(d, 'population', 'urbanization_pct'), ['population.urbanization_pct']),
    ('internet.users_pct', lambda d: g(d, 'internet', 'users_pct'), ['internet.users_pct']),
    ('gdp_per_capita', lambda d: d.get('gdp_per_capita'), ['gdp_per_capita']),
    ('press_freedom', lambda d: g(d, 'communication_environment', 'press_freedom_score'),
     ['communication_environment.press_freedom']),
    ('artemis', lambda d: g(d, 'legal_framework', 'artemis_accords'), ['legal_framework.artemis_accords']),
    ('mtcr', lambda d: g(d, 'legal_framework', 'mtcr'), ['legal_framework.mtcr']),
    ('hcoc', lambda d: g(d, 'legal_framework', 'hcoc'), ['legal_framework.hcoc']),
    ('moon_treaty', lambda d: g(d, 'legal_framework', 'un_treaties', 'moon_1979'), ['legal_framework.un_treaties.moon_1979']),
]

violations = []
covered = 0
total_checked = 0
for c in COUNTRIES:
    d = dump[c]
    prov = d.get('data_provenance') or {}
    for name, get, pkeys in KEYS:
        val = get(d)
        if val is None or val == {} or val == []:
            continue  # honest gap, allowed
        total_checked += 1
        if any(k in prov for k in pkeys):
            covered += 1
        else:
            violations.append((c, name))

def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('==== PROVENANCE GATE ====')
p('key values present: %d | with a source: %d (%.1f%%)' % (total_checked, covered, 100.0 * covered / max(1, total_checked)))
p('violations (value present, no source): %d' % len(violations))
import collections
if violations:
    byf = collections.Counter(v[1] for v in violations)
    p('  by field: %s' % dict(byf))
    p('  examples: %s' % violations[:20])
sys.exit(1 if violations else 0)
