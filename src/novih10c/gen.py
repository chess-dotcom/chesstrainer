import chess,json,re,sys,glob,time
from collections import defaultdict
from c5 import O
from chk import parse
from uci import SF
PCN={1:'pješak',2:'konj',3:'lovac',4:'top',5:'dama',6:'kralj'}; PCA={1:'pješaka',2:'konja',3:'lovca',4:'topa',5:'damu',6:'kralja'}
VAL={1:1,2:3,3:3,4:5,5:9,6:0}
BOOK={}
for f in 'abcde':
    for l in open(f'lco/{f}.tsv',encoding='utf-8').read().split('\n')[1:]:
        c=l.split('\t')
        if len(c)<3: continue
        b=chess.Board()
        for s in re.sub(r'\d+\.+','',c[2]).split(): b.push_san(s)
        BOOK.setdefault(b.epd(),c[1])
NEXT=defaultdict(set)
for f in 'abcde':
    for l in open(f'lco/{f}.tsv',encoding='utf-8').read().split('\n')[1:]:
        c=l.split('\t')
        if len(c)<3: continue
        b=chess.Board()
        for s in re.sub(r'\d+\.+','',c[2]).split():
            m=b.parse_san(s); NEXT[b.epd()].add(m.uci()); b.push(m)
def lab(i,s): return f'{i//2+1}'+('.' if i%2==0 else '...')+s
def mvtxt(b,m):
    p=b.piece_type_at(m.from_square); t=chess.square_name(m.to_square)
    if b.is_castling(m): r='kratka rokada' if chess.square_file(m.to_square)==6 else 'duga rokada'
    elif b.is_capture(m):
        c=b.piece_type_at(m.to_square) or 1; r=f'{PCN[p]} uzima {PCA[c]} na {t}'
    else: r=f'{PCN[p]} ide na {t}'
    b.push(m); ch=b.is_check(); mt=b.is_checkmate(); b.pop()
    return r+(' i matira' if mt else ' i daje šah' if ch else '')
def san(b,m):
    s=b.san(m); return s if b.turn else '...'+s
def nat(b,m):
    """prirodnost poteza u centipješacima: razvoj, rokada i centar naprijed, rubni pješaci i šetnje figurama natrag"""
    pt=b.piece_type_at(m.from_square); f=chess.square_file(m.to_square); W=b.turn; home=chess.square_rank(m.from_square)==(0 if W else 7)
    if b.is_capture(m) or b.gives_check(m) or b.is_check(): return 0
    if b.is_castling(m): return 26
    if b.attackers(not W,m.from_square) and pt!=1: return 0
    if pt==2: return (14 if f not in (0,7) else -12) if home else -8
    if pt==3: return 16 if home else -8
    if pt==1: return -22 if f in (0,7) else 8 if f in (3,4) else 0 if f in (2,5) else -4
    if pt==4: return -22 if b.has_kingside_castling_rights(W) else (6 if f in (2,3,4) else -8)
    if pt==5: return -12 if b.fullmove_number<7 else 0
    return -40
THEME={'kia':{'Bg2':25,'d3':40,'O-O':20,'Nbd2':22,'e4':22},'katalonska':{'Bg2':25,'Nf3':8,'O-O':8},'grandprix':{'Nf3':12,'Bb5':10,'O-O':8},'jobava':{'e3':8,'Nb5':10},
'grunfeld':{'Bg7':20,'c5':14,'O-O':8},'benko':{'g6':14,'Bg7':14,'d6':8,'O-O':8,'Bxa6':14},'aljehin':{'d6':20},'odbijeni-dg':{'Be7':10,'O-O':8,'Nf6':10},'petrov':{'d5':10,'Be7':8}}
THEME.update({'colle':{'Bd3':14,'O-O':10,'Nbd2':8,'c4':6},'torre':{'e3':10,'Nbd2':10,'c3':10,'Bd3':8},'philidor':{'Be7':14,'O-O':10,'Nbd7':8,'Nf6':10},'benoni':{'exd5':28,'d6':24,'g6':22,'Bg7':22,'O-O':10},
'ubrzani-zmaj':{'Bg7':25,'Nf6':12,'O-O':10,'d5':14},'damina-ind':{'Bb7':16,'Be7':8,'O-O':8},'prihvaceni-dg':{'Nf6':8,'e6':10,'c5':12},'lovcevo':{'d3':16,'Nf3':10,'O-O':8},'ponziani':{'d4':22},'skotska':{'Nc3':8,'O-O':8}})
THEME.update({'rossolimo':{'O-O':14,'Re1':8,'c3':6,'d3':8},'zatvorena-sic':{'Bg2':28,'d3':28,'f4':22,'Nf3':10,'O-O':14,'Be3':12,'Qd2':8},'cetiri-skakaca':{'Bb5':8,'O-O':8,'d3':6},'jetrica':{'O-O':8,'d4':6},
'napredna-fr':{'c3':25,'Nf3':14,'Be2':8,'O-O':8},'napredna-caro':{'Nf3':14,'Be2':10,'O-O':8},'panov':{'Nc3':14,'Nf3':12,'Bd3':8,'O-O':8},'bdg':{'Nxf3':30,'Bd3':16,'O-O':14,'Bc4':12,'Bg5':10,'Qe1':8},
'bird':{'Nf3':28,'e3':22,'O-O':14,'Be2':10,'b3':8,'Bb2':10,'Bb5':8},'larsen':{'Bb2':30,'e3':24,'Bb5':12,'Nf3':10,'O-O':10},'scheveningen':{'Be7':18,'a6':16,'O-O':12,'Nc6':8},'taimanov':{'Qc7':18,'a6':18,'Nf6':10,'Bb4':8},
'klasicna-sic':{'e6':8,'e5':8,'Be7':10,'O-O':10},'berlinska':{'Bc5':10,'O-O':10,'d6':6},'marshall':{'d5':12,'Bb7':12,'d6':10,'Bd6':12},'polu-slavenska':{'Nbd7':14,'dxc4':10,'b5':10,'Bb7':10,'O-O':8},
'tarrasch':{'Nc6':14,'Nf6':14,'Be7':10,'O-O':10},'budimpesta':{'Ng4':30,'Nc6':14,'Bb4':12,'Bc5':10,'O-O':8},'moderna':{'d6':28,'a6':24,'b5':16,'Bb7':12,'Nd7':12},'bogo':{'O-O':12,'d6':10,'Qe7':10,'d5':6,'b6':6}})
THEME.update({'otvorena-sic':{'d4':30,'Nxd4':20,'Nc3':16,'Be3':8,'Qd2':8,'O-O-O':8,'f3':6},'francuska-nc3':{'e5':12,'f4':10,'Nf3':10,'Be3':8,'Bd3':6},'caro-nc3':{'Nxe4':16,'Nf3':12,'Bd3':8,'O-O':8},'razmjenska-sp':{'O-O':18,'d4':12,'Nxd4':8},'stonewall':{'Bd3':28,'f4':30,'c3':24,'Nf3':24,'O-O':14,'Ne5':14,'Nbd2':8},
'kan':{'Qc7':16,'Nf6':12,'b5':10,'d6':8,'Bb7':10,'Be7':6},'kalasnjikov':{'d6':14,'a6':10,'Be7':10,'Nf6':10,'O-O':8},'winawer':{'c5':14,'Bxc3':12,'Ne7':14,'Nbc6':8,'Qc7':8},'stafford':{'dxc6':30,'Bc5':24,'Ng4':14,'Qd4':8,'Qh4':8,'h5':8},'englund':{'Nc6':28,'Qe7':24,'Nxe5':12,'Qb4':10,'d6':8}})
FLOOR={'otvorena-sic':-105,'francuska-nc3':-115,'caro-nc3':-95,'razmjenska-sp':-115,'stonewall':-215,'kan':-140,'kalasnjikov':-145,'winawer':-155,'stafford':-340,'englund':-290,'benoni':-155,'ubrzani-zmaj':-125,'philidor':-125,'prihvaceni-dg':-115,'ponziani':-105,'danski':-125,'grandprix':-100,'benko':-150,'aljehin':-125,'kia':-95,'grunfeld':-115,'bdg':-190,'bird':-160,'larsen':-130,'zatvorena-sic':-105,'napredna-fr':-150,'cetiri-skakaca':-90,'jetrica':-190,'scheveningen':-125,'taimanov':-120,'klasicna-sic':-120,'moderna':-150,'budimpesta':-160,'marshall':-125,'tarrasch':-130,'bogo':-125,'polu-slavenska':-115}
class G:
    def __init__(s,o):
        s.o=o; s.e=SF(); s.W=o['side']=='w'; s.man=defaultdict(dict); s.mlines=[]
        for sy in o['sys']:
            for l in sy[5]:
                P,b=parse(l[3]); s.mlines.append(tuple(x[1].uci() for x in P))
                for x in P: s.man[x[0].epd()][x[1].uci()]=1
        s.stem=[x[1].uci() for x in parse(o['stem'])[0]]
        s.maxlen=max(len(s.stem)+13,18); s.maxlen+=(s.maxlen%2==0)==s.W; s.out=[]; s.seen=set()
    def own(s,b): return (b.turn==chess.WHITE)==s.W
    def cands(s,b,n): return s.e.multi(b,n,140000)
    def ownmove(s,b):
        ep=b.epd()
        for u in s.man.get(ep,{}): return u
        r=s.e.multi(b,4,260000); best=r[0][1]; th=THEME.get(s.o['id'],{}); L=[]
        for x in r:
            m=chess.Move.from_uci(x[0]); t=th.get(re.sub('[+#]','',b.san(m)),0) if b.fullmove_number<9 else 0; loss=best-x[1]
            if loss<=(40 if t>=20 else 18): L.append((x[1]+.6*nat(b,m)+t+(12 if x[0] in NEXT.get(ep,()) else 0),x[0]))
        if s.o['id']=='kia' and b.fullmove_number<6 and not b.is_check():
            for sn in ('Bg2','O-O','d3','Nbd2'):
                try: m=b.parse_san(sn)
                except ValueError: continue
                if m.uci() in [x[0] for x in r]: break
                v=s.e.multi(b,1,120000,m.uci())[0][1]
                if best-v<=45: return m.uci()
                break
        if s.o['id']=='stonewall' and b.fullmove_number<8 and not b.is_check():
            for sn in ('Bd3','f4','Nf3','c3','O-O','Nbd2'):
                try: m=b.parse_san(sn)
                except ValueError: continue
                v=s.e.multi(b,1,120000,m.uci())[0][1]
                if best-v<=95 and v>-190: return m.uci()
        return max(L)[1]
    def oppmoves(s,b):
        ep=b.epd(); r=s.cands(b,6); best=r[0][1]; d={}
        for u,v,_ in r:
            L=best-v
            n_=nat(b,chess.Move.from_uci(u))
            if L<=80 and (L-n_<=62 or L<8): d[u]=1/(1+max(0,L-n_)/25)
        for u in NEXT.get(ep,()):
            m=chess.Move.from_uci(u)
            if m in b.legal_moves:
                if u in d: d[u]*=2.2
                else:
                    v=s.e.multi(b,1,60000,u)[0][1]
                    if best-v<=110: d[u]=.7
        for u in s.man.get(ep,{}): d[u]=d.get(u,.8)*1.6
        return sorted(d.items(),key=lambda x:-x[1])
    def walk(s,b,path,bud):
        n=len(path)
        if n>=s.maxlen or b.is_game_over():
            t=tuple(path)
            if t not in s.seen: s.seen.add(t); s.out.append(t)
            return
        if s.own(b):
            mm=[u for u in s.man.get(b.epd(),{})]
            if len(mm)>1 and bud>=2*len(mm): ch=[(u,1) for u in mm]
            else: ch=[(s.ownmove(b),1)]
        else:
            c=s.oppmoves(b)
            k=1 if bud<2 or n>=s.maxlen-(2 if s.o['id'] in('jetrica','englund','stafford') else 4) else min(len(c),5 if bud>40 else 4 if bud>12 else 3 if bud>5 else 2)
            ch=c[:k]
        tot=sum(x[1] for x in ch); left=bud
        for i,(u,w) in enumerate(ch):
            q=max(1,round(bud*w/tot)); m=chess.Move.from_uci(u); b.push(m); s.walk(b,path+[u],q); b.pop()
    def run(s,target):
        bud=int(target*1.15)
        while True:
            s.out=[];s.seen=set(); b=chess.Board()
            for u in s.stem: b.push_uci(u)
            s.walk(b,list(s.stem),bud)
            L=[t for t in s.out if not any(t[:min(len(t),len(m))]==m[:min(len(t),len(m))] for m in s.mlines)]
            K=[]
            if len(L)>=target:
                for t in L:
                    b=chess.Board()
                    for u in t: b.push_uci(u)
                    if b.is_game_over(): continue
                    v=s.e.multi(b,1,600000)[0][1]*(1 if s.own(b) else -1)
                    if v>=FLOOR.get(s.o['id'],-100): K.append(t)
                L=K
            if len(L)>=target or bud>2500: break
            bud=int(bud*1.25)+4
        # suvišne: izbaci linije koje se najkasnije odvajaju od prethodne
        L.sort()
        while len(L)>target:
            def cp(a,b):
                i=0
                while i<len(a) and i<len(b) and a[i]==b[i]: i+=1
                return i
            j=max(range(1,len(L)),key=lambda i:cp(L[i-1],L[i])); L.pop(j)
        return L
    def build(s,L):
        o=s.o; me,op=('Bijeli','Crni') if s.W else ('Crni','Bijeli'); n0=len(s.stem); oname=o['full'].split(' (')[0]
        # grupe
        groups=[]
        def split(L,d):
            if len(L)<=15 or d>=s.maxlen-3: groups.append((L,d)); return
            K=defaultdict(list)
            for t in L: K[t[d]].append(t)
            if len(K)==1: split(L,d+1); return
            sm=[]
            for k,v in K.items():
                if len(v)<4: sm+=v
                else: split(v,d+1)
            if sm: groups.append((sm,-d))
        split(L,n0)
        COL=['#0369a1','#b45309','#7c3aed','#15803d','#be123c','#0e7490','#a16207','#9333ea','#c2410c','#475569']
        def sans(t):
            b=chess.Board(); r=[]
            for u in t: m=chess.Move.from_uci(u); r.append(b.san(m)); b.push(m)
            return r,b
        syss=[]; used=set(); num=0; snu=set()
        for gi,(g,d) in enumerate(sorted(groups,key=lambda x:x[1]<0)):
            sa,_=sans(g[0])
            if d<0:
                dd=-d; opts=[]
                for t in g:
                    q=lab(dd,sans(t)[0][dd])
                    if q not in opts: opts.append(q)
                pre=(lab(dd-1,sa[dd-1])+': ') if dd>n0 else ''; sh=(lab(dd-1,sa[dd-1])+' ' if dd>n0+1 else '')+opts[0]+(f' +{len(opts)-1}' if len(opts)>1 else ''); nm=f'{oname}, {pre}'+', '.join(opts[:3])
                blurb='Rjeđi potezi protivnika na istom mjestu i dobri odgovori na njih.'
            else:
                d=max(d,n0+1); i=d-1; bits=[lab(n0,sa[n0])]
                if i>n0: bits.append(lab(i,sa[i]))
                sh=' '.join(bits); nm=f'{oname}, '+' '.join(bits)
                who='Protivnik igra' if ((i%2==0)!=s.W) else 'Ovdje biraš'
                blurb=f'{who} {lab(i,sa[i])}. Odgovori su iz teorije i provjereni računalom.'
            while nm in snu: nm+=' (2)'; sh+=' (2)'
            snu.add(nm); lines=[]
            for ti,t in enumerate(sorted(g)):
                num+=1; sa,b=sans(t)
                # zadnji potez protivnika po kojem se linija razlikuje
                others=[x for x in L if x!=t]
                j=max((next((i for i in range(min(len(x),len(t))) if x[i]!=t[i]),len(t)-1) for x in others),default=n0)
                if (j%2==0)==s.W and j>n0: j-=1
                q=lab(j,sa[j]); bb=chess.Board(); bn=None
                for i,u in enumerate(t):
                    if i==j: bj=bb.copy()
                    bb.push_uci(u)
                    if bb.epd() in BOOK: bn=BOOK[bb.epd()]
                base=oname
                if bn and ':' in bn and len(bn)<60: base=bn.split(':',1)[1].strip() if o['name'].split()[0] in bn or oname.split(':')[0] in bn else bn
                name=f'{base}, {q}'
                if name in used: name+=' '+(lab(j+1,sa[j+1]) if j+1<len(sa) else '')
                k=2
                while name in used: name=re.sub(r' \(\d+\)$','',name)+f' ({k})'; k+=1
                used.add(name)
                r=s.e.multi(b,1,400000); ev=r[0][1]*(1 if b.turn else -1); evm=ev if s.W else -ev
                def side(c):
                    x=[]; K=b.king(c)
                    x.append('Kralj je još u centru.' if chess.square_file(K) in (3,4) else 'Kralj je na sigurnom.')
                    R=0 if c else 7; und=[]
                    for f,pt in ((1,2),(2,3),(5,3),(6,2)):
                        sq=chess.square(f,R)
                        if b.piece_at(sq)==chess.Piece(pt,c): und.append(f'{PCA[pt]} {chess.square_name(sq)}')
                    x.append('Još treba razviti '+(', '.join(und[:-1])+' i '+und[-1] if len(und)>1 else und[0])+'.' if und else 'Sve lake figure su razvijene.')
                    mat=sum(VAL[p.piece_type]*(1 if p.color==c else -1) for p in b.piece_map().values())
                    if mat>=1: x.append('Ima više materijala.')
                    elif mat<=-1: x.append('Ima manje materijala, pa mora igrati aktivno.')
                    return ' '.join(x)
                txt='pozicija je otprilike jednaka' if abs(ev)<60 else (('bijeli' if ev>0 else 'crni')+(' stoji malo bolje' if abs(ev)<140 else ' stoji bolje' if abs(ev)<300 else ' ima veliku prednost'))
                pv=r[0][2]; m1=chess.Move.from_uci(pv[0]); w1='bijeli' if b.turn else 'crni'; pl=f'{w1.capitalize()} igra {san(b,m1)} ({mvtxt(b,m1)})'
                arr=[[chess.square_name(m1.from_square),chess.square_name(m1.to_square),'w' if b.turn else 'b']]
                if len(pv)>1:
                    b2=b.copy(); b2.push(m1); m2=chess.Move.from_uci(pv[1]); pl+=f', a {"bijeli" if b2.turn else "crni"} zatim {san(b2,m2)} ({mvtxt(b2,m2)})'; arr.append([chess.square_name(m2.from_square),chess.square_name(m2.to_square),'w' if b2.turn else 'b'])
                caps=sum('x' in x for x in sa[n0:]); chk=sum('+' in x for x in sa); sh_=1 if caps<3 and not chk else 3 if caps>=6 or chk>=2 or abs(ev)>150 else 2
                text=' '.join((f'{i//2+1}.' if i%2==0 else '')+x for i,x in enumerate(sa))
                lines.append(dict(id=f'g-{o["id"]}-{num}',name=name,en=name,tag=f'{"Bijeli" if j%2==0 else "Crni"} igra {q}: {mvtxt(bj,chess.Move.from_uci(t[j]))}.',moves=text,sharp=sh_,ideas=[['Bijeli',side(True)],['Crni',side(False)],['Napomena','Računalo: '+txt+'.']],plan=dict(text=pl+'.',arrows=arr),gen=1,_ev=evm))
            syss.append(dict(id=f'g-{o["id"]}-s{gi+1}',name=nm,short=sh,color=COL[gi%10],en=[nm,sh],blurb=blurb,lines=lines))
        return syss
    # zamke: prirodan potez protivnika koji gubi materijal ili dobiva mat
    def traps(s,L,names,want=8):
        T=[]; seen=set(); t0=time.time(); P=[]
        for t in [m for m in s.mlines]+L:
            b=chess.Board()
            for i,u in enumerate(t):
                if i>=len(s.stem)-1 and i<17 and not s.own(b) and b.epd() not in seen: seen.add(b.epd()); P.append((i,b.copy(),t))
                b.push_uci(u)
        P.sort(key=lambda x:x[0])
        for i,b,t in P:
            if len(T)>=want*2 or time.time()-t0>200: break
            r=s.e.multi(b,1,80000); best=r[0][1]
            if abs(best)>250: continue
            for m in b.legal_moves:
                pt=b.piece_type_at(m.from_square); R=chess.square_rank(m.from_square)
                nat=(pt in (2,3) and R in (0,7)) or b.is_castling(m) or (b.is_capture(m) and pt<5) or (pt==1 and chess.square_file(m.to_square) in (2,3,4,5,7) )
                if not nat: continue
                b1=b.copy(); b1.push(m)
                if b1.is_game_over(): continue
                a=s.e.multi(b1,2,30000)
                if a[0][1]<max(230,-best+230): continue
                a=s.e.multi(b1,2,250000); v=a[0][1]
                if v<230 or v+best<230 or len(a)<2 or v-a[1][1]<150: continue
                # najkraći put do dobitka
                mat=lambda x:sum(VAL[p.piece_type]*(1 if (p.color==chess.WHITE)==s.W else -1) for p in x.piece_map().values())
                base=mat(b); x=b1; sol=[]; ok=False; cur=a
                for k in range(3):
                    u=cur[0][0]; mv=chess.Move.from_uci(u); rec=mv.to_square==m.to_square and k==0
                    x=x.copy(); x.push(mv); sol.append(u)
                    if x.is_checkmate(): ok='mat'; break
                    rr=s.e.multi(x,1,150000)[0]; 
                    y=x.copy(); 
                    for z in rr[2][:1]: y.push_uci(z)
                    gain=min(mat(x),mat(y))-base
                    if gain>=2 and not (rec and pt!=1 and k==0 and not b.is_capture(m) and len(b1.attackers(not b1.turn,m.to_square))==0 and False): ok=gain; break
                    if k==2: break
                    x=y; sol.append(rr[0]); cur=s.e.multi(x,2,200000)
                    if not cur or (len(cur)>1 and cur[0][1]-cur[1][1]<120 and cur[0][1]<9000): break
                if not ok: continue
                if len(sol)==1 and ok!='mat':
                    f=chess.Move.from_uci(sol[0]); bn=b.copy(); bn.turn=not b.turn
                    if f in bn.pseudo_legal_moves and bn.is_capture(f) and f.to_square!=m.to_square: continue
                if any(q['m']==m.uci() and q['sol']==sol for q in T): continue
                own=(len(sol)+1)//2; trivial=chess.Move.from_uci(sol[0]).to_square==m.to_square and own==1
                T.append(dict(m=m.uci(),sol=sol,fen=b.fen(),lab=lab(i,b.san(m)),own=own,ok=ok,triv=trivial,t=t,b1=b1,i=i)); break
        T.sort(key=lambda q:(q['triv'],chess.Move.from_uci(q['sol'][0]).to_square==chess.Move.from_uci(q['m']).to_square,-(q['ok']=='mat'),-q['own'],q['i'])); out=[]; fs=set()
        for q in T:
            if len(out)>=want: break
            if (q['m'],q['sol'][0]) in fs: continue
            fs.add((q['m'],q['sol'][0]))
            b=q['b1'].copy(); first=b.san(chess.Move.from_uci(q['sol'][0])); n=q['own']; g=q['ok']; pw='potez' if n==1 else 'poteza'
            if g=='mat': ex=f'Umjesto teorije protivnik je odigrao {q["lab"]}. {first} '+('je mat.' if n==1 else f'vodi u mat u {n} {pw}.'); goal=f'Mat u {n} ({n} {pw})'; th='egmate'; el=700+250*n
            else:
                w='damu' if g>=8 else 'topa' if g>=5 else 'figuru' if g>=3 else 'materijal'
                ex=f'Umjesto teorije protivnik je odigrao {q["lab"]}. Najjači odgovor je {first} i osvajaš {w}.'; goal=f'Dobij {w} ({n} {pw})'; th='gen'; el=(700+150*n) if chess.Move.from_uci(q['sol'][0]).to_square==chess.Move.from_uci(q['m']).to_square else 900+250*n
            out.append([f'{s.o["id"]}-{len(out)}',q['fen'],' '.join([q['m']]+q['sol']),el,ex,goal,'Protivnik je pogriješio. Traži kako to iskoristiti.',th,names(q['t']),q['lab']])
        return out
def main(i):
    o=O[i]; t0=time.time(); g=G(o); nm=sum(len(s[5]) for s in o['sys'])+1; L=g.run(112-nm); S=g.build(L)
    nmap={}
    for s_ in S:
        for l in s_['lines']: nmap[tuple(x[1].uci() for x in parse(l['moves'])[0])]=l['name']
    mn={tuple(x[1].uci() for x in parse(l[3])[0]):l[1] for sy in o['sys'] for l in sy[5]}
    T=g.traps(L,lambda t: nmap.get(t) or mn.get(t) or o['full']); ev=[l.pop('_ev') for s_ in S for l in s_['lines']]
    json.dump(dict(id=o['id'],systems=S,traps=T),open(f'out_{o["id"]}.json','w'),ensure_ascii=False)
    print(o['id'],'linija',len(ev),'+',nm,'sustava',len(S),[len(x['lines']) for x in S],'ocjena min',min(ev),'medijan',sorted(ev)[len(ev)//2],'zamki',len(T),'vrijeme',int(time.time()-t0),flush=True)
if __name__=='__main__':
    from multiprocessing import Pool
    ids=[int(x) for x in sys.argv[1:]] or range(len(O))
    with Pool(2) as p: list(p.imap_unordered(main,ids,chunksize=1))
