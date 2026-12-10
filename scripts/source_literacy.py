# -*- coding: utf-8 -*-
"""PHASE 1 - Literacy sourcing. For each gapped country, fetch the IndexMundi
literacy page (republishes CIA World Factbook 'total population' literacy + est. year),
parse value+year, verify CIA attribution and country identity in the page title.
Records only values present on a live page (rule 3). No value present -> NO_SOURCE.
Writes reports/literacy_indexmundi.json. Read-only on the dataset."""
import urllib.request, re, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ISO3 -> (IndexMundi slug, name token expected in <title> to verify identity)
SLUG = {
 'AND':('andorra','Andorra'), 'AUS':('australia','Australia'), 'AUT':('austria','Austria'),
 'BEL':('belgium','Belgium'), 'BHS':('the_bahamas','Bahamas'), 'CAN':('canada','Canada'),
 'CHE':('switzerland','Switzerland'), 'CZE':('czech_republic','Czech'), 'DEU':('germany','Germany'),
 'DJI':('djibouti','Djibouti'), 'DMA':('dominica','Dominica'), 'DNK':('denmark','Denmark'),
 'FIN':('finland','Finland'), 'FJI':('fiji','Fiji'), 'FRA':('france','France'),
 'FSM':('micronesia_federated_states_of','Micronesia'), 'GBR':('united_kingdom','United Kingdom'),
 'GRL':('greenland','Greenland'), 'HKG':('hong_kong','Hong Kong'), 'IRL':('ireland','Ireland'),
 'ISL':('iceland','Iceland'), 'JPN':('japan','Japan'), 'KNA':('saint_kitts_and_nevis','Kitts'),
 'LCA':('saint_lucia','Lucia'), 'LIE':('liechtenstein','Liechtenstein'), 'LUX':('luxembourg','Luxembourg'),
 'MCO':('monaco','Monaco'), 'NLD':('netherlands','Netherlands'), 'NOR':('norway','Norway'),
 'NZL':('new_zealand','Zealand'), 'PYF':('french_polynesia','Polynesia'), 'SVK':('slovakia','Slovakia'),
 'SWE':('sweden','Sweden'), 'TWN':('taiwan','Taiwan'), 'USA':('united_states','United States'),
 'XKX':('kosovo','Kosovo'),
 # the 6 truly-null territories (likely absent / NA)
 'ATA':('antarctica','Antarctica'), 'ESH':('western_sahara','Western Sahara'),
 'GIB':('gibraltar','Gibraltar'), 'GUF':('french_guiana','Guiana'),
 'VAT':('holy_see_vatican_city','Holy See'), 'XSL':(None,None),
}

def fetch(slug):
    url='https://www.indexmundi.com/%s/literacy.html'%slug
    req=urllib.request.Request(url, headers={'User-Agent':'Mozilla/5.0'})
    html=urllib.request.urlopen(req, timeout=40).read().decode('utf-8','replace')
    return html, url

def parse(html):
    m=re.search(r'total population:\s*</strong>\s*([0-9.]+)\s*%', html, re.I)
    val=float(m.group(1)) if m else None
    # year: the (YYYY est.) inside the literacy block (search a window after the value)
    yr=None
    if m:
        win=html[m.end():m.end()+200]
        ym=re.search(r'\((\d{4})[^)]*\)', win)
        if ym: yr=int(ym.group(1))
    title=re.search(r'<title>([^<]*)</title>', html, re.I)
    title=title.group(1) if title else ''
    cia='CIA World Factbook' in html
    return val, yr, title.strip(), cia

def p(x): sys.stdout.write(str(x).encode('ascii','replace').decode()+'\n')

results={}
for iso,(slug,token) in SLUG.items():
    if not slug:
        results[iso]={'ok':False, 'reason':'no_slug'}; p('%-5s no slug -> NO_SOURCE'%iso); continue
    try:
        html,url=fetch(slug)
        val,yr,title,cia=parse(html)
        identity_ok = (token or '').lower() in title.lower()
        if val is not None and cia and identity_ok:
            results[iso]={'ok':True,'value':val,'year':yr,'url':url,
                          'source':'CIA World Factbook','via':'IndexMundi','title':title}
            p('%-5s = %5s%% (%s est.) [%s] OK'%(iso, val, yr, title[:30]))
        else:
            results[iso]={'ok':False,'reason':'val=%s cia=%s identity=%s title=%r'%(val,cia,identity_ok,title[:40]),'url':url}
            p('%-5s FAIL val=%s cia=%s identity=%s title=%r'%(iso,val,cia,identity_ok,title[:40]))
    except Exception as e:
        results[iso]={'ok':False,'reason':'http_%s'%getattr(e,'code',type(e).__name__),'url':'https://www.indexmundi.com/%s/literacy.html'%slug}
        p('%-5s HTTP ERR %s'%(iso, getattr(e,'code',e)))

ok=[k for k,v in results.items() if v.get('ok')]
p('')
p('SOURCED: %d / %d  -> %s'%(len(ok), len(SLUG), sorted(ok)))
p('FAILED : %s'%sorted(k for k,v in results.items() if not v.get('ok')))
json.dump(results, open(os.path.join(ROOT,'reports','literacy_indexmundi.json'),'w',encoding='utf-8'),
          ensure_ascii=False, indent=1)
p('wrote reports/literacy_indexmundi.json')
