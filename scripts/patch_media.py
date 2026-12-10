# -*- coding: utf-8 -*-
"""Step 2: remove fabricated media_landscape audience-share figures.
Reuters Institute Digital News Report covers exactly 47 markets. For any country
OUTSIDE that list, reach_pct figures cannot be survey-backed -> strip them (keep
outlet names), drop any mis-cited Reuters source, scrub Reuters claims from the note.
For the 47 surveyed markets, keep reach but attach the correct Reuters DNR source."""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUMP = os.path.join(ROOT, 'src', 'lib', 'database', 'audited_dump.json')
FETCH = '2026-06-01'
dump = json.load(open(DUMP, encoding='utf-8'))
COUNTRIES = [k for k in dump if not k.startswith('_')]

REUTERS47 = set("""GBR AUT BEL BGR HRV CZE DNK FIN FRA DEU GRC HUN IRL ITA NLD NOR POL PRT ROU SVK SWE CHE TUR ESP
USA CAN ARG BRA CHL COL MEX PER AUS HKG IND IDN JPN MYS PHL SGP KOR TWN THA KEN NGA ZAF MAR""".split())

SRC_REUTERS = {'title': 'Digital News Report 2024', 'publisher': 'Reuters Institute for the Study of Journalism',
               'year': 2024, 'url': 'https://reutersinstitute.politics.ox.ac.uk/digital-news-report/2024',
               'tier': 2, 'quality': 'survey_evidence', 'supports': 'news audience reach (surveyed market)'}

def is_reuters_src(s):
    if not isinstance(s, dict): return False
    blob = (str(s.get('publisher', '')) + str(s.get('title', ''))).lower()
    return 'reuters' in blob or 'digital news report' in blob

stripped, reach_removed, miscite_fixed, retained = 0, 0, 0, 0
for c in COUNTRIES:
    ml = dump[c].get('media_landscape')
    if not isinstance(ml, dict):
        continue
    prov = dump[c].get('data_provenance') or {}
    had_reach = ((ml.get('public_broadcaster') or {}).get('reach_pct') is not None) or \
                any(isinstance(n, dict) and n.get('reach_pct') is not None for n in (ml.get('top_newspapers') or []))

    if c in REUTERS47:
        if had_reach:
            srcs = [s for s in (ml.get('sources') or []) if not is_reuters_src(s)]
            srcs.insert(0, SRC_REUTERS)
            ml['sources'] = srcs
            ml['confidence'] = ml.get('confidence') or 'moderate'
            prov['media_landscape.reach'] = {'value': 'retained (surveyed market)', 'source': SRC_REUTERS,
                                             'fetched_at': FETCH, 'method': 'reuters_dnr_market'}
            retained += 1
        dump[c]['data_provenance'] = prov
        continue

    # NOT a surveyed market -> remove fabricated reach
    changed = False
    pb = ml.get('public_broadcaster')
    if isinstance(pb, dict) and 'reach_pct' in pb:
        pb.pop('reach_pct', None); changed = True
    for n in (ml.get('top_newspapers') or []):
        if isinstance(n, dict) and 'reach_pct' in n:
            n.pop('reach_pct', None); changed = True
    # drop mis-cited Reuters sources
    src0 = ml.get('sources') or []
    src1 = [s for s in src0 if not is_reuters_src(s)]
    if len(src1) != len(src0):
        miscite_fixed += 1
    ml['sources'] = src1
    # scrub Reuters sentences from the note
    note = ml.get('note')
    if isinstance(note, str) and 'reuters' in note.lower():
        note = re.sub(r'[^.]*reuters[^.]*\.', '', note, flags=re.I).strip()
        ml['note'] = note
    if changed or len(src1) != len(src0):
        ml['confidence'] = 'limited'
        ml['audience_share_note'] = ('Audience-share percentages removed as unverifiable: this market is not '
                                     'covered by a national readership survey (e.g. Reuters Institute DNR). '
                                     'Outlet names retained as structural evidence.')
        prov['media_landscape.reach'] = {'value': 'removed (no survey coverage)',
                                         'source': {'title': 'No national readership survey for this market', 'tier': 4,
                                                    'quality': 'rule_based', 'url': '', 'supports': 'audience reach'},
                                         'fetched_at': FETCH, 'method': 'removed_fabrication'}
        stripped += 1
        if had_reach:
            reach_removed += 1
    dump[c]['data_provenance'] = prov

json.dump(dump, open(DUMP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('==== MEDIA FABRICATION PURGE ====')
p('Reuters-surveyed markets with reach retained + properly cited: %d' % retained)
p('non-surveyed countries cleaned (reach stripped / mis-cite fixed): %d' % stripped)
p('  of which had fabricated reach figures removed: %d' % reach_removed)
p('  of which had a mis-cited Reuters source removed: %d' % miscite_fixed)
