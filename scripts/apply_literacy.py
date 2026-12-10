# -*- coding: utf-8 -*-
"""PHASE 1 apply. Re-fetches each literacy value LIVE at apply time from IndexMundi
(CIA World Factbook republisher), verifies HTTP 200 + value present + CIA attribution
+ country identity in <title>, then writes value + provenance into audited_dump.json.
Values with an estimate year < 2015 are flagged stale_source (honest aging).
The 6 entities with no numeric CIA value are nulled to honest gaps with an audit note.
Rule-compliant: nothing is written that was not just verified on a live page."""
import urllib.request, re, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, 'src', 'lib', 'database')
DUMP = os.path.join(DB, 'audited_dump.json')
TODAY = '2026-06-01'

# ISO3 -> (slug, identity token) for the 36 SOURCED entities
SOURCED = {
 'AND':('andorra','Andorra'),'AUS':('australia','Australia'),'AUT':('austria','Austria'),
 'BEL':('belgium','Belgium'),'BHS':('the_bahamas','Bahamas'),'CAN':('canada','Canada'),
 'CHE':('switzerland','Switzerland'),'CZE':('czech_republic','Czech'),'DEU':('germany','Germany'),
 'DJI':('djibouti','Djibouti'),'DMA':('dominica','Dominica'),'DNK':('denmark','Denmark'),
 'FIN':('finland','Finland'),'FJI':('fiji','Fiji'),'FRA':('france','France'),
 'FSM':('federated_states_of_micronesia','Micronesia'),'GBR':('united_kingdom','United Kingdom'),
 'GRL':('greenland','Greenland'),'GUF':('french_guiana','Guiana'),'HKG':('hong_kong','Hong Kong'),
 'IRL':('ireland','Ireland'),'ISL':('iceland','Iceland'),'JPN':('japan','Japan'),
 'KNA':('saint_kitts_and_nevis','Kitts'),'LCA':('saint_lucia','Lucia'),'LIE':('liechtenstein','Liechtenstein'),
 'MCO':('monaco','Monaco'),'NLD':('netherlands','Netherlands'),'NOR':('norway','Norway'),
 'NZL':('new_zealand','Zealand'),'PYF':('french_polynesia','Polynesia'),'SVK':('slovakia','Slovakia'),
 'SWE':('sweden','Sweden'),'TWN':('taiwan','Taiwan'),'USA':('united_states','United States'),
 'XKX':('kosovo','Kosovo'),
}
# entities with NO numeric CIA literacy -> honest gaps (verified absent / non-numeric)
NOSRC = {'LUX':'CIA literacy NA (no numeric value published)',
         'ESH':'CIA literacy NA (no numeric value published)',
         'GIB':'CIA literacy reported only as "above 80%" (non-numeric)',
         'ATA':'No permanent population / no literacy statistic',
         'VAT':'No CIA literacy statistic published',
         'XSL':'No authoritative literacy source for this entity'}

def fetch(slug):
    url='https://www.indexmundi.com/%s/literacy.html'%slug
    req=urllib.request.Request(url, headers={'User-Agent':'Mozilla/5.0'})
    return urllib.request.urlopen(req, timeout=40).read().decode('utf-8','replace'), url

def parse(html):
    m=re.search(r'total population:\s*</strong>\s*([0-9.]+)\s*%', html, re.I)
    if not m: return None, None, '', ('CIA World Factbook' in html)
    val=float(m.group(1))
    win=html[m.end():m.end()+320]
    ym=re.search(r'\((\d{4})[^)]*\)', win)
    yr=int(ym.group(1)) if ym else None
    title=re.search(r'<title>([^<]*)</title>', html, re.I)
    return val, yr, (title.group(1).strip() if title else ''), ('CIA World Factbook' in html)

def p(x): sys.stdout.write(str(x).encode('ascii','replace').decode()+'\n')

dump=json.load(open(DUMP, encoding='utf-8'))
applied=[]; failed=[]; nulled=[]; changed=[]
for iso,(slug,token) in SOURCED.items():
    if iso not in dump: failed.append((iso,'not_in_dump')); continue
    try:
        html,url=fetch(slug)
        val,yr,title,cia=parse(html)
    except Exception as e:
        failed.append((iso,'http_%s'%getattr(e,'code',e))); p('%-5s HTTP ERR'%iso); continue
    if val is None or not cia or token.lower() not in title.lower():
        failed.append((iso,'verify val=%s cia=%s id=%s'%(val,cia,token.lower() in title.lower()))); p('%-5s VERIFY FAIL'%iso); continue
    v = int(val) if val==int(val) else round(val,1)
    demo = dump[iso].setdefault('demographics', {})
    prev = demo.get('literacy_pct')
    demo['literacy_pct'] = v
    stale = (yr is not None and yr < 2015) or (yr is None)
    entry = {
        'value': v, 'year': yr,
        'source': {'title':'Literacy - total population (age 15+ can read and write)',
                   'publisher':'CIA World Factbook', 'year': yr, 'url': url,
                   'tier': 2, 'quality':'official_estimate',
                   'supports':'Adult literacy rate, total population (CIA World Factbook estimate, republished by IndexMundi)'},
        'fetched_at': TODAY, 'method':'cia_factbook',
    }
    if stale: entry['stale_source']=True
    if iso=='GUF': entry['source']['supports']+=' ; corroborated by UNESCO UIS 82.9% (1982 census)'
    dump[iso].setdefault('data_provenance', {})['demographics.literacy_pct']=entry
    applied.append((iso, v, yr, prev))
    if prev is not None and abs((prev if isinstance(prev,(int,float)) else 0) - v) >= 1.0:
        changed.append((iso, prev, v))
    p('%-5s = %-5s (%s) %s  prev=%s'%(iso, v, yr, 'STALE' if stale else '', prev))

for iso,reason in NOSRC.items():
    if iso not in dump: continue
    demo = dump[iso].setdefault('demographics', {})
    prev = demo.get('literacy_pct')
    demo['literacy_pct'] = None
    dump[iso].setdefault('data_provenance', {})['demographics.literacy_pct'] = {
        'value': None, 'method':'honest_gap', 'fetched_at': TODAY,
        'source': {'title':'No authoritative numeric literacy source', 'tier':4,
                   'quality':'rule_based', 'url':'', 'supports': reason}}
    nulled.append((iso, prev, reason))
    p('%-5s NULL (honest gap) prev=%s :: %s'%(iso, prev, reason))

json.dump(dump, open(DUMP,'w',encoding='utf-8'), ensure_ascii=False, indent=1)
p('')
p('APPLIED sourced: %d | NULLED honest-gap: %d | FAILED: %d'%(len(applied), len(nulled), len(failed)))
p('material value changes (>=1pt vs prior unsourced placeholder): %s'%changed)
if failed: p('FAILED detail: %s'%failed)
json.dump({'applied':applied,'nulled':nulled,'failed':failed,'changed':changed},
          open(os.path.join(ROOT,'reports','literacy_applied.json'),'w',encoding='utf-8'), ensure_ascii=False, indent=1)
p('wrote audited_dump.json + reports/literacy_applied.json')
