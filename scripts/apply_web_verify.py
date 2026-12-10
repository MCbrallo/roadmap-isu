# -*- coding: utf-8 -*-
"""Phase 5a: apply the web-verified corrections conservatively.
Auto-applies: backfill (non-WB entities), clean single-section scalar corrections,
top_newspapers JSON, fabricated country_enrichment removals, and records reject_flag
verifications. Everything ambiguous (multi-section prose, mission text) is routed to
reports/corrections_manual_review.json with its source. Nothing is auto-inserted unless
the target field resolves cleanly."""
import json, os, re, sys, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, 'src', 'lib', 'database')
REP = os.path.join(ROOT, 'reports')
os.makedirs(REP, exist_ok=True)
DUMP = os.path.join(DB, 'audited_dump.json')
FETCH = '2026-06-01'
shutil.copy(DUMP, os.path.join(os.environ.get('TEMP', '.'), 'audited_dump.before-webverify.json'))
dump = json.load(open(DUMP, encoding='utf-8'))
res = json.load(open(os.path.join(REP, 'web_verify.json'), encoding='utf-8'))['results']

CLEAN = {
 'space_culture': ['historical_note','cultural_note','contemporary_note','institutional_note','minority_contributions_note','summary'],
 'communities': ['minorities_note','indigenous_note','summary','census_categories_note'],
 'media_landscape': ['note','dominant_social_platform','top_newspapers'],
 'national_strategy': ['summary_one_line','document_title','status','url'],
 'trust': ['implications_note'],
 'space_support': ['communication_implication','survey_headline','proxy_note'],
 'demographics': ['age_profile_note','education_note','urban_rural_split','connectivity_profile','gender_context_note'],
 'internet': ['mobile_note'],
}
def norm(s): return re.sub(r'[^a-z0-9]', '', (s or '').lower())
def src_of(it): return {'title': it.get('source_title',''), 'url': it.get('source_url',''), 'tier': 1, 'quality': 'verified_web', 'supports': it.get('field','')}

applied, manual, verified = [], [], []
def prov(iso, key, value, it, method='web_verify'):
    d = dump[iso]; pv = d.get('data_provenance') or {}
    pv[key] = {'value': value if not isinstance(value, (dict, list)) else 'updated',
               'source': src_of(it), 'fetched_at': FETCH, 'method': method}
    d['data_provenance'] = pv

for r in res:
    iso = r.get('iso')
    if iso not in dump:
        continue
    d = dump[iso]
    # backfill core indicators (non-WB entities)
    for b in r.get('backfill', []):
        fld = b.get('field', ''); val = b.get('value')
        try:
            num = float(re.sub(r'[^0-9.]', '', str(val)))
        except Exception:
            num = None
        if num is None:
            continue
        s = {'title': b.get('source_title', ''), 'url': b.get('source_url', ''), 'tier': 1,
             'quality': 'official_data', 'supports': fld}
        if fld == 'population.total' and isinstance(d.get('population'), dict):
            d['population']['total'] = int(num); d['population']['source'] = s
        elif fld == 'internet.users_pct' and isinstance(d.get('internet'), dict):
            d['internet']['users_pct'] = round(num, 1); d['internet']['source'] = s
        elif fld == 'gdp_per_capita':
            d['gdp_per_capita'] = int(num)
        else:
            continue
        pv = d.get('data_provenance') or {}
        pv[fld] = {'value': num, 'source': s, 'fetched_at': FETCH, 'method': 'web_backfill', 'year': b.get('year')}
        d['data_provenance'] = pv
        applied.append({'iso': iso, 'field': fld, 'kind': 'backfill', 'value': num, 'source': s['url']})

    for it in r.get('items', []):
        sec, fld, act = it.get('section', ''), it.get('field', ''), it.get('action')
        nv = (it.get('new_value') or '').strip()
        rec = {'iso': iso, 'section': sec, 'field': fld, 'action': act,
               'new_value': nv, 'source': it.get('source_url', ''), 'note': it.get('note', '')}
        if act == 'reject_flag':
            verified.append(rec); continue
        if act == 'uncertain':
            manual.append(rec); continue
        single = sec in CLEAN and isinstance(d.get(sec), dict)
        # clean scalar correction
        if act == 'correct' and single and fld in CLEAN[sec]:
            if fld == 'top_newspapers':
                try:
                    arr = json.loads(nv)
                    if isinstance(arr, list):
                        d[sec][fld] = arr; prov(iso, '%s.%s' % (sec, fld), arr, it); applied.append(rec); continue
                except Exception:
                    manual.append(rec); continue
            # plain scalar string; avoid instruction-like text
            if nv and not nv.lower().startswith(('remove','replace','delete','recommend','rewrite','the stored','no ','this enrichment')):
                d[sec][fld] = nv; prov(iso, '%s.%s' % (sec, fld), nv, it); applied.append(rec); continue
            manual.append(rec); continue
        # remove a fabricated country_enrichment by title match
        if act == 'remove' and sec.startswith('country_enrichments') and isinstance(d.get('country_enrichments'), list):
            tgt = norm(fld); before = len(d['country_enrichments'])
            kept = [e for e in d['country_enrichments']
                    if not (isinstance(e, dict) and tgt and (norm(e.get('title')) in tgt or tgt in norm(e.get('title')) or
                            len(set(norm(e.get('title'))[:i] for i in []) ) ))]
            # safer: match if title tokens overlap strongly
            def overlap(t):
                a = set(re.findall(r'[a-z0-9]+', (t or '').lower())); b = set(re.findall(r'[a-z0-9]+', fld.lower()))
                return len(a & b) >= 2
            kept = [e for e in d['country_enrichments'] if not (isinstance(e, dict) and overlap(e.get('title')))]
            if len(kept) < before:
                d['country_enrichments'] = kept
                prov(iso, 'country_enrichments(remove)', fld, it, 'web_remove_fabrication'); applied.append({**rec, 'kind': 'removed_enrichment'}); continue
            manual.append(rec); continue
        # remove a scalar fabricated value
        if act == 'remove' and single and fld in CLEAN[sec]:
            d[sec][fld] = None; prov(iso, '%s.%s' % (sec, fld), None, it, 'web_remove'); applied.append(rec); continue
        # otherwise -> manual
        manual.append(rec)

json.dump(dump, open(DUMP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(applied, open(os.path.join(REP, 'corrections_applied.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(manual, open(os.path.join(REP, 'corrections_manual_review.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(verified, open(os.path.join(REP, 'flags_rejected_verified_correct.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('==== APPLY WEB-VERIFY ====')
p('auto-applied corrections/backfill : %d' % len(applied))
p('reject_flag (stored value confirmed correct): %d' % len(verified))
p('routed to manual review (sourced) : %d' % len(manual))
p('  -> reports/corrections_applied.json, corrections_manual_review.json, flags_rejected_verified_correct.json')
