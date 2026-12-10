# -*- coding: utf-8 -*-
"""Apply trust-fill workflow results. For each gapped dimension with a non-null pct:
  GUARD: url must re-probe live here AND the reported % must appear in the
  quote returned with it. Then map %->level via the project's fixed thresholds and write
  value + provenance (status sourced). Dimensions that fail the guard stay honest gaps.
Usage: python apply_trust_fill.py <result.json> [...]"""
import urllib.request, json, os, sys, ssl, re
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB=os.path.join(ROOT,'src','lib','database'); DUMP=os.path.join(DB,'audited_dump.json')
CTX=ssl.create_default_context(); CTX.check_hostname=False; CTX.verify_mode=ssl.CERT_NONE
UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
TODAY='2026-06-01'
def live(u):
    if not u or not u.startswith('http'): return False
    try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=20,context=CTX).getcode()!=404
    except urllib.error.HTTPError as e: return e.code!=404
    except Exception: return False
def lvl(dim,v):
    if dim=='institutional': return 'high' if v>=60 else 'moderate' if v>=40 else 'low'
    if dim=='science':       return 'high' if v>=75 else 'moderate' if v>=55 else 'low'
    return 'high' if v>=50 else 'moderate' if v>=35 else 'low'  # media
def pct_in_quote(pct, q):
    q=q or ''
    nums=re.findall(r'\d+(?:\.\d+)?', q)
    for n in nums:
        try:
            if abs(float(n)-float(pct))<=1.0: return True
        except: pass
    return False

def load(paths):
    out=[]
    for p in paths:
        d=json.load(open(p,encoding='utf-8')); out.extend(d.get('result',d) if isinstance(d,dict) else d)
    return out
def p(x): sys.stdout.write(str(x).encode('ascii','replace').decode()+'\n')

results=load(sys.argv[1:])
dump=json.load(open(DUMP,encoding='utf-8'))
DIMS={'inst':'institutional_trust','sci':'science_trust','media':'media_trust'}
applied=[]; review=[]; nulls=0; seen=set()
for r in results:
    iso=r.get('iso')
    if not iso or iso not in dump or iso in seen: continue
    seen.add(iso)
    tr=dump[iso].get('trust')
    if not isinstance(tr,dict):
        tr={}; dump[iso]['trust']=tr
    prov=dump[iso].setdefault('data_provenance',{})
    for short,full in DIMS.items():
        pct=r.get(short+'_pct')
        if pct is None: nulls+=1; continue
        if tr.get(full) not in (None,'unknown'): continue   # don't overwrite existing
        url=(r.get(short+'_url') or '').strip(); quote=r.get(short+'_quote') or ''
        if not live(url): review.append((iso,short,'url_dead',pct)); continue
        if not pct_in_quote(pct,quote): review.append((iso,short,'pct_not_in_quote',pct)); continue
        level=lvl(short,float(pct))
        tr[full]=level
        prov['trust.'+full]={'value':level,'year':r.get(short+'_year'),'method':'survey_grounding','fetched_at':TODAY,
            'source':{'title':'%s trust survey (%s)'%(short.title(), r.get('publisher','regional survey')),
                      'publisher':r.get('publisher','') or 'regional survey','url':url,'year':r.get(short+'_year'),
                      'tier':2,'quality':'survey_evidence','supports':'%s trust = %.0f%%'%(short,float(pct))},
            'finding':quote[:240]}
        applied.append((iso,short,pct,level))
json.dump(dump,open(DUMP,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
from collections import Counter
p('==== TRUST FILL APPLIED ====')
p('applied: %d  (by dim: %s)'%(len(applied), dict(Counter(a[1] for a in applied))))
for a in sorted(applied): p('  + %-4s %-14s %s%% -> %s'%(a[0],a[1],a[2],a[3]))
p('null/no-survey reported: %d dimension-slots'%nulls)
p('failed guard (review, NOT applied): %d'%len(review))
for x in review[:40]: p('  ? %-4s %-14s %s (%s)'%(x[0],x[1],x[2],x[3]))
json.dump({'applied':applied,'review':review},open(os.path.join(ROOT,'reports','trust_fill_applied.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
