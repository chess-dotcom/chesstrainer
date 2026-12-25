import re,sys
R='/home/claude/chesstrainer/'
s=open(R+'index.html',encoding='utf-8').read(); assert 'REDIZAJN: šahovnica' not in s
def rep(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
# --- CSS prolaz
M={}
for k,v in {'#12204a':'#3a2213 #4a2c17 #1c1108 #2a170b #22140a #1f1300 #2a1704','#1b2d63':'#5a3720 #7a4d2c #8a5a34 #5c381f #6b4b33 #5a3d29 #3b4fb8 #1d2563','#eef2fc':'#fbf3e6 #fffaf0','#c3cfee':'#dcc6a6 #d6c0a0 #e8d9c3 #e8dcc6 #f5e3c6','#e4eaf7':'#f3dfbd #d6b483 #f5e7cf #e8d5b5','#1f3fa8':'#3a46d1 #4f46e5 #b58863'}.items():
    for c in v.split(): M[c]=v and k
def css(t):
    keep=re.search(r'--sq-l: #f0d9b5;\s*--sq-d: #b58863;',t)
    t=t.replace('--sq-l: #f0d9b5','--sq-l: @1').replace('--sq-d: #b58863','--sq-d: @2')
    t=re.sub(r'#[0-9a-fA-F]{6}\b',lambda m:M.get(m.group(0).lower(),m.group(0)),t)
    t=t.replace('#f0d9b5','#c3cfee').replace('@1','#e6ecfa').replace('@2','#7390cf')
    t=re.sub(r'rgba\((30, 15, 5|60, 30, 10|35, 18, 6|20, 20, 40)',"rgba(18, 32, 74",t)
    t=re.sub(r'\s*text-transform: uppercase;','',t); t=re.sub(r'\s*letter-spacing: 0\.\d+em;','',t)
    t=re.sub(r'\s*letter-spacing: -0\.\d+em;','',t)
    # uski font treba veće stupnjeve
    def big(m):
        r=m.group(0)
        if 'var(--font-display)' not in r: return r
        f=lambda x:x.group(1)+str(round(float(x.group(2))*1.24))+'px'
        r=re.sub(r'(font-size: )(1\d(?:\.\d)?|2[0-6])px',f,r); return re.sub(r'(font: 800 )(1\d|2[0-6])px(?=[^;]*font-display)',f,r)
    t=re.sub(r'\{[^{}]*\}',big,t)
    def rad(m):
        def one(x):
            n=float(x.group(1))
            return x.group(0) if n>=90 or n<7 else ('10px' if n>=15 else '7px')
        return 'border-radius: '+re.sub(r'([\d.]+)px',one,m.group(1))+';'
    return re.sub(r'border-radius: ([^;]+);',rad,t)
parts=re.split(r'(<style>.*?</style>)',s,flags=re.S)
styles=[i for i,p in enumerate(parts) if p.startswith('<style>') and len(p)>5000]; assert len(styles)==2,styles
for i in styles: parts[i]=css(parts[i])
parts[styles[1]]=parts[styles[1]][:-8]+open(R+'src/redizajn/dizajn.css',encoding='utf-8').read()+'</style>'
s=''.join(parts)
# --- fontovi i boja preglednika
s=re.sub(r'<link rel="preconnect"[^>]*>\n','',s); s,n=re.subn(r'<link rel="stylesheet" href="https://fonts.googleapis[^>]*>','<link rel="preload" href="fonts/sofia-sans-extra-condensed-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>',s); assert n==1
s=re.sub(r'<meta name="theme-color" content="#eef0f4"[^>]*>\n<meta name="theme-color"[^>]*>','<meta name="theme-color" content="#12204a" media="(prefers-color-scheme: light)">\n<meta name="theme-color" content="#060c22" media="(prefers-color-scheme: dark)">',s)
# --- izbornik
rep('<a href="#otvaranja"><svg viewBox="0 0 24 24"','<a href="#pocetna"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l9 7.6-1.4 1.6-1.1-.9V20h-5v-5h-3v5h-5v-8.2l-1.1.9L3 11.1z"/></svg><span>Početna</span></a>\n    <a href="#otvaranja"><svg viewBox="0 0 24 24"')
for v in ['v-open','v-puzzles','v-play','v-stats']:
    rep('id="'+v+'" hidden>\n    <a class="back" href="#pocetna">&larr; Početna</a>\n','id="'+v+'" hidden>\n')
rep('<p>Odaberi svoju razinu po Elu: niže razine imaju kratka rješenja, a više traže i do deset poteza. Ispod su lekcije po temama: svaka ima teoriju, savjete i deset zadataka od lakših prema težima.</p>','<p>Odaberi razinu po Elu ili uči motive kroz lekcije.</p>')
rep('<p>Odaberi otvaranje koje igraš i jačinu bota. Slabiji bot zna samo početak teorije i griješi, a jači prati tvoje naučene linije do kraja.</p>','<p>Odaberi protivnika i otvaranje. Slabiji botovi griješe, a jači znaju teoriju.</p>')
rep('<p>Svako otvaranje je mapa: kreneš od osnova i učiš jednu po jednu varijantu, uz objašnjenje svakog poteza.</p>','<p>Kreneš od osnova i učiš varijantu po varijantu, uz objašnjenje svakog poteza.</p>')
# --- početna
rep("'Danas te čeka ' + left + ' koraka'","(left < 5 ? 'Danas te čekaju ' : 'Danas te čeka ') + left + ' koraka'")
# --- strelice u tekstu gumba
i=s.index('<script>\n// Minimalni'); h,j=s[:i],s[i:]
j=j.replace(' \\u25B6','').replace("st.board || 'drvo'","st.board || 'modra'").replace(' ▶','').replace('◀ ','').replace('▶','›'); s=h+j
j=j.replace("sc = '#b58863'","sc = 'var(--accent)'").replace("color: '#b58863', ls","color: '#1f3fa8', ls").replace('--sc:#b58863','--sc:#1f3fa8'); s=h+j
s,n=re.subn(r"(\$\('#brandIc'\)\.innerHTML = PIECE_SVG\.)bN",r"\1wN",s); print('znak',n)
rep('Raspon Elo je za chess.com i samo je orijentacija: spojio sam preporuke trenera i statistiku partija. „2400+“ znači da vrijedi i na najvišoj razini. Ako ti se neko otvaranje sviđa, slobodno ga igraj i ranije.','Raspon Elo je za chess.com i samo je orijentacija. „2400+“ znači da vrijedi i na najvišoj razini.')
rep('<span class="lg-ic" aria-hidden="true">\' + PIECE_SVG.bN','<span class="lg-ic" aria-hidden="true">\' + PIECE_SVG.wN')
rep('const WN_V = 65;','const WN_V = 66;'); rep("const li = [['#otvaranja', '20 novih otvaranja', 'Sada ih je 65, uz tražilicu, filtre i favorite'],","const li = [['#pocetna', 'Potpuno novi izgled', 'Staru ploču možeš vratiti pod „Izgled ploče“'], ['#otvaranja', '20 novih otvaranja', 'Sada ih je 65, uz tražilicu, filtre i favorite'],")
# --- ploča "Modra" kao nova zadana (samo tko nije birao drugu)
rep("    ['drvo', 'Drvo',","    ['modra', 'Modra', '#e6ecfa', '#7390cf', '#5c78b8', '#f1f4fd', '#12204a'],\n    ['drvo', 'Drvo',")
rep("if (typeof o.settings.board === 'string') save.settings.board = o.settings.board;","if (typeof o.settings.board === 'string' && (o.settings.ds2 || o.settings.board !== 'drvo')) save.settings.board = o.settings.board; save.settings.ds2 = 1;")
open(R+'index.html','w',encoding='utf-8').write(s); print('ok')

import json
m=json.load(open(R+'manifest.webmanifest',encoding='utf-8')); m['background_color']='#12204a'; m['theme_color']='#12204a'; json.dump(m,open(R+'manifest.webmanifest','w',encoding='utf-8'),ensure_ascii=False,indent=2)
w=open(R+'sw.js',encoding='utf-8').read()
if 'sah-v1' in w:
    w=w.replace("sah-v1","sah-v2").replace("const FILES = [","const FILES = ['fonts/sofia-sans-latin-wght-normal.woff2', 'fonts/sofia-sans-latin-ext-wght-normal.woff2', 'fonts/sofia-sans-extra-condensed-latin-wght-normal.woff2', 'fonts/sofia-sans-extra-condensed-latin-ext-wght-normal.woff2', ",1)
    open(R+'sw.js','w',encoding='utf-8').write(w)
