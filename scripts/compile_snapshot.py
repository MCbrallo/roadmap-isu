# -*- coding: utf-8 -*-
"""Compile the app's audited_dump.json FROM the canonical claims table.
Proves the model: the runtime snapshot is generated from claims (legacy untracked
sections carried through). Round-trip must be identical to the current dump."""
import json, os, re, sys, copy, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, 'src', 'lib', 'database')
DATA = os.path.join(ROOT, 'data')
DUMP = os.path.join(DB, 'audited_dump.json')
orig = json.load(open(DUMP, encoding='utf-8'))
claims = json.load(open(os.path.join(DATA, 'claims.json'), encoding='utf-8'))

SEG = re.compile(r'([^.\[]+)(?:\[(\d+)\])?')
def set_path(d, path, value):
    segs = path.split('.')
    cur = d
    for i, part in enumerate(segs):
        m = SEG.fullmatch(part)
        if not m:
            return False
        key, idx = m.group(1), (int(m.group(2)) if m.group(2) is not None else None)
        last = i == len(segs) - 1
        if last:
            if idx is not None:
                c = cur.get(key) if isinstance(cur, dict) else None
                if isinstance(c, list) and idx < len(c):
                    c[idx] = value
                else:
                    return False
            else:
                if not isinstance(cur, dict):
                    return False
                cur[key] = value
            return True
        nxt = cur.get(key) if isinstance(cur, dict) else None
        if idx is not None:
            if not isinstance(nxt, list) or idx >= len(nxt):
                return False
            cur = nxt[idx]
        else:
            if not isinstance(nxt, dict):
                nxt = {}; cur[key] = nxt
            cur = nxt
    return True

COMPOSITE = {'communication_environment.press_freedom'}

# Build compiled snapshot from a deep copy of the structure, overlaying claim values.
compiled = copy.deepcopy(orig)
applied = 0
for c in claims:
    if c['status'] == 'gap':
        continue
    iso, field, val = c['country_iso3'], c['field'], c['value']
    d = compiled.get(iso)
    if not isinstance(d, dict):
        continue
    if field in COMPOSITE:
        ce = d.get('communication_environment')
        if isinstance(ce, dict) and isinstance(val, dict):
            for k, v in val.items():
                ce[k] = v
            applied += 1
        continue
    if set_path(d, field, val):
        applied += 1

identical = json.dumps(compiled, sort_keys=True, ensure_ascii=False) == json.dumps(orig, sort_keys=True, ensure_ascii=False)
shutil.copy(DUMP, os.path.join(os.environ.get('TEMP', '.'), 'audited_dump.before-compile.json'))
json.dump(compiled, open(DUMP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def p(x): sys.stdout.write(str(x).encode('ascii', 'replace').decode() + '\n')
p('==== SNAPSHOT COMPILED FROM CLAIMS ====')
p('claims applied: %d' % applied)
p('round-trip identical to current dump: %s' % identical)
if not identical:
    # report a few diffs
    n = 0
    for iso in [k for k in orig if not k.startswith('_')]:
        if json.dumps(orig[iso], sort_keys=True) != json.dumps(compiled.get(iso), sort_keys=True) and n < 8:
            p('  DIFF: %s' % iso); n += 1
p('wrote src/lib/database/audited_dump.json (compiled from data/claims.json)')
