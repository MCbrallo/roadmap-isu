# -*- coding: utf-8 -*-
"""Precompute a data-quality / coverage summary from the claims table for the
/data-quality page. Writes src/lib/database/data_quality.json (importable)."""
import json, os, sys, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
DB = os.path.join(ROOT, 'src', 'lib', 'database')
claims = json.load(open(os.path.join(DATA, 'claims.json'), encoding='utf-8'))
registry = json.load(open(os.path.join(DATA, 'field_registry.json'), encoding='utf-8'))
dump = json.load(open(os.path.join(DB, 'audited_dump.json'), encoding='utf-8'))
try:
    refresh = json.load(open(os.path.join(ROOT, 'reports', 'refresh_queue.json'), encoding='utf-8'))
except Exception:
    refresh = []
COUNTRIES = [k for k in dump if not k.startswith('_')]
gate_fields = [f for f, m in registry.items() if m.get('gate') is True]

by_status = collections.Counter()
by_method = collections.Counter()
tier = collections.Counter()
pub = collections.Counter()
for c in claims:
    by_status[c['status']] += 1
    by_method[c['method']] += 1
    srcs = c.get('sources') or []
    if srcs and isinstance(srcs[0], dict):
        t = srcs[0].get('tier')
        tier['tier%s' % t if t else 'untiered'] += 1
        p = srcs[0].get('publisher') or srcs[0].get('title') or ''
        if p:
            pub[str(p)[:40]] += 1

# flags from the dump provenance
weak = stale = 0
for c in COUNTRIES:
    for v in (dump[c].get('data_provenance') or {}).values():
        if isinstance(v, dict):
            if v.get('weak_citation'):
                weak += 1
            if v.get('stale_source'):
                stale += 1

# per-country coverage over gate-enforced fields
byiso = collections.defaultdict(dict)
for c in claims:
    byiso[c['country_iso3']][c['field']] = c['status']
per_country = []
for iso in COUNTRIES:
    fs = byiso[iso]
    sourced = sum(1 for f in gate_fields if fs.get(f) in ('sourced', 'verified', 'triangulated'))
    gap = sum(1 for f in gate_fields if fs.get(f) == 'gap')
    tri = sum(1 for f in gate_fields if fs.get(f) == 'triangulated')
    per_country.append({'iso': iso, 'sourced': sourced, 'gap': gap, 'triangulated': tri,
                        'coverage': round(100 * sourced / len(gate_fields)) if gate_fields else 0})
per_country.sort(key=lambda x: (-x['coverage'], x['iso']))

summary = {
    'generated_at': '2026-06-01',
    'countries': len(COUNTRIES),
    'gate_fields': len(gate_fields),
    'totals': {
        'claims': len(claims),
        'by_status': dict(by_status),
        'distinct_sources': len(set((s.get('url') or s.get('title', '')) for c in claims for s in (c.get('sources') or []))),
        'tier': dict(tier),
        'weak_citations': weak,
        'stale_sources': stale,
        'refresh_due': len(refresh),
    },
    'top_sources': pub.most_common(12),
    'methods': by_method.most_common(),
    'per_country': per_country,
}
json.dump(summary, open(os.path.join(DB, 'data_quality.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('wrote src/lib/database/data_quality.json')
p('totals: %s' % summary['totals'])
avg = round(sum(x['coverage'] for x in per_country) / len(per_country))
p('avg per-country gate coverage: %d%% | fully-covered countries: %d' % (avg, sum(1 for x in per_country if x['coverage'] == 100)))
