import os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
rd=lambda f: open(R+f,encoding='utf-8').read()
s=rd('index.html'); assert 'const TH =' not in s
def rep(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
a="  // =========================================================\n  // Popis linija otvaranja (za 100+ linija)"
rep(a,rd('src/mod_theory.js')+a)
rep("else if (id === 'ccduboka') dpOpen();","else if (id === 'ccduboka') dpOpen(); else if (id === 'teorija') thOpen();")
rep("h === 'chesscom' || h === 'ccduboka') v = 'analysis';","h === 'chesscom' || h === 'ccduboka' || h === 'teorija') v = 'analysis';")
rep("openAnalysis(h === 'chesscom' || h === 'ccduboka' ? h :","openAnalysis(h === 'chesscom' || h === 'ccduboka' || h === 'teorija' ? h :")
c="<span>▶</span></a>' : '';"
rep(c,"<span>▶</span></a><a class=\"dp-cta th\" href=\"#teorija\"><span><b>Gdje izlaziš iz teorije</b><small>U kojem potezu griješiš u otvaranju i koju liniju naučiti</small></span><span>▶</span></a>' : '';")
rep("""'<section class="st-card"><h2>Otvaranja</h2><div class="dp-ops">'""","""'<section class="st-card"><h2>Otvaranja</h2><a class="btn pri" href="#teorija">Gdje izlaziš iz teorije ▶</a><div class="dp-ops">'""")
i=s.index('</style>'); s=s[:i]+rd('src/theory.css')+".dp-cta.th { background: linear-gradient(135deg, #14532d, #15803d); }\n"+s[i:]
open(R+'index.html','w',encoding='utf-8').write(s)
