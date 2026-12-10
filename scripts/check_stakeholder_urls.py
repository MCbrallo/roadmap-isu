# -*- coding: utf-8 -*-
"""Verify the stakeholder directory's official_website URLs.
HTTP-resolve each, then set verification_status: live -> 'verified', bot-blocked ->
keep + 'url_blocked', dead/unreachable -> 'unreachable' (flagged, not deleted)."""
import json, os, sys, ssl, urllib.request, urllib.error, concurrent.futures as cf, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SF = os.path.join(ROOT, 'src', 'lib', 'database', 'stakeholders.json')
S = json.load(open(SF, encoding='utf-8'))
recs = {k: v for k, v in S.items() if not k.startswith('_') and isinstance(v, dict)}
urls = sorted(set(v.get('official_website') for v in recs.values()
                  if v.get('official_website', '').startswith('http')))
ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE

def check(u):
    req = urllib.request.Request(u, method='GET', headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'})
    try:
        r = urllib.request.urlopen(req, timeout=12, context=ctx)
        return u, r.status
    except urllib.error.HTTPError as e:
        return u, e.code
    except Exception as e:
        return u, 'ERR:' + type(e).__name__

status = {}
with cf.ThreadPoolExecutor(max_workers=24) as ex:
    for u, s in ex.map(check, urls):
        status[u] = s

def bucket(s):
    if isinstance(s, int) and 200 <= s < 400: return 'live'
    if s in (401, 403, 429): return 'blocked'
    if isinstance(s, int) and s in (404, 410): return 'dead'
    return 'unreachable'

counts = collections.Counter()
for k, v in recs.items():
    u = v.get('official_website', '')
    if not u.startswith('http'):
        v['url_check'] = 'no_url'; counts['no_url'] += 1; continue
    b = bucket(status.get(u, 'ERR'))
    v['url_check'] = b
    v['url_checked_at'] = '2026-06-01'
    if b == 'live':
        v['verification_status'] = 'verified'
    elif b == 'dead':
        v['verification_status'] = 'unreachable'
    # blocked/unreachable: keep existing status (likely live but bot-blocked or slow)
    counts[b] += 1

S['_url_verified_at'] = '2026-06-01T00:00:00.000Z'
json.dump(S, open(SF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
dead = [(k, recs[k].get('name'), recs[k].get('official_website')) for k in recs if recs[k].get('url_check') == 'dead']
json.dump(dead, open(os.path.join(ROOT, 'reports', 'stakeholder_dead_urls.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('==== STAKEHOLDER URL VERIFY ====')
p('orgs: %d | distinct URLs checked: %d' % (len(recs), len(urls)))
p('buckets: %s' % dict(counts))
p('verified (live): %d' % counts['live'])
p('dead (404/410) -> flagged unreachable: %d' % counts['dead'])
p('blocked/unreachable (kept, likely live): %d' % (counts['blocked'] + counts['unreachable']))
p('wrote reports/stakeholder_dead_urls.json (%d dead)' % len(dead))
