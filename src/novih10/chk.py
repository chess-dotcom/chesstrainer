import chess,re,sys
from cand import *; from uci import SF
from concurrent.futures import ThreadPoolExecutor
def parse(t):
    b=chess.Board();o=[]
    for s in re.sub(r'\d+\.+','',t).split():
        m=b.parse_san(s); assert b.san(m)==s,(t,s,b.san(m)); o.append((b.copy(),m,s)); b.push(m)
    return o,b
def job(k):
    e=SF(); out=[]
    for t in C[k]:
        P,fb=parse(t); r=[]
        for b,m,s in P[4:]:
            a=e.multi(b,6,900000); d={x[0]:x[1] for x in a}
            v=d.get(m.uci()); 
            if v is None: v=e.multi(b,1,250000,m.uci())[0][1]
            d=a[0][1]-v; own=(b.turn==chess.WHITE)==(k in WHITE)
            if d>(35 if own else 80): r.append(('JA ' if own else 'on ')+str(b.fullmove_number)+('.' if b.turn else '...')+s+f' -{d} ({b.san(chess.Move.from_uci(a[0][0]))})')
        v=e.multi(fb,1,1500000)[0][1]*(1 if fb.turn else -1)
        out.append(f'{k}: {" ".join(x[2] for x in P)[:75]} | kraj {v} | '+'; '.join(r))
    return out
if __name__=='__main__':
  with ThreadPoolExecutor(2) as x:
    for o in x.map(job,sys.argv[1:] or C): print('\n'.join(o),flush=True)
