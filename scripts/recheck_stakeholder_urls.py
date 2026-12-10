# -*- coding: utf-8 -*-
"""PHASE 2b step 1: re-verify the 120 'dead' stakeholder URLs live. For each, try the
original, then https variant, then root domain. Classify so we know what truly needs
re-sourcing vs a mechanical fix. Verification only - writes a report, no dataset change."""
import urllib.request, json, os, sys, ssl
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dead = json.load(open(os.path.join(ROOT,'reports','stakeholder_dead_urls.json'), encoding='utf-8'))
CTX = ssl.create_default_context(); CTX.check_hostname=False; CTX.verify_mode=ssl.CERT_NONE
UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}

def probe(url, timeout=15):
    try:
        req=urllib.request.Request(url, headers=UA, method='GET')
        r=urllib.request.urlopen(req, timeout=timeout, context=CTX)
        code=r.getcode(); final=r.geturl(); r.read(64)
        return code, final
    except urllib.error.HTTPError as e:
        return e.code, url
    except Exception as e:
        return None, str(e)[:40]

def classify(item):
    sid, org, url = item
    code, final = probe(url)
    if code and 200 <= code < 400:
        return [sid, org, url, 'alive', final if final!=url else '', code]
    # try https variant
    if url.startswith('http://'):
        c2,f2 = probe('https://'+url[7:])
        if c2 and 200<=c2<400: return [sid, org, url, 'fix_https', 'https://'+url[7:], c2]
    # try root domain
    p=urlparse(url if '://' in url else 'http://'+url)
    if p.netloc:
        root='https://'+p.netloc+'/'
        c3,f3 = probe(root)
        if c3 and 200<=c3<400: return [sid, org, url, 'fix_root', root, c3]
    return [sid, org, url, 'dead', '', code]

with ThreadPoolExecutor(max_workers=16) as ex:
    res=list(ex.map(classify, dead))

def p(x): sys.stdout.write(str(x).encode('ascii','replace').decode()+'\n')
from collections import Counter
cnt=Counter(r[3] for r in res)
p('==== STAKEHOLDER URL RE-CHECK (120) ====')
p('classification: %s'%dict(cnt))
for tag in ('alive','fix_https','fix_root'):
    rows=[r for r in res if r[3]==tag]
    if rows:
        p('-- %s (%d):'%(tag,len(rows)))
        for r in rows[:60]: p('   %-10s %-34s -> %s'%(r[0], r[1][:34], (r[4] or r[2])[:55]))
p('-- still DEAD (%d):'%cnt.get('dead',0))
for r in [r for r in res if r[3]=='dead']: p('   %-10s %-36s %s'%(r[0], r[1][:36], r[2][:50]))
json.dump(res, open(os.path.join(ROOT,'reports','stakeholder_url_recheck.json'),'w',encoding='utf-8'), ensure_ascii=False, indent=1)
p('wrote reports/stakeholder_url_recheck.json')
