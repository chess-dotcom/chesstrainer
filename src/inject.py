import sys
p='/home/claude/chesstrainer/index.html'; s=open(p,encoding='utf-8').read()
assert 'mod_deep' not in s
js=open('/home/claude/work/mod_deep.js',encoding='utf-8').read(); css=open('/home/claude/work/deep.css',encoding='utf-8').read()
anchor="  // =========================================================\n  // Popis linija otvaranja (za 100+ linija)"
assert s.count(anchor)==1; s=s.replace(anchor,"  // mod_deep\n"+js+anchor)
def rep(a,b):
    global s; assert s.count(a)==1,a[:60]; s=s.replace(a,b)
rep("if (id === 'chesscom') ccOpen(); else renderHistList();","if (id === 'chesscom') ccOpen(); else if (id === 'ccduboka') dpOpen(); else renderHistList();")
rep("h.indexOf('analiza/') === 0 || h === 'chesscom') v = 'analysis';","h.indexOf('analiza/') === 0 || h === 'chesscom' || h === 'ccduboka') v = 'analysis';")
rep("openAnalysis(h === 'chesscom' ? h :","openAnalysis(h === 'chesscom' || h === 'ccduboka' ? h :")
rep("""<p>Analiziraj partije koje si odigrao na chess.com. Dovoljno je tvoje korisničko ime.</p></div>' +""","""<p>Analiziraj partije koje si odigrao na chess.com. Dovoljno je tvoje korisničko ime.</p></div><div id="ccDeep"></div>' +""")
rep("const a = $('#ccAcc'), l = $('#ccList'), sv = $('#ccSaved');","const a = $('#ccAcc'), l = $('#ccList'), sv = $('#ccSaved');\n    const dz = $('#ccDeep'); if (dz) dz.innerHTML = ccUser() ? '<a class=\"dp-cta\" href=\"#ccduboka\"><span><b>Dubinska analiza računa</b><small>Stil igre, stvarna razina, točnost, greške i plan treninga</small></span><span>▶</span></a>' : '';")
i=s.index('</style>'); s=s[:i]+css+s[i:]
open(p,'w',encoding='utf-8').write(s)
print('ok')
