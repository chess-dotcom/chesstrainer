import subprocess,chess,re
class SF:
    def __init__(s,hash=64):
        s.p=subprocess.Popen(['/home/claude/gen/sf11/src/stockfish'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1); s.c={}
        s.w(f'setoption name Hash value {hash}'); s.mp=1; s.w('isready'); s.until('readyok')
    def w(s,x): s.p.stdin.write(x+'\n'); s.p.stdin.flush()
    def until(s,k):
        L=[]
        while True:
            l=s.p.stdout.readline()
            if l.startswith(k): L.append(l); return L
            L.append(l)
    def multi(s,b,n=5,nodes=200000,only=None):
        """[(uci, cp za stranu na potezu, pv)] poredano"""
        key=(b.fen(),n,nodes,only)
        if key in s.c: return s.c[key]
        if n!=s.mp: s.w(f'setoption name MultiPV value {n}'); s.mp=n
        s.w('position fen '+b.fen()); s.w(f'go nodes {nodes}'+(f' searchmoves {only}' if only else ''))
        R={}
        for l in s.until('bestmove'):
            m=re.search(r'multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)',l)
            if m and 'bound' not in l: v=int(m[3]); R[int(m[1])]=(m[4].split()[0], v if m[2]=='cp' else (10000-abs(v))*(1 if v>0 else -1), m[4].split())
        r=[R[i] for i in sorted(R)]; r.sort(key=lambda x:-x[1]); s.c[key]=r; return r
