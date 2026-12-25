import json,chess,glob
from c4 import O
from chk import parse
for o in O:
    try: d=json.load(open(f'out_{o["id"]}.json'))
    except Exception: continue
    n=0;names=set();mv=set()
    for s in d['systems']:
        for l in s['lines']: parse(l['moves']); n+=1; assert l['name'] not in names,l['name']; names.add(l['name']); assert l['moves'] not in mv; mv.add(l['moves'])
    for t in d['traps']:
        b=chess.Board(t[1])
        for u in t[2].split(): b.push_uci(u)
    print('\n==',o['id'],n); print(' SUST:',' | '.join(s['short'] for s in d['systems']))
    L=[l for s in d['systems'] for l in s['lines']]
    for l in L[::40]: print('  ',l['name'],'::',l['moves'],'::',l['tag'],'::',l['ideas'][0][1],'::',l['ideas'][2][1])
    for t in d['traps'][:4]: print('  Z',t[9],'|',t[2],'|',t[4],'|',t[5],t[3])
