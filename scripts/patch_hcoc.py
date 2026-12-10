# -*- coding: utf-8 -*-
"""Phase 2b: ground HCoC (Hague Code of Conduct) subscription for all 208 from the
authoritative subscribing-states list (nonproliferation.eu / Austrian MFA, 143 states)."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUMP = os.path.join(ROOT, 'src', 'lib', 'database', 'audited_dump.json')
FETCH_DATE = '2026-06-01'
dump = json.load(open(DUMP, encoding='utf-8'))
COUNTRIES = [k for k in dump if not k.startswith('_')]

HCOC = set("""AFG ALB AND ATG ARG ARM AUS AUT AZE BLR BEL BEN BIH BGR BFA BDI KHM CMR CAN CPV
CAF TCD CHL COL COM COG COK CRI HRV CYP CZE DNK DMA DOM ECU SLV GNQ ERI EST ETH FJI FIN FRA GAB
GMB GEO DEU GHA GRC GTM GIN GNB GUY HTI VAT HND HUN ISL IND IRQ IRL ITA JPN JOR KAZ KEN KIR LVA
LSO LBR LBY LIE LTU LUX MDG MWI MDV MLI MLT MHL MRT FSM MCO MNG MNE MAR MOZ NLD NZL NIC NER NGA
MKD NOR PLW PAN PNG PRY PER PHL POL PRT KOR MDA ROU RUS RWA KNA VCT WSM SMR SEN SRB SYC SLE SGP
SVK SVN SOM ZAF ESP SDN SUR SWE CHE TJK TLS TGO TON TUN TUR TKM TUV UGA UKR GBR TZA USA URY UZB
VUT VEN ZMB""".split())

SRC = {'title': 'List of HCoC subscribing States', 'publisher': 'Hague Code of Conduct (Austrian Federal Ministry / nonproliferation.eu)',
       'year': 2026, 'url': 'https://www.nonproliferation.eu/hcoc/subscribing-states/',
       'tier': 1, 'quality': 'official_data', 'supports': 'HCoC subscription'}

changed = 0
for c in COUNTRIES:
    d = dump[c]
    lf = d.get('legal_framework')
    if not isinstance(lf, dict):
        lf = {}; d['legal_framework'] = lf
    old = lf.get('hcoc') or {}
    member = c in HCOC
    new = {'member': member}
    if member and old.get('subscribed_date'):
        new['subscribed_date'] = old['subscribed_date']
    if old.get('member') != member:
        changed += 1
    lf['hcoc'] = new
    srcs = lf.get('sources') or []
    if SRC not in srcs:
        srcs.append(SRC); lf['sources'] = srcs
    prov = d.get('data_provenance') or {}
    prov['legal_framework.hcoc'] = {'value': new, 'source': SRC, 'fetched_at': FETCH_DATE, 'method': 'authoritative_list'}
    d['data_provenance'] = prov

json.dump(dump, open(DUMP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('HCoC subscribers set: %d (of %d in list mapped to dossier countries)' % (len(HCOC & set(COUNTRIES)), len(HCOC)))
p('hcoc.member changed: %d' % changed)
p('Sweden member: %s | Mexico member: %s' % ('SWE' in HCOC, 'MEX' in HCOC))
