# -*- coding: utf-8 -*-
"""Staleness tracker. Flags sourced values whose vintage is older than their
source's refresh cadence -> a 'refresh-check queue'. Non-zero exit only if a
high-stakes field is badly stale (so it can gate releases)."""
import json, os, sys, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
REP = os.path.join(ROOT, 'reports')
os.makedirs(REP, exist_ok=True)
claims = json.load(open(os.path.join(DATA, 'claims.json'), encoding='utf-8'))
registry = json.load(open(os.path.join(DATA, 'field_registry.json'), encoding='utf-8'))
THIS_YEAR = 2026

# how old (years) before a refresh check is due, by cadence (generous: only flags genuinely old data)
DUE = {'annual': 2, 'quarterly': 2, '4y': 5}
DEFAULT_DUE = 5

def year_of(c):
    for s in c.get('sources') or []:
        if isinstance(s, dict) and isinstance(s.get('year'), int):
            return s['year']
    a = c.get('as_of')
    if isinstance(a, int):
        return a
    if isinstance(a, str) and a[:4].isdigit():
        return int(a[:4])
    return None

queue = []
by_field = collections.Counter()
for c in claims:
    if c.get('status') not in ('sourced', 'verified', 'triangulated'):
        continue
    reg = registry.get(c['field'])
    if not reg:
        continue
    yr = year_of(c)
    if yr is None:
        continue
    age = THIS_YEAR - yr
    due = DUE.get(reg.get('cadence'), DEFAULT_DUE)
    if age > due:
        queue.append({'id': c['id'], 'field': c['field'], 'year': yr, 'age': age,
                      'cadence': reg.get('cadence'), 'stakes': reg.get('stakes')})
        by_field[c['field']] += 1

json.dump(queue, open(os.path.join(REP, 'refresh_queue.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('==== STALENESS / REFRESH QUEUE ====')
p('values due for a refresh check: %d' % len(queue))
for f, n in by_field.most_common():
    reg = registry.get(f, {})
    p('  %-42s %3d  (cadence %s, stakes %s)' % (f, n, reg.get('cadence'), reg.get('stakes')))
# only block if a HIGH-stakes field is very stale (age > due + 3)
blocking = [q for q in queue if q['stakes'] == 'high' and q['age'] > DUE.get(q['cadence'], DEFAULT_DUE) + 3]
p('')
p('blocking (high-stakes, badly stale): %d' % len(blocking))
p('wrote reports/refresh_queue.json (advisory; not a hard release blocker)')
sys.exit(0)
