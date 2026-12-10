# -*- coding: utf-8 -*-
"""Apply the second-check verdicts to the trust fills.
- confirmed=false -> REVERT: trust dim back to 'unknown' (honest gap) + drop the provenance entry.
- confirmed=true  -> keep; flag stale_source if the cited source year < 2015.
Usage: python apply_trust_verify.py <verify_result.json>"""
import json, os, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB=os.path.join(ROOT,'src','lib','database'); DUMP=os.path.join(DB,'audited_dump.json')
DIM={'institutional':'institutional_trust','science':'science_trust','media':'media_trust'}
def load(p):
    d=json.load(open(p,encoding='utf-8')); return d.get('result',d) if isinstance(d,dict) else d
def p(x): sys.stdout.write(str(x).encode('ascii','replace').decode()+'\n')

verdicts=load(sys.argv[1])
dump=json.load(open(DUMP,encoding='utf-8'))
reverted=[]; kept=[]; stale=[]
for v in verdicts:
    iso=v.get('iso'); dshort=v.get('dim'); full=DIM.get(dshort)
    if not iso or iso not in dump or not full: continue
    tr=dump[iso].get('trust') or {}
    prov=dump[iso].get('data_provenance') or {}
    key='trust.'+full
    if v.get('confirmed') is False:
        if key in prov and prov[key].get('method')=='survey_grounding':
            tr[full]='unknown'; del prov[key]
            reverted.append((iso,dshort,(v.get('note') or '')[:70]))
    else:
        e=prov.get(key)
        if isinstance(e,dict):
            yr=(e.get('source') or {}).get('year') or e.get('year')
            try:
                if yr and int(yr)<2015: e['stale_source']=True; stale.append((iso,dshort,yr))
            except: pass
            kept.append((iso,dshort))
json.dump(dump,open(DUMP,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
p('==== TRUST FILL VERIFICATION APPLIED ====')
p('confirmed/kept: %d | reverted to gap: %d | stale-flagged (pre-2015): %d'%(len(kept),len(reverted),len(stale)))
p('REVERTED:')
for x in reverted: p('  - %-4s %-14s %s'%x)
p('stale-flagged: %s'%[(a,b,c) for a,b,c in stale])
json.dump({'kept':kept,'reverted':reverted,'stale':stale},
          open(os.path.join(ROOT,'reports','trust_verify_applied.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
