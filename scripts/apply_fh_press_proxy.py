# -*- coding: utf-8 -*-
"""Add a CLEARLY-LABELLED Freedom House press-freedom proxy for the press_freedom-gapped
small states FH covers. Uses the FH 'Freedom of Expression and Belief' category (D, 0-16)
from Freedom in the World 2024. This is NOT the RSF score and NOT on the RSF 0-100 scale:
the RSF press_freedom_score stays an honest gap; this is supplementary labelled context."""
import openpyxl, json, os, sys, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT,'src','lib','database'); DUMP=os.path.join(DB,'audited_dump.json')
FH_URL='https://freedomhouse.org/sites/default/files/2024-02/Aggregate_Category_and_Subcategory_Scores_FIW_2003-2024.xlsx'
dump=json.load(open(DUMP,encoding='utf-8'))
C=[k for k in dump if not k.startswith('_')]
def pgap(c): return ((dump[c].get('communication_environment') or {}).get('press_freedom_score') in (None,'','unknown'))
gaps=[c for c in C if pgap(c)]

# FH country name -> ISO3 for the gapped set (only entities FH plausibly covers)
NAME2ISO={
 'antigua and barbuda':'ATG','bahamas':'BHS','barbados':'BRB','dominica':'DMA','micronesia':'FSM',
 'grenada':'GRD','kiribati':'KIR','st. kitts and nevis':'KNA','st. lucia':'LCA','marshall islands':'MHL',
 'nauru':'NRU','palau':'PLW','solomon islands':'SLB','sao tome and principe':'STP','tuvalu':'TUV',
 'st. vincent and the grenadines':'VCT','vanuatu':'VUT','san marino':'SMR','monaco':'MCO',
 'western sahara':'ESH',
}
def norm(s): return re.sub(r'\s+',' ',str(s).strip().lower())

wb=openpyxl.load_workbook(os.path.join(ROOT,'reports','fh','fh_agg.xlsx'), read_only=True)
ws=wb['FIW06-24']; it=ws.iter_rows(values_only=True); hdr=list(next(it))
iN,iEd,iSt,iD,iTot=0,3,4,13,18
fh={}
for r in it:
    if r[iEd]==2024:
        iso=NAME2ISO.get(norm(r[iN]))
        if iso: fh[iso]={'status':r[iSt],'D':r[iD],'total':r[iTot],'name':r[iN]}

def label(D):
    if D is None: return 'unknown'
    return 'high' if D>=13 else 'moderate' if D>=9 else 'low'
STATUS={'F':'Free','PF':'Partly Free','NF':'Not Free'}
def p(x): sys.stdout.write(str(x).encode('ascii','replace').decode()+'\n')

applied=[]
for c in gaps:
    if c not in fh: continue
    d=fh[c]
    ce=dump[c].setdefault('communication_environment',{})
    ce['press_freedom_proxy']={
        'source':'Freedom House',
        'metric':'Freedom of Expression and Belief (category D, 0-16)',
        'expression_score': d['D'], 'fiw_status': STATUS.get(d['status'], d['status']),
        'fiw_total_0_100': d['total'], 'edition': 2024,
        'qualitative': label(d['D']),
        'note':'Freedom House proxy - NOT comparable to the RSF press_freedom_score scale; RSF does not rank this entity.'}
    dump[c].setdefault('data_provenance',{})['communication_environment.press_freedom_proxy']={
        'value': d['D'], 'year':2024, 'method':'freedom_house_proxy', 'fetched_at':'2026-06-01',
        'source':{'title':'Freedom in the World 2024 - Freedom of Expression and Belief (D)',
                  'publisher':'Freedom House','url':FH_URL,'year':2024,'tier':2,'quality':'official_data',
                  'supports':'press-freedom proxy (Freedom House category D), not RSF-comparable'}}
    applied.append((c, d['name'], d['D'], STATUS.get(d['status'])))

json.dump(dump, open(DUMP,'w',encoding='utf-8'), ensure_ascii=False, indent=1)
p('FH press proxy added: %d / %d press-gap countries'%(len(applied), len(gaps)))
for c,nm,D,st in sorted(applied): p('  %-5s %-26s D=%-2s/16  %s'%(c, str(nm)[:26], D, st))
nofh=sorted(set(gaps)-set(c for c,_,_,_ in applied))
p('')
p('still no press proxy (FH does not cover - stay honest gaps): %s'%nofh)
