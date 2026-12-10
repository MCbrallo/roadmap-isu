# -*- coding: utf-8 -*-
"""Regenerate src/lib/database/map_index.json FROM audited_dump.json.

map_index is the compact per-country record the 2D/3D map colors read
(p=press tier, n=internet pct, c=space capability tier, t=science trust,
plus median_age / under_25_pct / literacy_pct / tier_numeric for the sieve
and tooltips). It had drifted badly from the dossier (2026-07 audit: press
divergent on 94 entities, trust on 142, internet on 28) because it was a
one-off OSINT snapshot. It is now a build output of the dump, like the dump
is of the claims table. Runs as part of `npm run data:compile`.
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, 'src', 'lib', 'database')

dump = json.load(open(os.path.join(DB, 'audited_dump.json'), encoding='utf-8'))

TIER_NUM = {
    'tier1_leading': 1, 'tier2_advanced': 2, 'tier3_emerging': 3,
    'tier4_user': 4, 'tier4_nascent': 4, 'tier5_no_agency': 5, 'tier5_minimal': 5,
}

out = {}
for iso, d in dump.items():
    if not isinstance(d, dict) or iso.startswith('_'):
        continue
    net = (d.get('internet') or {}).get('users_pct')
    if not isinstance(net, (int, float)):
        net = None
    pop = d.get('population')
    pop = pop if isinstance(pop, dict) else {}
    demo = d.get('demographics') or {}
    cap = (d.get('space_capability') or {}).get('capability_tier')
    rec = {
        'p': (d.get('communication_environment') or {}).get('press_freedom_tier'),
        'n': net,
        'c': cap,
        't': (d.get('trust') or {}).get('science_trust'),
        'median_age': pop.get('median_age'),
        'under_25_pct': pop.get('youth_share_pct'),
        'literacy_pct': demo.get('literacy_pct'),
        'tier_numeric': TIER_NUM.get(cap),
    }
    out[iso] = rec

path = os.path.join(DB, 'map_index.json')
json.dump(out, open(path, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(f'wrote {path}: {len(out)} entities (compiled from audited_dump.json)')
