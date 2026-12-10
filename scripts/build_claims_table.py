# -*- coding: utf-8 -*-
"""Build the canonical claim+source table (flat, in-repo MVP) from the current
audited_dump.json + its data_provenance ledger. One row per (country, field) sourced
value, joined to its source(s). Also writes the field registry (A1)."""
import json, os, re, sys, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, 'src', 'lib', 'database')
DATA = os.path.join(ROOT, 'data')
os.makedirs(DATA, exist_ok=True)
dump = json.load(open(os.path.join(DB, 'audited_dump.json'), encoding='utf-8'))
COUNTRIES = [k for k in dump if not k.startswith('_')]

# ---- Field Registry (A1): scope, stakes, cadence, enforcement ----
REGISTRY = {
 # gate-enforced today (already grounded)
 'population.total':                 {'source_type':'World Bank','cadence':'annual','stakes':'med','gate':True},
 'population.urbanization_pct':      {'source_type':'World Bank','cadence':'annual','stakes':'med','gate':True},
 'internet.users_pct':              {'source_type':'World Bank/ITU','cadence':'annual','stakes':'high','gate':True},
 'gdp_per_capita':                  {'source_type':'World Bank/IMF','cadence':'annual','stakes':'med','gate':True},
 'communication_environment.press_freedom':{'source_type':'RSF','cadence':'annual','stakes':'high','gate':True},
 'legal_framework.artemis_accords': {'source_type':'NASA','cadence':'quarterly','stakes':'low','gate':True},
 'legal_framework.mtcr':            {'source_type':'MTCR','cadence':'quarterly','stakes':'low','gate':True},
 'legal_framework.hcoc':            {'source_type':'HCoC','cadence':'quarterly','stakes':'low','gate':True},
 'legal_framework.un_treaties.moon_1979':{'source_type':'UNOOSA','cadence':'quarterly','stakes':'low','gate':True},
 'demographics.literacy_pct':       {'source_type':'World Bank/UNESCO','cadence':'annual','stakes':'low','gate':True},
 'communities':                     {'source_type':'national census / MRG','cadence':'5y','stakes':'low','gate':True},
 'space_support.support_level_estimate':{'source_type':'national/regional surveys','cadence':'4y','stakes':'med','gate':True},
 # trust: grounded from surveys (Gallup/Wellcome/Reuters DNR/OWID), now ENFORCED
 'trust.institutional_trust':       {'source_type':'Gallup/WVS/barometers','cadence':'4y','stakes':'high','gate':True},
 'trust.science_trust':             {'source_type':'Wellcome/OWID','cadence':'4y','stakes':'high','gate':True},
 'trust.media_trust':               {'source_type':'Reuters DNR/Edelman','cadence':'4y','stakes':'high','gate':True},
}
json.dump(REGISTRY, open(os.path.join(DATA, 'field_registry.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

SEG = re.compile(r'([^.\[]+)(?:\[(\d+)\])?')
def resolve(d, path):
    cur = d
    for part in path.split('.'):
        m = SEG.fullmatch(part)
        if not m or not isinstance(cur, (dict, list)):
            return None, False
        key, idx = m.group(1), m.group(2)
        cur = cur.get(key) if isinstance(cur, dict) else None
        if idx is not None:
            if not isinstance(cur, list) or int(idx) >= len(cur):
                return None, False
            cur = cur[int(idx)]
    return cur, True

COMPOSITE = {
 'communication_environment.press_freedom': lambda ce: {f: ce.get(f) for f in
    ('press_freedom_score','press_freedom_tier','press_freedom_rank','press_freedom_year')} if isinstance(ce, dict) else None,
}
def composite(iso, field):
    base = field.rsplit('.', 1)[0]
    node = dump[iso].get(base.split('.')[0]) if '.' in field else None
    fn = COMPOSITE.get(field)
    if fn:
        return fn(dump[iso].get(field.split('.')[0]))
    return None

def status_for(method, value):
    if method == 'honest_gap' or value in (None, '', [], {}):
        return 'gap'
    if str(method).startswith(('narrative', 'web_verify', 'web_remove', 'removed_fabrication', 'web_backfill', 'reuters_dnr_market')):
        return 'verified'
    return 'sourced'

def conf_for(src):
    t = (src or {}).get('tier')
    return {1: 'high', 2: 'moderate', 3: 'limited', 4: 'exploratory'}.get(t, 'moderate')

claims, events = [], []
for iso in COUNTRIES:
    d = dump[iso]
    prov = d.get('data_provenance') or {}
    for field, entry in prov.items():
        if not isinstance(entry, dict):
            continue
        src = entry.get('source') or {}
        method = entry.get('method', '?')
        as_of = (src.get('year') if isinstance(src, dict) else None) or entry.get('fetched_at')
        if '(' in field:  # operation log -> event, not a value claim
            events.append({'country_iso3': iso, 'field': field, 'method': method, 'source_url': src.get('url',''), 'as_of': as_of})
            continue
        if field in COMPOSITE:
            value, ok = composite(iso, field), True
            if isinstance(value, dict) and all(v is None for v in value.values()):
                value = None  # composite of all-None is a gap, not a value
        else:
            value, ok = resolve(d, field)
        st = status_for(method, value)
        stakes = REGISTRY.get(field, {}).get('stakes', 'low')
        srcs = [src] if src else []
        tri = entry.get('triangulation')
        if isinstance(tri, dict) and tri.get('agrees') and isinstance(tri.get('source'), dict):
            if st in ('sourced', 'verified'):
                st = 'triangulated'
            srcs.append(tri['source'])
        claims.append({
            'id': '%s:%s' % (iso, field),
            'country_iso3': iso, 'field': field,
            'value': value, 'confidence': d.get(field.split('.')[0], {}).get('confidence') if isinstance(d.get(field.split('.')[0]), dict) else conf_for(src),
            'method': method, 'as_of': as_of, 'status': st, 'stakes': stakes,
            'sources': srcs,
        })

# Ensure every GATE-enforced field has an explicit claim (sourced or documented gap) per country.
existing = set((c['country_iso3'], c['field']) for c in claims)
GAP_SRC = {'title': 'No authoritative source available for this field/country', 'tier': 4,
           'quality': 'rule_based', 'url': '', 'supports': 'honest gap (no value, no source)'}
for iso in COUNTRIES:
    for f, m in REGISTRY.items():
        if m.get('gate') is True and (iso, f) not in existing:
            claims.append({'id': '%s:%s' % (iso, f), 'country_iso3': iso, 'field': f, 'value': None,
                           'confidence': 'exploratory', 'method': 'honest_gap', 'as_of': None,
                           'status': 'gap', 'stakes': m.get('stakes', 'low'), 'sources': [GAP_SRC]})

json.dump(claims, open(os.path.join(DATA, 'claims.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(events, open(os.path.join(DATA, 'claim_events.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('==== CLAIMS TABLE BUILT ====')
p('value claims: %d  | operation events: %d' % (len(claims), len(events)))
p('by status: %s' % dict(collections.Counter(c['status'] for c in claims)))
p('by stakes: %s' % dict(collections.Counter(c['stakes'] for c in claims)))
p('with >=1 source: %d / %d' % (sum(1 for c in claims if c['sources']), len(claims)))
p('distinct sources: %d' % len(set((s.get('url') or s.get('title','')) for c in claims for s in c['sources'])))
p('wrote data/claims.json, data/claim_events.json, data/field_registry.json')
