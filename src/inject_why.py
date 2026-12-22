import os,re
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
rd=lambda f: open(R+f,encoding='utf-8').read()
s=rd('index.html'); assert 'function axWhy' not in s
def rep(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
rep("function autoExplain(before, m, after, info) {\n", rd('src/why_data.js')+rd('src/why.js')+"function autoExplain(before, m, after, info) {\n")
rep("      s.push('Rokada: kralj odlazi na sigurno, a top izlazi iz kuta i ulazi u igru.');\n",
"""      var ek = after.b.indexOf(us === 'w' ? 'k' : 'K') & 7;
      s.push(m.flag === 'K' ? 'Kratka rokada: kralj odlazi na sigurno, a top izlazi iz kuta.' : 'Duga rokada: kralj odlazi na sigurno, a top odmah dolazi na d-liniju.');
      if ((m.flag === 'Q' && ek >= 6) || (m.flag === 'K' && ek <= 2)) s.push('Kraljevi su sad na suprotnim stranama, pa obje strane mogu jurišati pješacima.');
""")
rep("        else s.push('Protivnik može uzeti natrag.');\n      }\n",
"""        else s.push('Protivnik može uzeti natrag.');
        if (cap.toLowerCase() === 'n' && t === 'b' && theirs.indexOf('p') >= 0) {
          var dbl = false, pf = m.to & 7; for (var y = 0; y < 8; y++) if (after.b[y * 8 + pf] === (us === 'w' ? 'p' : 'P')) dbl = true;
          if (dbl) s[s.length - 1] = 'Ako protivnik uzme pješakom, ostaju mu udvojeni pješaci.';
        }
      } else if (!recapture && t !== 'k') s.push('Nitko ga ne može uzeti natrag.'.replace('ga', cap.toLowerCase() === 'q' ? 'figuru' : 'ga'));
      else if (recapture && t === 'p') {
        var f0 = m.from & 7, f1 = m.to & 7, own0 = false; for (var y2 = 0; y2 < 8; y2++) if (after.b[y2 * 8 + f0] === (us === 'w' ? 'P' : 'p')) own0 = true;
        s.push((Math.abs(f1 - 3.5) < Math.abs(f0 - 3.5) ? 'Uzima prema centru' : 'Uzima od centra') + (own0 ? '.' : ' i otvara ' + 'abcdefgh'[f0] + '-liniju za topa.'));
      }
""")
rep("    // 5) razvoj / pješaci / topovi / povlačenje\n",
"""    // razlog poteza (provjeren na ploči) ima prednost pred općim opisom
    var why = axWhy(before, m, after, info), dev = (t === 'n' || t === 'b') && isBack && ply < 24;
    if (why.length) {
      if (dev && !s.length) s.push('Razvija ' + AX_ACC[t] + ' na ' + sq + '.');
      s = s.concat(why);
      return s.slice(0, dev ? 3 : 2).join(' ');
    }
    // 5) razvoj / pješaci / topovi / povlačenje
""")
rep("      let t = '';\n      try { t = autoExplain(l.pos[i]","      let t = '';\n      try { t = AX_HAND[axHash(toFen(l.pos[i]).split(' ').slice(0, 4).join(' ') + '|' + l.sans[i])] || ''; } catch (e) { t = ''; }\n      if (!t) try { t = autoExplain(l.pos[i]")
open(R+'index.html','w',encoding='utf-8').write(s)
