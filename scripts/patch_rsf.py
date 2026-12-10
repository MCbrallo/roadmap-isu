# -*- coding: utf-8 -*-
"""Phase 3: re-ground press freedom from the RSF 2026 World Press Freedom Index
(rsf.org/en/index) - score + RSF-band tier + rank + year for all ranked countries."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUMP = os.path.join(ROOT, 'src', 'lib', 'database', 'audited_dump.json')
FETCH_DATE = '2026-06-01'
dump = json.load(open(DUMP, encoding='utf-8'))
COUNTRIES = [k for k in dump if not k.startswith('_')]

# RSF 2026 index, in rank order (best -> worst). rank = index+1.
RSF = [
 ('Norway',92.72),('Netherlands',88.92),('Estonia',88.54),('Denmark',88.47),('Sweden',87.61),('Finland',86.22),
 ('Ireland',85.93),('Switzerland',84.83),('Luxembourg',84.14),('Portugal',83.71),('Czech Republic',83.01),
 ('Iceland',82.77),('Liechtenstein',82.62),('Germany',82.17),('Lithuania',81.34),('Belgium',81.17),('Latvia',81.00),
 ('United Kingdom',79.45),('Austria',79.43),('Canada',78.76),('South Africa',77.95),('New Zealand',77.38),
 ('Namibia',76.97),('Fiji',76.76),('France',76.68),('Jamaica',75.87),('Poland',75.52),('Taiwan',75.44),('Spain',75.42),
 ('Timor-Leste',75.29),('Moldova',74.77),('Trinidad and Tobago',74.70),('Australia',74.58),('Suriname',73.20),
 ('Seychelles',73.04),('Slovenia',72.88),('Slovakia',72.71),('Costa Rica',72.35),('Ghana',72.20),('Cape Verde',71.98),
 ('Montenegro',71.80),('Mauritius',70.92),('Gabon',70.57),('Dominican Republic',69.73),('North Macedonia',69.49),
 ('Gambia',69.42),('South Korea',69.12),('Uruguay',68.72),('Romania',67.71),('Armenia',67.02),('Tonga',66.62),
 ('Brazil',66.37),('Croatia',66.31),('Ivory Coast',66.27),('Ukraine',66.10),('Italy',65.16),('Liberia',64.54),
 ('Samoa',64.53),('Andorra',63.91),('Mauritania',63.36),('Japan',62.90),('Botswana',62.89),('United States',62.61),
 ('Panama',62.14),('Belize',61.66),('Malta',61.44),('Congo',61.21),('Malawi',60.96),('Chile',60.84),('Bulgaria',60.28),
 ('Comoros',60.23),('Papua New Guinea',60.11),('Hungary',59.85),('Qatar',59.79),('Guyana',59.58),('Zambia',58.58),
 ('Senegal',58.11),('Sierra Leone',57.06),('Cyprus',56.91),('Central African Republic',56.73),('Northern Cyprus',56.57),
 ('Albania',56.52),('Kosovo',55.89),('Mongolia',55.79),('Greece',55.05),('Nepal',54.80),('Paraguay',54.67),
 ('Lesotho',54.37),('Bosnia and Herzegovina',54.29),('Bolivia',54.25),('Thailand',53.97),('Chad',53.90),
 ('Equatorial Guinea',52.79),('Malaysia',52.73),('Brunei',52.58),('Togo',52.56),('Argentina',52.44),('Mozambique',52.27),
 ('Guinea-Bissau',51.99),('Eswatini',51.94),('Colombia',51.66),('Madagascar',50.95),('Serbia',50.79),('Morocco',50.55),
 ('Kenya',50.51),('Haiti',50.32),('Maldives',49.23),('Angola',48.82),('Burkina Faso',48.52),('Guinea',48.45),
 ('Nigeria',48.11),('Benin',47.39),('Philippines',46.79),('Lebanon',46.49),('Israel',46.46),('Tanzania',46.22),
 ('South Sudan',46.16),('Burundi',46.14),('Niger',46.02),('Mali',45.63),('Mexico',45.23),('Singapore',44.57),
 ('Zimbabwe',44.37),('Ecuador',44.37),('Somalia',43.84),('Oman',43.67),('Guatemala',43.21),('Indonesia',43.02),
 ('DR Congo',42.16),('Uganda',41.98),('Honduras',41.02),('Cameroon',40.88),('Sri Lanka',40.77),('Georgia',40.77),
 ('Kuwait',40.44),('Tunisia',40.43),('Libya',40.34),('Rwanda',39.58),('Hong Kong',39.49),('Syria',39.44),('Jordan',39.33),
 ('El Salvador',38.88),('Peru',37.86),('Algeria',37.38),('Kyrgyzstan',35.06),('Uzbekistan',34.95),('Ethiopia',34.66),
 ('Kazakhstan',34.41),('Bhutan',33.50),('Cambodia',33.28),('Bangladesh',33.05),('Pakistan',32.61),('Laos',32.54),
 ('Tajikistan',32.22),('Palestine',32.09),('India',31.96),('United Arab Emirates',30.86),('Venezuela',30.48),
 ('Cuba',29.22),('Sudan',29.02),('Iraq',28.85),('Turkey',27.94),('Yemen',27.89),('Belarus',27.72),('Myanmar',26.38),
 ('Djibouti',25.04),('Nicaragua',24.98),('Egypt',24.92),('Bahrain',24.84),('Azerbaijan',23.95),('Russia',23.15),
 ('Turkmenistan',23.06),('Vietnam',21.15),('Afghanistan',19.51),('Saudi Arabia',19.11),('Iran',17.45),('China',13.85),
 ('North Korea',12.67),('Eritrea',10.24),
]

N2I = {
 'Norway':'NOR','Netherlands':'NLD','Estonia':'EST','Denmark':'DNK','Sweden':'SWE','Finland':'FIN','Ireland':'IRL',
 'Switzerland':'CHE','Luxembourg':'LUX','Portugal':'PRT','Czech Republic':'CZE','Iceland':'ISL','Liechtenstein':'LIE',
 'Germany':'DEU','Lithuania':'LTU','Belgium':'BEL','Latvia':'LVA','United Kingdom':'GBR','Austria':'AUT','Canada':'CAN',
 'South Africa':'ZAF','New Zealand':'NZL','Namibia':'NAM','Fiji':'FJI','France':'FRA','Jamaica':'JAM','Poland':'POL',
 'Taiwan':'TWN','Spain':'ESP','Timor-Leste':'TLS','Moldova':'MDA','Trinidad and Tobago':'TTO','Australia':'AUS',
 'Suriname':'SUR','Seychelles':'SYC','Slovenia':'SVN','Slovakia':'SVK','Costa Rica':'CRI','Ghana':'GHA','Cape Verde':'CPV',
 'Montenegro':'MNE','Mauritius':'MUS','Gabon':'GAB','Dominican Republic':'DOM','North Macedonia':'MKD','Gambia':'GMB',
 'South Korea':'KOR','Uruguay':'URY','Romania':'ROU','Armenia':'ARM','Tonga':'TON','Brazil':'BRA','Croatia':'HRV',
 'Ivory Coast':'CIV','Ukraine':'UKR','Italy':'ITA','Liberia':'LBR','Samoa':'WSM','Andorra':'AND','Mauritania':'MRT',
 'Japan':'JPN','Botswana':'BWA','United States':'USA','Panama':'PAN','Belize':'BLZ','Malta':'MLT','Congo':'COG',
 'Malawi':'MWI','Chile':'CHL','Bulgaria':'BGR','Comoros':'COM','Papua New Guinea':'PNG','Hungary':'HUN','Qatar':'QAT',
 'Guyana':'GUY','Zambia':'ZMB','Senegal':'SEN','Sierra Leone':'SLE','Cyprus':'CYP','Central African Republic':'CAF',
 'Northern Cyprus':None,'Albania':'ALB','Kosovo':'XKX','Mongolia':'MNG','Greece':'GRC','Nepal':'NPL','Paraguay':'PRY',
 'Lesotho':'LSO','Bosnia and Herzegovina':'BIH','Bolivia':'BOL','Thailand':'THA','Chad':'TCD','Equatorial Guinea':'GNQ',
 'Malaysia':'MYS','Brunei':'BRN','Togo':'TGO','Argentina':'ARG','Mozambique':'MOZ','Guinea-Bissau':'GNB','Eswatini':'SWZ',
 'Colombia':'COL','Madagascar':'MDG','Serbia':'SRB','Morocco':'MAR','Kenya':'KEN','Haiti':'HTI','Maldives':'MDV',
 'Angola':'AGO','Burkina Faso':'BFA','Guinea':'GIN','Nigeria':'NGA','Benin':'BEN','Philippines':'PHL','Lebanon':'LBN',
 'Israel':'ISR','Tanzania':'TZA','South Sudan':'SSD','Burundi':'BDI','Niger':'NER','Mali':'MLI','Mexico':'MEX',
 'Singapore':'SGP','Zimbabwe':'ZWE','Ecuador':'ECU','Somalia':'SOM','Oman':'OMN','Guatemala':'GTM','Indonesia':'IDN',
 'DR Congo':'COD','Uganda':'UGA','Honduras':'HND','Cameroon':'CMR','Sri Lanka':'LKA','Georgia':'GEO','Kuwait':'KWT',
 'Tunisia':'TUN','Libya':'LBY','Rwanda':'RWA','Hong Kong':'HKG','Syria':'SYR','Jordan':'JOR','El Salvador':'SLV',
 'Peru':'PER','Algeria':'DZA','Kyrgyzstan':'KGZ','Uzbekistan':'UZB','Ethiopia':'ETH','Kazakhstan':'KAZ','Bhutan':'BTN',
 'Cambodia':'KHM','Bangladesh':'BGD','Pakistan':'PAK','Laos':'LAO','Tajikistan':'TJK','Palestine':'PSE','India':'IND',
 'United Arab Emirates':'ARE','Venezuela':'VEN','Cuba':'CUB','Sudan':'SDN','Iraq':'IRQ','Turkey':'TUR','Yemen':'YEM',
 'Belarus':'BLR','Myanmar':'MMR','Djibouti':'DJI','Nicaragua':'NIC','Egypt':'EGY','Bahrain':'BHR','Azerbaijan':'AZE',
 'Russia':'RUS','Turkmenistan':'TKM','Vietnam':'VNM','Afghanistan':'AFG','Saudi Arabia':'SAU','Iran':'IRN','China':'CHN',
 'North Korea':'PRK','Eritrea':'ERI',
}

def tier(s):
    if s >= 85: return 'good'
    if s >= 70: return 'satisfactory'
    if s >= 55: return 'problematic'
    if s >= 40: return 'difficult'
    return 'very_serious'

SRC = {'title': 'World Press Freedom Index 2026', 'publisher': 'Reporters Without Borders (RSF)', 'year': 2026,
       'url': 'https://rsf.org/en/index', 'tier': 2, 'quality': 'survey_evidence',
       'supports': 'press freedom score, situation tier and global rank'}

rsf = {}
rank = 0
unmapped = []
for name, score in RSF:
    rank += 1
    iso = N2I.get(name)
    if iso is None:
        unmapped.append(name); continue
    rsf[iso] = (score, rank)

changed_score = changed_tier = 0
patched = []
for c in COUNTRIES:
    if c not in rsf:
        continue
    score, rk = rsf[c]
    ce = dump[c].get('communication_environment')
    if not isinstance(ce, dict):
        ce = {}; dump[c]['communication_environment'] = ce
    if ce.get('press_freedom_score') != score:
        changed_score += 1
    t = tier(score)
    if ce.get('press_freedom_tier') != t:
        changed_tier += 1
    ce['press_freedom_score'] = score
    ce['press_freedom_tier'] = t
    ce['press_freedom_rank'] = rk
    ce['press_freedom_year'] = 2026
    srcs = ce.get('sources') or []
    srcs = [s for s in srcs if not (isinstance(s, dict) and 'RSF' in str(s.get('publisher', '')) or 'Reporters' in str(s.get('publisher', '')))]
    srcs.insert(0, SRC); ce['sources'] = srcs
    prov = dump[c].get('data_provenance') or {}
    prov['communication_environment.press_freedom'] = {'value': {'score': score, 'tier': t, 'rank': rk},
        'source': SRC, 'fetched_at': FETCH_DATE, 'method': 'rsf_index_2026'}
    dump[c]['data_provenance'] = prov
    patched.append(c)

json.dump(dump, open(DUMP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
not_in_rsf = sorted(set(COUNTRIES) - set(patched))
def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('==== RSF 2026 PATCH ====')
p('countries patched: %d' % len(patched))
p('scores changed: %d | tiers changed: %d' % (changed_score, changed_tier))
p('RSF names not mapped: %s' % unmapped)
p('dossier countries NOT in RSF index (%d): %s' % (len(not_in_rsf), not_in_rsf))
