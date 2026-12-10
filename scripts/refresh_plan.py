# -*- coding: utf-8 -*-
"""Turn the staleness queue into an actionable refresh plan: group due values by upstream
source, show last vintage + when the next wave publishes, flag what is AVAILABLE NOW vs
UPCOMING, and print the exact command to re-pull each. Run after `npm run verify`.
Reads reports/refresh_queue.json + data/source_calendar.json. Advisory; changes nothing."""
import json, os, sys, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data'); REP = os.path.join(ROOT, 'reports')
os.makedirs(REP, exist_ok=True)
THIS_YEAR, THIS_MONTH = 2026, 6           # keep in lockstep with staleness.py THIS_YEAR
MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

cal = json.load(open(os.path.join(DATA, 'source_calendar.json'), encoding='utf-8'))
queue = json.load(open(os.path.join(REP, 'refresh_queue.json'), encoding='utf-8')) if os.path.exists(os.path.join(REP, 'refresh_queue.json')) else []
due_by_field = collections.Counter(q['field'] for q in queue)
oldest_by_field = {}
for q in queue:
    oldest_by_field[q['field']] = min(oldest_by_field.get(q['field'], 9999), q['year'])

def status(src):
    rm = src.get('release_month'); lw = src.get('last_wave')
    if rm is None:
        return ('rolling', 'rolling / irregular - check when a new wave is announced')
    # has this year's wave published, and have we missed it?
    if lw is not None and lw < THIS_YEAR and rm <= THIS_MONTH:
        return ('available_now', '%s %d wave should be out (have %s); refresh now' % (MONTHS[rm], THIS_YEAR, lw))
    if lw is not None and lw >= THIS_YEAR:
        return ('current', 'have %d; next wave ~%s %d' % (lw, MONTHS[rm], THIS_YEAR + 1))
    nxt_year = THIS_YEAR if rm > THIS_MONTH else THIS_YEAR + 1
    return ('upcoming', 'next wave ~%s %d' % (MONTHS[rm], nxt_year))

def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')

plan = []
for src in cal['sources']:
    due = sum(due_by_field.get(f, 0) for f in src['fields'])
    oldest = min([oldest_by_field[f] for f in src['fields'] if f in oldest_by_field], default=None)
    st, st_note = status(src)
    plan.append({'key': src['key'], 'label': src['label'], 'cadence': src['cadence'],
                 'due_values': due, 'oldest_vintage': oldest, 'last_wave': src.get('last_wave'),
                 'status': st, 'status_note': st_note, 'command': src['command'], 'fields': src['fields']})

order = {'available_now': 0, 'rolling': 1, 'upcoming': 2, 'current': 3}
plan.sort(key=lambda x: (order.get(x['status'], 9), -x['due_values']))

p('==== DATA REFRESH PLAN (as of %s %d) ====' % (MONTHS[THIS_MONTH], THIS_YEAR))
p('%d values past their refresh-check cadence (from reports/refresh_queue.json)\n' % len(queue))
for tag, head in [('available_now', 'ACTIONABLE NOW'), ('rolling', 'ROLLING / WHEN-AVAILABLE'),
                  ('upcoming', 'UPCOMING'), ('current', 'UP TO DATE')]:
    rows = [r for r in plan if r['status'] == tag]
    if not rows: continue
    p('-- %s --' % head)
    for r in rows:
        p('  %-34s due:%-4d last:%-6s %s' % (r['label'][:34], r['due_values'], r['last_wave'], r['status_note']))
        p('       run: %s' % r['command'])
    p('')
json.dump({'as_of': '%d-%02d' % (THIS_YEAR, THIS_MONTH), 'total_due': len(queue), 'plan': plan},
          open(os.path.join(REP, 'refresh_plan.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
p('wrote reports/refresh_plan.json')
