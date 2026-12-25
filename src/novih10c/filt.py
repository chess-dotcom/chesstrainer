import json,chess
from c5 import O
for o in O:
    f=f'out_{o["id"]}.json'; d=json.load(open(f)); K=[]
    for t in d['traps']:
        b=chess.Board(t[1]); m=[chess.Move.from_uci(x) for x in t[2].split()]; cap=b.is_capture(m[0]); b.push(m[0])
        if len(m)==2:
            v=b.piece_type_at(m[1].to_square)
            if not cap and m[1].to_square==m[0].to_square: continue
            if v==5 and 'topa' in t[4]: t[4]=t[4].replace('topa','damu'); t[5]=t[5].replace('topa','damu')
        K.append(t)
    for i,t in enumerate(K): t[0]=f'{o["id"]}-{i}'
    d['traps']=K; json.dump(d,open(f,'w'),ensure_ascii=False); print(o['id'],len(K),end='; ')
