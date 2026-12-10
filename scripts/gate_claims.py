# -*- coding: utf-8 -*-
"""Registry-driven gate over the canonical claims table.
For every GATE-enforced field (field_registry gate==True) and every country, there
must be a claim that is either status=gap or has >=1 source. Fails (exit 1) otherwise.
Also reports coverage for PLANNED fields (not yet enforced) so the roadmap is visible."""
import json, os, sys, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
DB = os.path.join(ROOT, 'src', 'lib', 'database')
claims = json.load(open(os.path.join(DATA, 'claims.json'), encoding='utf-8'))
registry = json.load(open(os.path.join(DATA, 'field_registry.json'), encoding='utf-8'))
dump = json.load(open(os.path.join(DB, 'audited_dump.json'), encoding='utf-8'))
COUNTRIES = [k for k in dump if not k.startswith('_')]

by = collections.defaultdict(dict)  # (iso) -> field -> claim
for c in claims:
    by[c['country_iso3']][c['field']] = c

gate_fields = [f for f, m in registry.items() if m.get('gate') is True]
planned = [f for f, m in registry.items() if m.get('gate') == 'planned']

violations = []
ok = 0
for iso in COUNTRIES:
    for f in gate_fields:
        c = by[iso].get(f)
        if c is None:
            violations.append((iso, f, 'no_claim')); continue
        if c['status'] == 'gap' or c['sources']:
            ok += 1
        else:
            violations.append((iso, f, 'value_without_source'))

def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('==== CLAIMS GATE ====')
p('gate-enforced fields: %d | countries: %d | checks ok: %d' % (len(gate_fields), len(COUNTRIES), ok))
p('violations: %d' % len(violations))
if violations:
    p('  by reason: %s' % dict(collections.Counter(v[2] for v in violations)))
    p('  examples: %s' % violations[:15])
p('')
p('PLANNED fields (registered, enforcement pending - Milestone 2):')
for f in planned:
    have = sum(1 for iso in COUNTRIES if by[iso].get(f) and by[iso][f]['status'] != 'gap' and by[iso][f]['sources'])
    p('  %-42s sourced for %d/%d countries' % (f, have, len(COUNTRIES)))
sys.exit(1 if violations else 0)
