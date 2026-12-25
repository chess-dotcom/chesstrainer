# upis 10 novih otvaranja u index.html (izvor: /src/novih10c)
import json,sys,re
sys.path.insert(0,'/home/claude/gen')
from c5 import O
R='/home/claude/chesstrainer/'
s=open(R+'index.html',encoding='utf-8').read(); assert 'OPX_LIST.push({"id": "otvorena-sic"' not in s
js=lambda x: json.dumps(x,ensure_ascii=False,separators=(',',':'))
def rep(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
# glavne linije + generirane, prije ciljeva
gl=open('/home/claude/gen/op_novih10c.js',encoding='utf-8').read(); gen=''
i=s.index('var TRAPS = '); j=s.index('\n',i); T=json.loads(s[i+len('var TRAPS = '):j].rstrip().rstrip(';'))
for o in O:
    d=json.load(open(f'/home/claude/gen/out_{o["id"]}.json',encoding='utf-8')); T[o['id']]=d['traps']
    gen+=f'// Generirane varijante: {o["id"]} (Stockfish 11; imena: lichess-org/chess-openings, CC0)\nOPX_MORE.push('+js(dict(id=o['id'],systems=d['systems']))+');\n'
s=s[:i]+'var TRAPS = '+js(T)+';'+s[j:]
g=s.index('var GOALS = {')
g0=s.rindex('\n',0,s.rindex('\n',0,g))+1 if s[s.rindex('\n',0,g-1)+1:g].startswith('//') else g
s=s[:g0]+gl+gen+s[g0:]
k=s.index('\n};',s.index('var GOALS = {')); s=s[:k]+'\n'+'\n'.join(f'  {js(o["id"])}: {js(o["goal"])},' for o in O)+s[k:]
a="reti: ['Réti', 'Réti Opening']"; rep(a,a+', '+', '.join(f'{js(o["id"])}: {js([o["name"],o["full"]])}' for o in O))
a="  const OP_LVL = {\n"; rep(a,a+''.join(f'    {js(o["id"])}: {js(o["lvl"])},\n' for o in O))
a="  const OP_STYLE = {\n"; rep(a,a+''.join(f'    {js(o["id"])}: {js(o["style"])},\n' for o in O))
rep("const WN_V = 65;","const WN_V = 67;"); rep("['#otvaranja', '20 novih otvaranja', 'Sada ih je 65, uz tražilicu, filtre i favorite']","['#otvaranja', '10 novih otvaranja', 'Sada ih je 75, uz tražilicu, filtre i favorite']")
rep("const IZ_RARE = { ","const IZ_RARE = { stafford: 1, englund: 1, stonewall: 1, ")
open(R+'index.html','w',encoding='utf-8').write(s); print(len(s.encode()))
