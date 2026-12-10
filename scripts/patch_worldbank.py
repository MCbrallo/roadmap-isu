# -*- coding: utf-8 -*-
"""Phase 1 of the sourcing campaign: ground core indicators from the World Bank
Open Data API (authoritative, CC-BY 4.0) for all 208 dossiers, fix the
structured<->prose contradictions, and write a per-country provenance ledger
(data_provenance) recording value + source + vintage + fetch date."""
import json, os, re, sys, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, 'src', 'lib', 'database')
RAW = os.path.join(ROOT, 'reports', 'wb_raw')
DUMP = os.path.join(DB, 'audited_dump.json')
FETCH_DATE = '2026-06-01'

shutil.copy(DUMP, os.path.join(os.environ.get('TEMP', '.'), 'audited_dump.before-worldbank.json'))
dump = json.load(open(DUMP, encoding='utf-8'))
COUNTRIES = [k for k in dump if not k.startswith('_')]

IND = {
    'population_total':  ('SP.POP.TOTL',       'Population, total'),
    'urbanization_pct':  ('SP.URB.TOTL.IN.ZS', 'Urban population (% of total population)'),
    'internet_pct':      ('IT.NET.USER.ZS',    'Individuals using the Internet (% of population)'),
    'gdp_pc':            ('NY.GDP.PCAP.CD',     'GDP per capita (current US$)'),
    'literacy_pct':      ('SE.ADT.LITR.ZS',     'Literacy rate, adult total (% of people ages 15+)'),
}
# load WB rows -> {iso3: (value, year, iso2)}
wb = {}
for name, (code, label) in IND.items():
    rows = json.load(open(os.path.join(RAW, name + '.json'), encoding='utf-8-sig'))
    m = {}
    for r in rows:
        iso3 = r.get('countryiso3code')
        v = r.get('value')
        if iso3 and v is not None:
            m[iso3] = (v, r.get('date'), (r.get('country') or {}).get('id'))
    wb[name] = m

def src(code, label, year, iso2, supports, publisher='World Bank Open Data'):
    loc = ('?locations=' + iso2) if iso2 else ''
    return {'title': label, 'publisher': publisher, 'year': int(year) if year else None,
            'url': 'https://data.worldbank.org/indicator/%s%s' % (code, loc),
            'tier': 1, 'quality': 'official_data', 'supports': supports}

def prov_entry(value, code, label, year, iso2, publisher='World Bank Open Data'):
    return {'value': value, 'year': int(year) if year else None,
            'source': src(code, label, year, iso2, label, publisher),
            'fetched_at': FETCH_DATE, 'method': 'worldbank_api'}

def repl_pct(text, newval):
    """Replace the first 'NN%' figure in a prose string with newval (1 dp)."""
    if not isinstance(text, str):
        return text
    return re.sub(r'\d{1,3}(?:\.\d+)?\s*%', ('%.1f%%' % newval), text, count=1)

stats = {k: 0 for k in IND}
missing = {k: [] for k in IND}
for c in COUNTRIES:
    d = dump[c]
    prov = d.get('data_provenance') or {}

    def get(name):
        return wb[name].get(c)  # (value, year, iso2) or None

    # population total + urbanization (shared population.source)
    pop = d.setdefault('population', {}) if isinstance(d.get('population'), dict) else None
    pt = get('population_total'); ur = get('urbanization_pct')
    if pop is not None:
        if pt:
            v = int(round(pt[0])); pop['total'] = v; pop['year'] = int(pt[1])
            prov['population.total'] = prov_entry(v, *IND['population_total'][:1], IND['population_total'][1], pt[1], pt[2])
            stats['population_total'] += 1
        else:
            missing['population_total'].append(c)
        if ur:
            v = round(ur[0], 1); pop['urbanization_pct'] = v
            prov['population.urbanization_pct'] = prov_entry(v, IND['urbanization_pct'][0], IND['urbanization_pct'][1], ur[1], ur[2])
            stats['urbanization_pct'] += 1
        else:
            missing['urbanization_pct'].append(c)
        # population.source = WB (covers total + urbanization)
        if pt or ur:
            yr = max([int(x[1]) for x in (pt, ur) if x] or [None])
            pop['source'] = src('SP.POP.TOTL', 'Population, total and urban population (% of total)', yr,
                                (pt or ur)[2], 'population total, year and urbanization rate')
            pop['confidence'] = 'high'

    # internet
    it = d.setdefault('internet', {}) if isinstance(d.get('internet'), dict) else None
    nt = get('internet_pct')
    if it is not None and nt:
        v = round(nt[0], 1); it['users_pct'] = v; it['year'] = int(nt[1])
        it['source'] = src('IT.NET.USER.ZS', 'Individuals using the Internet (% of population)', nt[1], nt[2],
                           'internet penetration', publisher='World Bank / ITU')
        it['confidence'] = 'high'
        prov['internet.users_pct'] = prov_entry(v, IND['internet_pct'][0], IND['internet_pct'][1], nt[1], nt[2], 'World Bank / ITU')
        stats['internet_pct'] += 1
    elif it is not None:
        missing['internet_pct'].append(c)

    # gdp per capita (bare number -> provenance ledger only)
    gp = get('gdp_pc')
    if gp:
        v = int(round(gp[0])); d['gdp_per_capita'] = v
        prov['gdp_per_capita'] = prov_entry(v, IND['gdp_pc'][0], IND['gdp_pc'][1], gp[1], gp[2])
        stats['gdp_pc'] += 1
    else:
        missing['gdp_pc'].append(c)

    # literacy (demographics.literacy_pct)
    dem = d.get('demographics') if isinstance(d.get('demographics'), dict) else None
    lt = get('literacy_pct')
    if dem is not None and lt:
        v = round(lt[0], 1); dem['literacy_pct'] = v
        prov['demographics.literacy_pct'] = prov_entry(v, IND['literacy_pct'][0], IND['literacy_pct'][1], lt[1], lt[2])
        stats['literacy_pct'] += 1
    elif dem is not None:
        missing['literacy_pct'].append(c)

    # ── align contradicting prose to the new authoritative numbers ──
    if dem is not None:
        if ur and isinstance(dem.get('urban_rural_split'), str):
            dem['urban_rural_split'] = repl_pct(dem['urban_rural_split'], round(ur[0], 1))
        if nt and isinstance(dem.get('connectivity_profile'), str):
            dem['connectivity_profile'] = repl_pct(dem['connectivity_profile'], round(nt[0], 1))
        # age_profile_note under-25 -> match under_25_pct (authoritative structured field)
        u25 = dem.get('under_25_pct')
        if isinstance(u25, (int, float)) and isinstance(dem.get('age_profile_note'), str):
            dem['age_profile_note'] = re.sub(r'(under[ -]?25[^0-9]{0,12})\d{1,2}(?:\.\d+)?\s*%',
                                             lambda mm: '%s%s%%' % (mm.group(1), round(u25)),
                                             dem['age_profile_note'], flags=re.I)

    d['data_provenance'] = prov

json.dump(dump, open(DUMP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('==== WORLD BANK PATCH ====')
for k in IND:
    p('  %-18s patched=%3d  missing=%d %s' % (k, stats[k], len(missing[k]),
      ('-> ' + ', '.join(missing[k][:18]) if missing[k] else '')))
p('')
p('countries: %d' % len(COUNTRIES))
p('wrote provenance ledger (data_provenance) on every patched country')
