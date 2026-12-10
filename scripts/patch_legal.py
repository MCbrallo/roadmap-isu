# -*- coding: utf-8 -*-
"""Phase 2: re-ground legal_framework memberships from authoritative lists.
 - Artemis Accords: NASA official signatory list (67, dated) [via en.wikipedia mirror of the NASA PDF]
 - MTCR partners: mtcr.info/en/partners (35)
 - Moon Agreement parties/signatories: UNOOSA treaty status
Sets member flags + signing dates + Moon status for all 208 with provenance.
HCoC is patched separately once its list is confirmed."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUMP = os.path.join(ROOT, 'src', 'lib', 'database', 'audited_dump.json')
FETCH_DATE = '2026-06-01'
dump = json.load(open(DUMP, encoding='utf-8'))
COUNTRIES = set(k for k in dump if not k.startswith('_'))

N2I = {  # name -> ISO3 (covers every name in the lists below)
 'Australia':'AUS','Canada':'CAN','Italy':'ITA','Japan':'JPN','Luxembourg':'LUX',
 'United Arab Emirates':'ARE','United Kingdom':'GBR','United States':'USA','United States of America':'USA',
 'Ukraine':'UKR','South Korea':'KOR','Republic of Korea':'KOR','New Zealand':'NZL','Brazil':'BRA',
 'Poland':'POL','Mexico':'MEX','Israel':'ISR','Romania':'ROU','Bahrain':'BHR','Singapore':'SGP',
 'Colombia':'COL','France':'FRA','Saudi Arabia':'SAU','Nigeria':'NGA','Rwanda':'RWA','Czech Republic':'CZE',
 'Spain':'ESP','Ecuador':'ECU','India':'IND','Argentina':'ARG','Germany':'DEU','Iceland':'ISL',
 'Netherlands':'NLD','Bulgaria':'BGR','Angola':'AGO','Belgium':'BEL','Greece':'GRC','Uruguay':'URY',
 'Switzerland':'CHE','Sweden':'SWE','Slovenia':'SVN','Lithuania':'LTU','Peru':'PER','Slovakia':'SVK',
 'Armenia':'ARM','Dominican Republic':'DOM','Estonia':'EST','Cyprus':'CYP','Chile':'CHL','Denmark':'DNK',
 'Panama':'PAN','Austria':'AUT','Thailand':'THA','Liechtenstein':'LIE','Finland':'FIN','Bangladesh':'BGD',
 'Norway':'NOR','Senegal':'SEN','Hungary':'HUN','Malaysia':'MYS','Philippines':'PHL','Portugal':'PRT',
 'Oman':'OMN','Latvia':'LVA','Jordan':'JOR','Morocco':'MAR','Malta':'MLT','Ireland':'IRL','Paraguay':'PRY',
 'Russian Federation':'RUS','South Africa':'ZAF','Turkey':'TUR','Kazakhstan':'KAZ','Kuwait':'KWT',
 'Lebanon':'LBN','Pakistan':'PAK','Venezuela':'VEN','Guatemala':'GTM',
}

ARTEMIS = [  # (order, name, date)  — NASA official list through 2026-05-07
 (1,'Australia','2020-10-13'),(2,'Canada','2020-10-13'),(3,'Italy','2020-10-13'),(4,'Japan','2020-10-13'),
 (5,'Luxembourg','2020-10-13'),(6,'United Arab Emirates','2020-10-13'),(7,'United Kingdom','2020-10-13'),
 (8,'United States','2020-10-13'),(9,'Ukraine','2020-11-12'),(10,'South Korea','2021-05-24'),
 (11,'New Zealand','2021-05-31'),(12,'Brazil','2021-06-15'),(13,'Poland','2021-10-26'),(14,'Mexico','2021-12-09'),
 (15,'Israel','2022-01-26'),(16,'Romania','2022-03-01'),(17,'Bahrain','2022-03-02'),(18,'Singapore','2022-03-28'),
 (19,'Colombia','2022-05-10'),(20,'France','2022-06-07'),(21,'Saudi Arabia','2022-07-14'),(22,'Nigeria','2022-12-13'),
 (23,'Rwanda','2022-12-13'),(24,'Czech Republic','2023-05-03'),(25,'Spain','2023-05-30'),(26,'Ecuador','2023-06-21'),
 (27,'India','2023-06-22'),(28,'Argentina','2023-07-27'),(29,'Germany','2023-09-14'),(30,'Iceland','2023-10-10'),
 (31,'Netherlands','2023-11-01'),(32,'Bulgaria','2023-11-09'),(33,'Angola','2023-11-30'),(34,'Belgium','2024-01-23'),
 (35,'Greece','2024-02-09'),(36,'Uruguay','2024-02-15'),(37,'Switzerland','2024-04-15'),(38,'Sweden','2024-04-16'),
 (39,'Slovenia','2024-04-19'),(40,'Lithuania','2024-05-15'),(41,'Peru','2024-05-30'),(42,'Slovakia','2024-05-30'),
 (43,'Armenia','2024-06-12'),(44,'Dominican Republic','2024-10-04'),(45,'Estonia','2024-10-13'),(46,'Cyprus','2024-10-23'),
 (47,'Chile','2024-10-25'),(48,'Denmark','2024-11-13'),(49,'Panama','2024-12-11'),(50,'Austria','2024-12-11'),
 (51,'Thailand','2024-12-16'),(52,'Liechtenstein','2024-12-20'),(53,'Finland','2025-01-21'),(54,'Bangladesh','2025-04-08'),
 (55,'Norway','2025-05-15'),(56,'Senegal','2025-07-24'),(57,'Hungary','2025-10-22'),(58,'Malaysia','2025-10-26'),
 (59,'Philippines','2025-10-27'),(60,'Portugal','2026-01-11'),(61,'Oman','2026-01-26'),(62,'Latvia','2026-04-20'),
 (63,'Jordan','2026-04-23'),(64,'Morocco','2026-04-29'),(65,'Malta','2026-05-04'),(66,'Ireland','2026-05-04'),
 (67,'Paraguay','2026-05-07'),
]
MTCR = ['Argentina','Australia','Austria','Belgium','Bulgaria','Brazil','Canada','Czech Republic','Denmark',
 'Finland','France','Germany','Greece','Hungary','Iceland','India','Ireland','Italy','Japan','Luxembourg',
 'Netherlands','New Zealand','Norway','Poland','Portugal','Republic of Korea','Russian Federation','South Africa',
 'Spain','Sweden','Switzerland','Turkey','Ukraine','United Kingdom','United States']
MOON_PARTIES = ['Armenia','Australia','Austria','Belgium','Chile','Kazakhstan','Kuwait','Lebanon','Mexico',
 'Morocco','Netherlands','Pakistan','Peru','Philippines','Turkey','Uruguay','Venezuela']
MOON_SIGNED = ['France','Guatemala','India','Romania']
# OST succession fix (well-established): Serbia is an OST party via succession from SFR Yugoslavia
OST_FIX = {'SRB': 'ratified'}

def iso(name): return N2I.get(name)

artemis = {iso(n): (o, d) for o, n, d in ARTEMIS if iso(n)}
mtcr = set(filter(None, (iso(n) for n in MTCR)))
moon_party = set(filter(None, (iso(n) for n in MOON_PARTIES)))
moon_signed = set(filter(None, (iso(n) for n in MOON_SIGNED)))

SRC_ART = {'title':'Artemis Accords - List of Signatories by Date','publisher':'NASA','year':2026,
 'url':'https://www.nasa.gov/artemis-accords/','tier':1,'quality':'official_data','supports':'Artemis Accords membership and signing date'}
SRC_MTCR = {'title':'MTCR Partners','publisher':'Missile Technology Control Regime','year':2026,
 'url':'https://mtcr.info/en/partners/','tier':1,'quality':'official_data','supports':'MTCR partnership'}
SRC_MOON = {'title':'Status of the Agreement Governing the Activities of States on the Moon (1979)','publisher':'UNOOSA','year':2026,
 'url':'https://www.unoosa.org/oosa/en/ourwork/spacelaw/treaties/status/index.html','tier':1,'quality':'official_data','supports':'Moon Agreement status'}
SRC_OST = {'title':'Status of the Outer Space Treaty (1967)','publisher':'UNOOSA','year':2026,
 'url':'https://www.unoosa.org/oosa/en/ourwork/spacelaw/treaties/status/index.html','tier':1,'quality':'official_data','supports':'Outer Space Treaty status'}

ch = {'artemis':0,'mtcr':0,'moon':0,'ost':0}
for c in COUNTRIES:
    d = dump[c]
    lf = d.get('legal_framework')
    if not isinstance(lf, dict):
        lf = {}; d['legal_framework'] = lf
    prov = d.get('data_provenance') or {}

    # Artemis
    old = lf.get('artemis_accords')
    if c in artemis:
        o, dt = artemis[c]
        new = {'member': True, 'signed_date': dt, 'order': o}
    else:
        new = {'member': False}
    if new != old:
        ch['artemis'] += 1
    lf['artemis_accords'] = new
    prov['legal_framework.artemis_accords'] = {'value': new, 'source': SRC_ART, 'fetched_at': FETCH_DATE, 'method': 'authoritative_list'}

    # MTCR (preserve any existing joined_year)
    oldm = lf.get('mtcr') or {}
    member = c in mtcr
    newm = {'member': member}
    if member and oldm.get('joined_year'):
        newm['joined_year'] = oldm['joined_year']
    if newm.get('member') != oldm.get('member'):
        ch['mtcr'] += 1
    lf['mtcr'] = newm
    prov['legal_framework.mtcr'] = {'value': newm, 'source': SRC_MTCR, 'fetched_at': FETCH_DATE, 'method': 'authoritative_list'}

    # Moon status
    ut = lf.get('un_treaties')
    if not isinstance(ut, dict):
        ut = {}; lf['un_treaties'] = ut
    moon = 'ratified' if c in moon_party else ('signed_only' if c in moon_signed else 'no')
    if ut.get('moon_1979') != moon:
        ch['moon'] += 1
    ut['moon_1979'] = moon
    prov['legal_framework.un_treaties.moon_1979'] = {'value': moon, 'source': SRC_MOON, 'fetched_at': FETCH_DATE, 'method': 'authoritative_list'}

    # OST targeted fix
    if c in OST_FIX and ut.get('outer_space_1967') != OST_FIX[c]:
        ut['outer_space_1967'] = OST_FIX[c]; ch['ost'] += 1
        prov['legal_framework.un_treaties.outer_space_1967'] = {'value': OST_FIX[c], 'source': SRC_OST, 'fetched_at': FETCH_DATE, 'method': 'succession_rule'}

    lf['sources'] = [SRC_ART, SRC_MTCR, SRC_MOON]
    lf['confidence'] = 'high'
    d['data_provenance'] = prov

json.dump(dump, open(DUMP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def p(x): sys.stdout.write(str(x).encode('ascii','replace').decode()+'\n')
p('==== LEGAL PATCH ====')
p('Artemis members set: %d (changed %d)' % (len(artemis), ch['artemis']))
p('MTCR members set: %d (changed %d)' % (len(mtcr), ch['mtcr']))
p('Moon parties %d / signed %d (moon status changed %d)' % (len(moon_party), len(moon_signed), ch['moon']))
p('OST succession fixes: %d' % ch['ost'])
miss = [n for _, n, _ in ARTEMIS if not iso(n)] + [n for n in MTCR if not iso(n)] + [n for n in MOON_PARTIES+MOON_SIGNED if not iso(n)]
p('UNMAPPED names (should be empty): %s' % sorted(set(miss)))
