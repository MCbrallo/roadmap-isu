# -*- coding: utf-8 -*-
"""Boost trust coverage deterministically from OWID grapher CSVs:
- science: Wellcome Global Monitor 2020 (112 countries) -> OVERRIDE the earlier science figures (broader + cleaner).
- institutional: Gallup World Poll 2020 (106) -> FILL gaps only (keep newer figures).
Media untouched. Writes provenance; then rebuild claims -> compile -> gate."""
import json, os, csv, sys, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, 'src', 'lib', 'database')
DUMP = os.path.join(DB, 'audited_dump.json')
RAW = os.path.join(ROOT, 'reports', 'owid_raw')
FETCH = '2026-06-01'
dump = json.load(open(DUMP, encoding='utf-8'))
COUNTRIES = [k for k in dump if not k.startswith('_')]

def load(name):
    best = {}
    for r in csv.DictReader(open(os.path.join(RAW, name + '.csv'), encoding='utf-8-sig')):
        iso = r.get('Code') or ''
        vc = [c for c in r if c not in ('Entity', 'Code', 'Year')][0]
        try:
            v, y = float(r[vc]), int(r['Year'])
        except Exception:
            continue
        if len(iso) == 3 and (iso not in best or y > best[iso][1]):
            best[iso] = (v, y)
    return best
sci = load('science')
gov = load('government')

def sci_level(v): return 'high' if v >= 75 else 'moderate' if v >= 55 else 'low'
def gov_level(v): return 'high' if v >= 60 else 'moderate' if v >= 40 else 'low'

SCI_SRC = {'title': 'Trust in scientists (Wellcome Global Monitor 2020, via Our World in Data)',
           'publisher': 'Wellcome / Gallup via OWID', 'year': 2020,
           'url': 'https://ourworldindata.org/grapher/share-people-trust-science', 'tier': 2,
           'quality': 'survey_evidence', 'supports': 'science trust'}
GOV_SRC = {'title': 'Confidence in national government (Gallup World Poll 2020, via Our World in Data)',
           'publisher': 'Gallup via OWID', 'year': 2020,
           'url': 'https://ourworldindata.org/grapher/share-who-trust-government', 'tier': 2,
           'quality': 'survey_evidence', 'supports': 'institutional trust'}

stat = collections.Counter()
for c in COUNTRIES:
    tr = dump[c].get('trust')
    if not isinstance(tr, dict):
        continue
    prov = dump[c].get('data_provenance') or {}
    # science: override where OWID covers
    if c in sci:
        v = sci[c][0]; lvl = sci_level(v)
        tr['science_trust'] = lvl
        prov['trust.science_trust'] = {'value': lvl, 'source': SCI_SRC, 'fetched_at': FETCH, 'method': 'survey_grounding',
                                       'finding': 'Wellcome 2020: %.1f%% trust science' % v}
        stat['science_set'] += 1
    # institutional: fill gaps only
    if tr.get('institutional_trust') in (None, 'unknown') and c in gov:
        v = gov[c][0]; lvl = gov_level(v)
        tr['institutional_trust'] = lvl
        prov['trust.institutional_trust'] = {'value': lvl, 'source': GOV_SRC, 'fetched_at': FETCH, 'method': 'survey_grounding',
                                             'finding': 'Gallup 2020: %.1f%% confidence in national government' % v}
        stat['institutional_filled'] += 1
    dump[c]['data_provenance'] = prov

json.dump(dump, open(DUMP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('science set from OWID/Wellcome: %d' % stat['science_set'])
p('institutional gaps filled from OWID/Gallup: %d' % stat['institutional_filled'])
# coverage after
def cov(f): return sum(1 for c in COUNTRIES if isinstance(dump[c].get('trust'), dict) and dump[c]['trust'].get(f) not in (None, 'unknown'))
p('trust coverage now: institutional=%d science=%d media=%d (of 208)' % (cov('institutional_trust'), cov('science_trust'), cov('media_trust')))
