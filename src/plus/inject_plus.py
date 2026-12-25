R='/home/claude/chesstrainer/'
s=open(R+'index.html',encoding='utf-8').read(); assert 'const PX = {' not in s
def rep(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
import re
mod=open(R+'src/plus/mod_plus.js',encoding='utf-8').read().replace('  /*SLV*/\n',open(R+'src/plus/games.js',encoding='utf-8').read())
A="  // =========================================================\n  // Popis linija otvaranja (za 100+ linija)"
rep(A,mod+A)
i=s.index('</style>'); s=s[:i]+open(R+'src/plus/plus.css',encoding='utf-8').read()+s[i:]
# stari prikaz otvaranja
a=s.index("  function renderOpenings() {\n    const sec = (side, title, sub)"); b=s.index("\n  }\n",a)+5; s=s[:a]+s[b:]
rep("|| h === 'chesscom' || h === 'ccduboka' || h === 'teorija') v = 'analysis';","|| h === 'chesscom' || h === 'ccduboka' || h === 'teorija' || PX[h.split('/')[0]]) v = 'analysis';")
rep("openAnalysis(h === 'chesscom' || h === 'ccduboka' || h === 'teorija' ? h : h.split('/')[1] || null)","openAnalysis(h === 'chesscom' || h === 'ccduboka' || h === 'teorija' ? h : PX[h.split('/')[0]] ? h.split('/')[0] : h.split('/')[1] || null)")
rep("else if (id === 'teorija') thOpen(); else renderHistList();","else if (id === 'teorija') thOpen(); else if (PX[id]) PX[id](); else renderHistList();")
rep("    if (v !== 'analysis') { AN.tk++;","    if (v !== 'trainer') tkStop();\n    if (v !== 'analysis') { AN.tk++; PX_T.tk++; clearInterval(PX_T.tm);")
rep("wkSeen: null, cc: null })","wkSeen: null, cc: null, fav: {}, slv: {}, bz: {}, wn: 0 })")
rep("save.settings.skip = !!o.settings.skip; if (typeof o.settings.board","save.settings.skip = !!o.settings.skip; save.settings.talk = !!o.settings.talk; if (typeof o.settings.board")
# kartica: zvjezdica
rep("return '<a class=\"ocard\" href=\"#' + op.id + '\">","return '<div class=\"ocw\">' + favBtn(op.id) + '<a class=\"ocard\" href=\"#' + op.id + '\">")
rep("(s.due ? ' · ' + s.due + ' čeka' : '') + '</span></span></span></a>';\n","(s.due ? ' · ' + s.due + ' čeka' : '') + '</span></span></span></a></div>';\n")
# mapa
rep("    const small = W < 600, tiny = W < 340 || (W < 600 && H < 420), s = MAP.level,","    const asList = MAP.level ? chLessons(op, MAP.level).length > (W < 600 ? 1 : 26) : chaptersOf(op).length > (W < 600 ? 5 : 14);\n    cv.classList.toggle('lst', asList);\n    if (!asList) cv.dataset.k = '';\n    const small = W < 600, tiny = W < 340 || (W < 600 && H < 420), s = MAP.level,")
rep("    if (!s) {\n      const chs = chaptersOf(op), root = rootOf(op),","    if (asList) mapList(cv, op, s);\n    else if (!s) {\n      const chs = chaptersOf(op), root = rootOf(op),")
rep("    cv.innerHTML = '<svg class=\"mp-svg\"","    if (asList) MAP.zoom = null;\n    else cv.innerHTML = '<svg class=\"mp-svg\"")
rep("if (!still && !RM.matches) {\n      void cv.offsetWidth;","if (!still && !RM.matches && !asList) {\n      void cv.offsetWidth;")
rep("$$('#mpCanvas .mn').forEach((b) => { const on","$$('#mpCanvas .mn, #mpCanvas .mpl').forEach((b) => { const on")
rep("    const b = e.target.closest('.mn');\n","    const b = e.target.closest('.mn, .mpl');\n")
rep("MAP.zoomFrom = { x: parseFloat(b.style.left), y: parseFloat(b.style.top) };","MAP.zoomFrom = b.classList.contains('mpl') ? null : { x: parseFloat(b.style.left), y: parseFloat(b.style.top) };")
# traka: tražilica
rep('  <button class="who" id="who" hidden','  <button class="icon-btn px-find" id="pxFind" type="button" aria-label="Traži"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg></button>\n  <button class="who" id="who" hidden')
rep("  applyTheme();\n  checkAch(true);\n  route();","  $('#pxFind').onclick = searchOpen;\n  document.addEventListener('keydown', (e) => {\n    const t = e.target, ty = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);\n    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !ty)) { e.preventDefault(); searchOpen(); }\n    else if (!ty && pxHere('istrazi') && e.key === 'ArrowLeft') { e.preventDefault(); IX.S.pop(); ixPaint(); }\n    else if (!ty && pxHere('istrazi') && e.key === 'ArrowRight') { const b = $('#ixL [data-m]'); if (b) { e.preventDefault(); b.click(); } }\n  });\n  applyTheme();\n  checkAch(true);\n  route();")
# početna
rep("$('#homeMore').innerHTML = '<span class=\"hm-ml\">Još</span>","$('#homeMore').innerHTML = '<div class=\"px-tools hm-tools\">' + PX_TOOLS.slice(0, 5).map(pxCard).join('') + '</div><span class=\"hm-ml\">Još</span><a class=\"hm-pill\" href=\"#alati\">Svi alati</a>")
rep("$('#greet').textContent = ","setTimeout(whatsNew, 900);\n    $('#greet').textContent = ")
# govor
rep("""'<button class="btn wide" id="setFlip">Okreni ploču</button>""","""(window.speechSynthesis ? '<label class="set-row"><span>Trener čita naglas</span><input type="checkbox" id="setTalk"' + (save.settings.talk ? ' checked' : '') + '></label>' : '') +
      '<button class="btn wide" id="setFlip">Okreni ploču</button>""")
rep("    $('#setSkip').onchange =","    const tkb = $('#setTalk'); if (tkb) tkb.onchange = (e) => { save.settings.talk = e.target.checked; persist(); if (e.target.checked) { tkSay('Dobro, čitat ću ti objašnjenja.', true); if (!tkVoice()) setTimeout(() => { if (!tkVoice()) toast('Na ovom uređaju nema hrvatskog glasa, pa izgovor može biti čudan.'); }, 800); } else tkStop(); };\n    $('#setSkip').onchange =")
rep("    c.innerHTML = coachHtml();\n    bindCoach(c);\n    renderBar($('#trBar')","""    c.innerHTML = coachHtml();
    bindCoach(c);
    const kk = $('.c-body.why .kicker, .c-body.plan .kicker', c), kt = $('.c-body .c-txt p', c);
    if (kk && kt && window.speechSynthesis) {
      kk.insertAdjacentHTML('beforeend', '<button type="button" class="tk-b" aria-label="Pročitaj naglas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg></button>');
      $('.tk-b', kk).onclick = () => tkSay(kt.textContent, true);
      tkSay(kt.textContent);
    }
    renderBar($('#trBar')""")
# napredak: samo započeta otvaranja, ostala na klik
rep("    const opRows = OPENINGS.map((op) =>","    const opSt = OPENINGS.filter((op) => opStats(op).learned || op.lines.some((l) => save.prog[l.id])), opAll = OPENINGS.length - opSt.length;\n    const opRow = (op) =>")
rep('''<span class="st-go">▶</span></a>'; }).join('');\n''','''<span class="st-go">▶</span></a>'; };\n    const opRows = (opSt.length ? opSt.map(opRow).join('') : '<p class="muted">Još nisi počeo nijedno otvaranje. <a href="#izbor">Nađi svoje otvaranje ▶</a></p>') + (opAll ? '<button class="btn op-more" type="button" data-opall>Prikaži i ostala (' + opAll + ')</button>' : '');\n''')
rep("    const cb = $('[data-code]', $('#stBody'));","    const oa = $('[data-opall]', $('#stBody')); if (oa) oa.onclick = () => { oa.outerHTML = OPENINGS.filter((o) => opSt.indexOf(o) < 0).map(opRow).join(''); };\n    const cb = $('[data-code]', $('#stBody'));")
rep("'</p></div></div>').join('') + '</div>', 'ideas');","'</p></div></div>').join('') + '</div>' + opTools(op), 'ideas');\n    $$('a', $('#sheetIn')).forEach((x) => { x.onclick = () => closeSheet(true); });")
rep("['test', 'Znam koliko vrijedim', 'Napravi test razine.', 'bK', () => !!save.test]","['test', 'Znam koliko vrijedim', 'Napravi test razine.', 'bK', () => !!save.test],\n    ['slv1', 'Učenik velikana', 'Odigraj jednu slavnu partiju.', 'wQ', () => Object.keys(save.slv || {}).length >= 1],\n    ['slvall', 'Čuvar povijesti', 'Odigraj sve slavne partije.', 'bQ', () => Object.keys(save.slv || {}).length >= SLV.length],\n    ['slv90', 'Oko velemajstora', 'Pogodi barem 90% poteza u slavnoj partiji.', 'wK', () => Object.values(save.slv || {}).some((v) => v >= 90)],\n    ['bz15', 'Brzi prsti', 'Pogodi 15 poteza u Brzoj probi.', 'bN', () => Object.values(save.bz || {}).some((v) => v >= 15)],\n    ['rep3', 'Cijeli repertoar', 'Odaberi otvaranje za bijele i dva za crne.', 'wR', () => REP_SLOTS.every((x) => repOf(x[0]))],\n    ['var100', 'Enciklopedija', 'Nauči 100 varijanti.', 'bK', () => cntLearned() >= 100],\n    ['zad200', 'Taktička mašina', 'Riješi 200 zadataka.', 'bR', () => cntSolved() >= 200],\n    ['niz30', 'Mjesec dana', 'Vježbaj trideset dana zaredom.', 'wK', () => streakDays() >= 30]")
i=s.index('    const navOf = {'); j=s.index("[v] || '';",i); s=s[:j]+"[v] || '', pxN = PX_NAV[h.split('/')[0]];"+s[j+len("[v] || '';"):]
rep("=== '#' + navOf)","=== '#' + (pxN !== undefined ? pxN : navOf))")
# teorija: potez koji postoji samo kao rjeđi (generirani) odgovor u repertoaru druge boje nije teorija za tebe
rep("        e.w[op.side] += v;\n","        e.w[op.side] += v; if (!l.gen) e.mn = 1;\n")
rep("        const e = N[S[i]];\n        if (!e) {","        const e0 = N[S[i]], me0 = s.turn === r.s, own0 = me0 && e0 && !e0.w[r.s] && !e0.mn && Object.keys(N).some((q) => N[q].w[r.s] > 0), e = own0 ? null : e0;\n        if (!e) {")
open(R+'index.html','w',encoding='utf-8').write(s)
