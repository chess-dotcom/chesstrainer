  // =========================================================
  // Dodaci: tražilica, istraživač, izbor otvaranja, slavne partije, brza proba, priprema za protivnika
  // =========================================================
  const PX = { istrazi: () => ixOpen(), izbor: () => izOpen(), protivnik: () => opOpen(), slavne: () => slOpen(), blitz: () => bzOpen(), alati: () => alOpen() };
  const PX_T = { tk: 0, tm: 0 };
  const PX_NAV = { istrazi: 'otvaranja', izbor: 'otvaranja', blitz: 'otvaranja', slavne: 'igraj', protivnik: 'igraj', alati: '' };
  const pxHere = (id) => view === 'analysis' && (HASH || '').replace('#', '').split('/')[0] === id;
  const pxHead = (t, p) => '<div class="page-h"><h1>' + t + '</h1><p>' + p + '</p></div>';
  function pxFrame(back, label, html) {
    PX_T.tk++; clearInterval(PX_T.tm);
    $('#anBack').setAttribute('href', back); $('#anBack').innerHTML = '&larr; ' + label; $('#anTitle').innerHTML = '';
    $('#anBody').innerHTML = html;
  }
  const pxNorm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const pxNum = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);
  const PX_TOOLS = [
    ['#istrazi', 'Istraživač otvaranja', 'Igraj poteze i vidi kamo vode', 'istrazivac explorer potezi stablo', '#0e7490', 'wB'],
    ['#izbor', 'Nađi svoje otvaranje', 'Pet pitanja i imaš cijeli repertoar', 'izbor kviz koje otvaranje preporuka', '#b45309', 'wK'],
    ['#slavne', 'Slavne partije', 'Pogodi poteze velikana', 'slavne partije kasparov fischer morphy', '#7c3aed', 'wQ'],
    ['#blitz', 'Brza proba', 'Koliko poteza znaš u 90 sekundi?', 'blitz brzo minuta test', '#be123c', 'wN'],
    ['#protivnik', 'Priprema za protivnika', 'Što igra i gdje je slab (chess.com)', 'protivnik priprema chess.com', '#15803d', 'wR'],
    ['#zadaci', 'Zadaci', 'Taktika i završnice', 'taktika puzzle zadaci', '#3a46d1', 'wQ'],
    ['#igraj', 'Igraj protiv bota', '21 protivnik', 'igraj bot racunalo', '#15803d', 'wK'],
    ['#vjezbe', 'Vježbe', 'Škola, završnice, naslijepo', 'vjezbe skola zavrsnice naslijepo koordinate', '#7c3aed', 'wB'],
    ['#kviz', 'Kviz otvaranja', 'Pogodi ime ili potez', 'kviz imena', '#a16207', 'wP'],
    ['#ponovi', 'Ponavljanje', 'Varijante koje čekaju', 'ponavljanje danas', '#0f766e', 'wR'],
    ['#chesscom', 'Chess.com partije', 'Poveži račun i analiziraj', 'chess.com partije analiza', '#4d7c0f', 'wN'],
    ['#teorija', 'Gdje izlaziš iz teorije', 'Iz tvojih chess.com partija', 'teorija izlazak', '#0369a1', 'wP'],
    ['#analiza', 'Moje partije', 'Analiza odigranih partija', 'moje partije analiza', '#475569', 'wK'],
    ['#napredak', 'Napredak', 'Grafovi i postignuća', 'napredak statistika postignuca', '#475569', 'wP']
  ];
  const pxCard = (t) => '<a class="px-tool" href="' + t[0] + '" style="--tc:' + t[4] + '"><span class="px-ti">' + PIECE_SVG[t[5]] + '</span><span><b>' + t[1] + '</b><small>' + t[2] + '</small></span></a>';
  function alOpen() { pxFrame('#pocetna', 'Početna', '<div class="px">' + pxHead('Svi alati', 'Sve što trener zna, na jednom mjestu.') + '<div class="px-tools">' + PX_TOOLS.map(pxCard).join('') + '</div></div>'); }

  // ---- tražilica
  function searchOpen() {
    openSheet('<div class="sh-h"><span class="kchip" style="--sc:#3a46d1">Traži</span><b>Što tražiš?</b><button class="icon-btn sh-x" data-close aria-label="Zatvori">✕</button></div>' +
      '<label class="ll-q"><span class="sr-only">Traži</span><input id="pxQ" type="search" autocomplete="off" placeholder="Otvaranje, varijanta, potezi ili alat"></label><div id="pxR" class="px-res"></div>', 'lines');
    $$('[data-close]', $('#sheetIn')).forEach((x) => { x.onclick = () => closeSheet(); });
    const inp = $('#pxQ'), box = $('#pxR');
    const row = (h, k, b, s) => '<a class="px-r" href="' + h + '"><span class="px-rk">' + k + '</span><span><b>' + esc(b) + '</b><small>' + esc(s) + '</small></span></a>';
    const run = () => {
      const q = pxNorm(inp.value).trim(), w = q.split(/\s+/).filter(Boolean), has = (t) => w.every((x) => t.indexOf(x) >= 0);
      let h = '';
      if (!q) h = '<p class="muted small">Primjeri: <b>berlin</b>, <b>1.e4 c5 2.Nc3</b>, <b>slavne</b>, <b>gambit</b>.</p>' + PX_TOOLS.slice(0, 5).map((t) => row(t[0], 'Alat', t[1], t[2])).join('');
      else {
        const ops = OPENINGS.filter((o) => has(pxNorm([o.name, o.full, o.moves, o.id, (opStyle(o)[0] || []).join(' ')].join(' ')))).sort(opSort).slice(0, 8);
        const tl = PX_TOOLS.filter((t) => has(pxNorm(t[1] + ' ' + t[2] + ' ' + t[3])));
        const mv = w.map((x) => x.replace(/^\d+\.+/, '')).filter(Boolean).join(' '), isMv = /^\d|^[a-h][1-8]/.test(q);
        const ls = [];
        if (q.length > 1) for (const l of ALL_LINES) { if (isMv ? pxNorm(l.sans.join(' ')).indexOf(mv) === 0 : has(pxNorm(l.name))) { ls.push(l); if (ls.length > 400) break; } }
        ls.sort((a, b) => (a.gen ? 1 : 0) - (b.gen ? 1 : 0));
        h = ops.map((o) => row('#' + o.id, o.side === 'w' ? 'Bijeli' : 'Crni', o.full, o.moves)).join('') + tl.slice(0, 4).map((t) => row(t[0], 'Alat', t[1], t[2])).join('') +
          ls.slice(0, 12).map((l) => row(llHref(l.op, l), 'Linija', l.name, l.op.name)).join('') || '<p class="ll-none">Nema rezultata. Probaj engleski naziv ili prve poteze.</p>';
        if (ls.length > 12) h += '<p class="muted small">Još ' + (ls.length > 400 ? 'puno' : ls.length - 12) + ' linija. Upiši precizniji pojam.</p>';
      }
      box.innerHTML = h;
      $$('a', box).forEach((a) => { a.onclick = () => closeSheet(true); });
    };
    inp.oninput = run; run(); setTimeout(() => inp.focus(), 60);
  }

  // ---- stranica otvaranja: filtri i favoriti
  const OF = { side: '', lvl: '', tag: '', q: '', only: '' };
  const isFav = (id) => !!(save.fav && save.fav[id]);
  function togFav(id) { save.fav = save.fav || {}; if (save.fav[id]) delete save.fav[id]; else save.fav[id] = 1; persist(); }
  const favBtn = (id) => '<button class="of-fav' + (isFav(id) ? ' on' : '') + '" type="button" data-fav="' + id + '" aria-pressed="' + isFav(id) + '" aria-label="Favorit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z"/></svg></button>';
  function ofList() {
    const q = pxNorm(OF.q).trim();
    return OPENINGS.filter((o) => {
      const lv = opLvl(o)[0], st = OF.only === 'uc' ? opStats(o) : null;
      return (!OF.side || o.side === OF.side) && (!OF.lvl || (OF.lvl === '1' ? lv <= 900 : OF.lvl === '2' ? lv >= 1000 && lv <= 1300 : lv >= 1400)) &&
        (!OF.tag || opStyle(o)[0].indexOf(OF.tag) >= 0) && (OF.only !== 'fav' || isFav(o.id)) && (!st || (st.learned > 0 || o.lines.some((l) => save.prog[l.id]))) &&
        (!q || q.split(/\s+/).every((w) => pxNorm([o.name, o.full, o.moves, opStyle(o)[0].join(' ')].join(' ')).indexOf(w) >= 0));
    }).sort(opSort);
  }
  function ofPaint() {
    const box = $('#ofBody'); if (!box) return;
    const L = ofList();
    const sec = (side, t, sub) => { const x = L.filter((o) => o.side === side); return x.length ? '<section class="osec"><div class="sec-h"><span class="sking ' + side + '">' + PIECE_SVG[side + 'K'] + '</span><div><h2>' + t + ' <em class="of-n">' + x.length + '</em></h2><p>' + sub + '</p></div></div><div class="ogrid">' + x.map(opCard).join('') + '</div></section>' : ''; };
    box.innerHTML = L.length ? sec('w', 'Za bijele', 'Poredano po najvišem Elu, od najvećeg do najmanjeg.') + sec('b', 'Za crne', 'Obrane, poredane isto po Elu.') : '<p class="ll-none">Nijedno otvaranje ne odgovara filtrima. <button class="linkbtn" type="button" data-ofx>Poništi filtre</button></p>';
    $$('[data-fav]', box).forEach((b) => { b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); togFav(b.dataset.fav); b.classList.toggle('on', isFav(b.dataset.fav)); b.setAttribute('aria-pressed', isFav(b.dataset.fav)); toast(isFav(b.dataset.fav) ? 'Dodano u favorite.' : 'Maknuto iz favorita.'); if (OF.only === 'fav') ofPaint(); }; });
    const x = $('[data-ofx]', box); if (x) x.onclick = () => { Object.assign(OF, { side: '', lvl: '', tag: '', q: '', only: '' }); renderOpenings(); };
  }
  function renderOpenings() {
    const tags = {}; OPENINGS.forEach((o) => opStyle(o)[0].forEach((t) => { tags[t] = (tags[t] || 0) + 1; }));
    const ch = (k, v, t) => '<button type="button" class="of-c' + (OF[k] === v ? ' on' : '') + '" data-ofk="' + k + '" data-ofv="' + v + '" aria-pressed="' + (OF[k] === v) + '">' + t + '</button>';
    $('#opList').innerHTML = repStrip() +
      '<div class="px-two"><a class="px-tool" href="#izbor" style="--tc:#b45309"><span class="px-ti">' + PIECE_SVG.wK + '</span><span><b>Nađi svoje otvaranje</b><small>Pet pitanja i imaš repertoar</small></span></a><a class="px-tool" href="#istrazi" style="--tc:#0e7490"><span class="px-ti">' + PIECE_SVG.wB + '</span><span><b>Istraživač</b><small>Igraj poteze i vidi kamo vode</small></span></a><a class="px-tool" href="#kviz" style="--tc:#7c3aed"><span class="px-ti">' + PIECE_SVG.wP + '</span><span><b>Kviz otvaranja</b><small>Pogodi ime ili potez</small></span></a><a class="px-tool" href="#blitz" style="--tc:#be123c"><span class="px-ti">' + PIECE_SVG.wN + '</span><span><b>Brza proba</b><small>90 sekundi, što više poteza</small></span></a></div>' +
      '<div class="of"><input id="ofQ" type="search" autocomplete="off" placeholder="Traži otvaranje ili poteze" aria-label="Traži otvaranje" value="' + esc(OF.q) + '">' +
      '<div class="of-r">' + ch('side', 'w', 'Bijeli') + ch('side', 'b', 'Crni') + '<i></i>' + ch('lvl', '1', 'Do 900 Elo') + ch('lvl', '2', '1000–1300') + ch('lvl', '3', '1400+') + '<i></i>' + ch('only', 'fav', '★ Favoriti') + ch('only', 'uc', 'Učim') + '<button type="button" class="of-c" data-rnd>Iznenadi me</button></div>' +
      '<div class="of-r">' + Object.keys(tags).sort((a, b) => tags[b] - tags[a]).map((t) => ch('tag', t, t)).join('') + '</div></div>' +
      '<p class="muted small lvl-n">Raspon Elo je za chess.com i samo je orijentacija: spojio sam preporuke trenera i statistiku partija. „2400+“ znači da vrijedi i na najvišoj razini. Ako ti se neko otvaranje sviđa, slobodno ga igraj i ranije.</p><div id="ofBody" class="of-body"></div>';
    $$('[data-rep]', $('#opList')).forEach((b) => { b.onclick = openRepSheet; });
    $$('[data-ofk]', $('#opList')).forEach((b) => { b.onclick = () => { const k = b.dataset.ofk; OF[k] = OF[k] === b.dataset.ofv ? '' : b.dataset.ofv; $$('[data-ofk="' + k + '"]', $('#opList')).forEach((x) => { const on = OF[k] === x.dataset.ofv; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); ofPaint(); }; });
    $('[data-rnd]', $('#opList')).onclick = () => { const L = ofList(); if (L.length) go('#' + L[Math.floor(Math.random() * L.length)].id); };
    $('#ofQ').oninput = (e) => { OF.q = e.target.value; ofPaint(); };
    ofPaint();
  }

  // ---- istraživač
  const IX = { S: [], flip: false, t: 0 };
  function ixOpen() {
    const arg = (() => { try { return decodeURIComponent(HASH || '').split('/')[1]; } catch (e) { return ''; } })();
    if (arg) { IX.S = []; let s = parseFen(START_FEN); for (const x of arg.split('_')) { const m = parseSan(s, x); if (!m) break; IX.S.push(sanOf(s, m, legalMoves(s))); s = apply(s, m); } }
    pxFrame('#otvaranja', 'Otvaranja', '<div class="px">' + pxHead('Istraživač otvaranja', 'Pomakni figuru ili dodirni potez. Vidiš koje linije trenera vode dalje i što kaže računalo.') +
      '<div class="an"><div class="an-l"><div class="an-bdw"><div id="ixBoard"></div></div><div class="ix-ctl"><button class="btn" data-ix="0" aria-label="Početak">⏮</button><button class="btn" data-ix="-1" aria-label="Natrag">◀ Natrag</button><button class="btn" data-ix="f">Okreni</button></div></div>' +
      '<div class="an-r"><div class="ix-nm" id="ixNm"></div><div class="ix-mv mono" id="ixMv"></div><div class="ix-ev" id="ixEv"></div><div id="ixL"></div></div></div></div>');
    Board.mount($('#ixBoard'));
    $$('[data-ix]', $('#anBody')).forEach((b) => { b.onclick = () => { const k = b.dataset.ix; if (k === 'f') { IX.flip = !IX.flip; Board.set({ flipped: IX.flip }); return; } if (k === '0') IX.S = []; else IX.S.pop(); ixPaint(); }; });
    ixPaint();
  }
  async function ixPaint(anim) {
    const tk = PX_T.tk, my = ++IX.t;
    let s = parseFen(START_FEN), last = null, prev = s;
    for (const x of IX.S) { last = parseSan(s, x); prev = s; s = apply(s, last); }
    Board.set({ pos: s, flipped: IX.flip, last, sel: null, targets: [], marks: {}, good: -1, bad: -1, arrows: [], live: true, onMove: (mv, dr) => { IX.S.push(sanOf(s, mv, legalMoves(s))); ixPaint(dr ? 2 : 1); return true; } });
    if (anim && last) { Board.animate(last.from, last.to, anim === 2); moveSound(prev, last, true); }
    const add = (x) => { IX.S.push(x); ixPaint(1); };
    $('#ixMv').innerHTML = IX.S.length ? IX.S.map((x, i) => (i % 2 ? '' : '<i>' + (i / 2 + 1) + '.</i>') + '<button type="button" data-ply="' + i + '">' + esc(x) + '</button>').join('') : '<span class="muted">Početna pozicija</span>';
    $$('[data-ply]', $('#ixMv')).forEach((b) => { b.onclick = () => { IX.S.length = +b.dataset.ply + 1; ixPaint(); }; });
    // brzo: linije s istim početkom; tek ako ih nema, traži se ista pozicija drugim redoslijedom
    const pf = IX.S.map(strip), nn = pf.length;
    let N = {};
    for (const l of ALL_LINES) {
      if (l.n <= nn) continue;
      let k = 0; while (k < nn && strip(l.sans[k]) === pf[k]) k++;
      if (k < nn) continue;
      const m = strip(l.sans[nn]), sd = l.op.side, e = (N[m] = N[m] || { w: { w: 0, b: 0 }, l: { w: null, b: null } });
      e.w[sd] += l.gen ? 1 : 6; if (!e.l[sd] || (!l.gen && e.l[sd][1].gen)) e.l[sd] = [l.op, l];
    }
    if (!Object.keys(N).length) {
      if (!TH.ix) $('#ixL').innerHTML = '<p class="muted">Tražim istu poziciju drugim redoslijedom…</p>';
      const ix = TH.ix || await thIndex(TH.tk);
      if (tk !== PX_T.tk || my !== IX.t || !ix) return;
      N = ix.get(thKey(s)) || {};
    }
    const ms = Object.keys(N).map((m) => ({ m, w: N[m].w.w + N[m].w.b, l: N[m].l.w || N[m].l.b, two: N[m].l.w && N[m].l.b && N[m].l.w[0] !== N[m].l.b[0] ? N[m].l.b[0] : null })).sort((a, b) => b.w - a.w), sum = ms.reduce((a, x) => a + x.w, 0) || 1;
    // ime: otvaranje kojem pozicija pripada
    const pre = IX.S.map(strip).join(' '), inOp = OPENINGS.filter((o) => { const st = LINES[o.stem]; return st && (pre + ' ').indexOf(st.sans.slice(0, st.n).map(strip).join(' ') + ' ') === 0; }).sort((a, b) => LINES[b.stem].n - LINES[a.stem].n);
    $('#ixNm').innerHTML = inOp.length ? '<a href="#' + inOp[0].id + '"><span class="tking">' + PIECE_SVG[inOp[0].king] + '</span><span><small>Ovo je</small><b>' + esc(inOp[0].full) + '</b></span><em>Mapa ▶</em></a>' : '<p class="muted small">' + (IX.S.length ? (ms.length ? 'Još si na putu prema više otvaranja.' : 'Ove pozicije nema u linijama trenera.') : 'Odaberi prvi potez.') + '</p>';
    $('#ixL').innerHTML = ms.length ? '<div class="ix-l">' + ms.slice(0, 14).map((x) => '<button type="button" class="ix-m" data-m="' + esc(x.m) + '"><b class="mono">' + esc(plyLabel(IX.S.length, x.m)) + '</b><span class="ix-b"><i style="width:' + Math.max(3, Math.round(x.w / sum * 100)) + '%"></i></span><small>' + (x.l ? esc(x.l[0].name) + (x.two ? ', ' + esc(x.two.name) : '') : '') + '</small></button>').join('') + '</div><p class="muted small">Duljina crte pokazuje koliko linija u treneru ide tim potezom.</p>' : '<p class="muted">Kraj linija iz trenera. Možeš igrati dalje, a računalo ocjenjuje poziciju.</p>';
    $$('[data-m]', $('#ixL')).forEach((b) => { b.onclick = () => { const m = parseSan(s, b.dataset.m); if (m) add(sanOf(s, m, legalMoves(s))); }; });
    const ev = $('#ixEv');
    if (!legalMoves(s).length) { ev.innerHTML = '<b>' + (inCheck(s) ? 'Mat' : 'Pat') + '</b>'; return; }
    ev.innerHTML = '<span class="muted small">Računalo razmišlja…</span>';
    const r = await evalPosA(s, 350, true, true);
    if (tk !== PX_T.tk || my !== IX.t || !r) return;
    const e = eCp(r.e), wp = winP(e);
    ev.innerHTML = '<span class="ix-bar"><i style="width:' + wp.toFixed(0) + '%"></i></span><span><b>' + (Math.abs(e) >= 900 ? (e > 0 ? 'Bijeli dobiva' : 'Crni dobiva') : (e > 0 ? '+' : '') + (e / 100).toFixed(1).replace('.', ',')) + '</b>' + (r.b ? ' · najbolje ' + esc(plyLabel(IX.S.length, r.b)) : '') + '</span>';
  }

  // ---- izbor otvaranja
  const IZ_Q = [
    ['elo', 'Koliki ti je rejting?', [['700', 'Do 900', 'Tek učim ili igram kratko'], ['1100', '900 do 1300', 'Znam osnove i taktiku'], ['1500', '1300 do 1700', 'Igram redovito'], ['1900', 'Više od 1700', 'Želim ozbiljnu teoriju']]],
    ['st', 'Kakvu igru voliš?', [['A', 'Napad', 'Žrtve, juriš i lov na kralja'], ['S', 'Strategija', 'Planovi i sitne prednosti'], ['C', 'Sigurnost', 'Čvrsto, bez rizika'], ['P', 'Protunapad', 'Pustim ga pa ga kaznim']]],
    ['te', 'Koliko želiš učiti napamet?', [['1', 'Što manje', 'Ista postava, malo linija'], ['2', 'Nešto', 'Nekoliko glavnih linija'], ['3', 'Puno', 'Teorija mi nije problem']]],
    ['ga', 'Bi li žrtvovao pješaka za napad?', [['1', 'Naravno', 'Volim gambite'], ['0', 'Radije ne', 'Pješak je pješak']]],
    ['fm', 'Što ti je važnije?', [['1', 'Da protivnik ne poznaje otvaranje', 'Rjeđe, iznenađenje'], ['0', 'Da je otvaranje provjereno', 'Klasično i poznato']]]
  ];
  const IZ_RARE = { ponziani: 1, danski: 1, jobava: 1, grandprix: 1, bdg: 1, bird: 1, larsen: 1, trompowsky: 1, budimpesta: 1, moderna: 1, aljehin: 1, benko: 1, evans: 1, lovcevo: 1, torre: 1, colle: 1, 'smith-morra': 1, philidor: 1, 'kraljev-gambit': 1 };
  const IZ_TAG = { A: { 'Napadačko': 3, 'Agresivno': 3, 'Oštro': 2, 'Gambit': 1 }, S: { 'Strateško': 3, 'Pozicijsko': 3, 'Elastično': 2, 'Klasično': 1 }, C: { 'Čvrsto': 3, 'Jednostavno': 2, 'Obrambeno': 2, 'Pozicijsko': 1, 'Klasično': 1 }, P: { 'Protunapadačko': 4, 'Elastično': 1, 'Oštro': 1 } };
  const IZ = { a: {}, i: 0 };
  function izScore(o, a) {
    const lv = opLvl(o), elo = +a.elo, tg = opStyle(o)[0];
    let s = 0;
    if (elo < lv[0]) s -= (lv[0] - elo) / 90; if (elo > lv[2 + 1]) s -= (elo - lv[3]) / 90;
    s -= Math.abs(elo - (lv[0] + 300)) / 700;
    tg.forEach((t) => { s += IZ_TAG[a.st][t] || 0; });
    s += a.te === '1' ? (lv[0] <= 900 ? 2 : lv[0] >= 1400 ? -3 : 0) + (tg.indexOf('Jednostavno') >= 0 ? 1.5 : 0) : a.te === '3' ? (lv[0] >= 1400 ? 2 : 0) : 0;
    if (tg.indexOf('Gambit') >= 0) s += a.ga === '1' ? 2.5 : -5;
    s += a.fm === '1' ? (IZ_RARE[o.id] ? 2.5 : 0) : (IZ_RARE[o.id] ? -2.5 : 0.5);
    return s;
  }
  function izOpen() { IZ.a = {}; IZ.i = 0; pxFrame('#otvaranja', 'Otvaranja', '<div class="px px-n">' + pxHead('Nađi svoje otvaranje', 'Odgovori na pet pitanja pa ću ti složiti repertoar za bijele i crne.') + '<div id="izB"></div></div>'); izPaint(); }
  function izPaint() {
    const box = $('#izB'); if (!box) return;
    if (IZ.i < IZ_Q.length) {
      const q = IZ_Q[IZ.i];
      box.innerHTML = '<div class="iz"><div class="iz-p">' + IZ_Q.map((x, i) => '<i class="' + (i < IZ.i ? 'ok' : i === IZ.i ? 'cur' : '') + '"></i>').join('') + '</div><h2>' + q[1] + '</h2><div class="iz-o">' + q[2].map((o) => '<button type="button" data-v="' + o[0] + '"><b>' + o[1] + '</b><small>' + o[2] + '</small></button>').join('') + '</div>' + (IZ.i ? '<button class="linkbtn" type="button" data-b>Natrag</button>' : '') + '</div>';
      $$('[data-v]', box).forEach((b) => { b.onclick = () => { IZ.a[q[0]] = b.dataset.v; IZ.i++; sound('move'); izPaint(); }; });
      const bk = $('[data-b]', box); if (bk) bk.onclick = () => { IZ.i--; izPaint(); };
      return;
    }
    // slot -> tri prijedloga
    const top = REP_SLOTS.map(([k, name, f]) => [k, name, OPENINGS.filter(f).map((o) => [izScore(o, IZ.a), o]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1])]);
    box.innerHTML = '<div class="iz">' + mascotHtml('Ovo ti najviše odgovara. Prvo je moj izbor, a dva su rezerva.') + top.map(([k, name, L]) => '<h3 class="iz-h">' + name + '</h3>' + L.map((o, i) => '<div class="iz-r' + (i ? '' : ' best') + '"><span class="iz-m">' + lineMini(LINES[o.hero]) + '</span><span class="iz-t"><a href="#' + o.id + '"><b>' + esc(o.full) + '</b></a><small>' + opRange(o) + ' Elo · ' + opStyle(o)[0].join(', ') + '</small></span><button type="button" class="btn' + (i ? '' : ' pri') + '" data-k="' + k + '" data-o="' + o.id + '">Odaberi</button></div>').join('')).join('') +
      '<div class="iz-a"><button type="button" class="btn big gold" data-all>Uzmi sva tri prva izbora ▶</button><button type="button" class="linkbtn" data-re>Ponovi pitanja</button></div></div>';
    const put = (k, o) => { save.rep = save.rep || {}; save.rep[k] = o; save.plan = null; };
    const mark = () => $$('[data-k]', box).forEach((b) => { const on = save.rep && save.rep[b.dataset.k] === b.dataset.o; b.textContent = on ? '✓ U repertoaru' : 'Odaberi'; b.classList.toggle('on', !!on); });
    $$('[data-k]', box).forEach((b) => { b.onclick = () => { put(b.dataset.k, b.dataset.o); persist(); mark(); }; });
    $('[data-all]', box).onclick = () => { top.forEach((t) => put(t[0], t[2][0].id)); persist(); toast('Repertoar je spremljen. Dnevni plan sada koristi ta otvaranja.'); go('#pocetna'); };
    $('[data-re]', box).onclick = () => { IZ.i = 0; IZ.a = {}; izPaint(); };
    mark();
  }

  // ---- slavne partije
  /*SLV*/
  const SL = {};
  function slOpen() {
    const id = (HASH || '').split('/')[1], g = SLV.find((x) => x.id === id);
    if (g) { slPlay(g); return; }
    const done = SLV.filter((x) => save.slv && save.slv[x.id]).length;
    pxFrame('#pocetna', 'Početna', '<div class="px">' + pxHead('Slavne partije', 'Igraj na mjestu velikana: pogodi svaki njihov potez. Dva pokušaja, a zatim ti pokažem što su odigrali.') +
      '<p class="muted small">Odigrano ' + done + ' od ' + SLV.length + '.</p><div class="sl-g">' + SLV.map((x) => {
        let s = parseFen(START_FEN), m = null; const S = x.mv.split(' '), cut = Math.min(S.length, x.f + 6); for (let i = 0; i < cut; i++) { m = parseSan(s, S[i]); s = apply(s, m); }
        const r = save.slv && save.slv[x.id];
        return '<a class="sl-c" href="#slavne/' + x.id + '"><span class="sl-m">' + miniSvg(s, x.s === 'b', m) + '</span><span class="sl-t"><small>' + x.y + '. · ' + x.lvl + '</small><b>' + x.t + '</b><span>' + esc(x.w) + ' – ' + esc(x.b) + '</span>' + (r ? '<em>Rekord ' + r + '%</em>' : '') + '</span></a>'; }).join('') + '</div></div>');
  }
  function slPlay(g) {
    const S = g.mv.split(' '), P = [parseFen(START_FEN)], M = [];
    for (const x of S) { const s = P[P.length - 1], m = parseSan(s, x); M.push(m); P.push(apply(s, m)); }
    Object.assign(SL, { g, S, P, M, i: 0, tr: 0, pts: 0, max: 0, st: 'intro', note: '' });
    pxFrame('#slavne', 'Slavne partije', '<div class="px"><div class="an"><div class="an-l"><div class="an-bdw"><div id="slBoard"></div></div></div><div class="an-r"><div class="sl-h"><small>' + g.p + ', ' + g.y + '.</small><h1>' + g.t + '</h1><p>' + esc(g.w) + ' – ' + esc(g.b) + '</p></div><div class="sl-s" id="slS"></div><div class="sl-n" id="slN" aria-live="polite"></div><div class="ix-mv mono" id="slMv"></div><div class="iz-a" id="slA"></div></div></div></div>');
    Board.mount($('#slBoard'));
    Board.set({ pos: P[0], flipped: g.s === 'b', last: null, sel: null, targets: [], marks: {}, good: -1, bad: -1, arrows: [], live: false, onMove: null });
    slPaint(); 
  }
  const slMine = () => (SL.i % 2 === 0) === (SL.g.s === 'w');
  function slStep(dr) {
    const m = SL.M[SL.i]; SL.i++; SL.tr = 0;
    Board.set({ pos: SL.P[SL.i], last: m, sel: null, targets: [], good: -1, bad: -1, arrows: [], live: false });
    Board.animate(m.from, m.to, dr); moveSound(SL.P[SL.i - 1], m, !dr);
  }
  async function slAuto() {
    const tk = PX_T.tk;
    while (SL.i < SL.S.length && (SL.i < SL.g.f || !slMine())) { await new Promise((r) => setTimeout(r, SL.i < SL.g.f ? 420 : 620)); if (tk !== PX_T.tk) return; slStep(false); slPaint(); }
    if (SL.i >= SL.S.length) { slEnd(); return; }
    SL.st = 'you'; Board.set({ live: true, onMove: slMove }); slPaint();
  }
  function slMove(mv, dr) {
    const m = SL.M[SL.i], ok = mv.from === m.from && mv.to === m.to, alt = !ok && (() => { const n = apply(SL.P[SL.i], mv); return inCheck(n) && !legalMoves(n).length; })();
    if (!ok && !alt) {
      SL.tr++; Board.shake(); sound('bad');
      if (SL.tr >= 2) { SL.note = '<b>Odigrano je ' + esc(plyLabel(SL.i, SL.S[SL.i])) + '.</b> ' + esc(SL.g.k[SL.i] || ''); slNext(false, 0); }
      else { SL.note = 'To je moguće, ali u partiji je odigrano nešto drugo. <b>Još jedan pokušaj!</b> Savjet: miče se ' + { p: 'pješak', n: 'konj', b: 'lovac', r: 'top', q: 'dama', k: 'kralj' }[m.piece.toLowerCase()] + '.'; slPaint(); }
      return false;
    }
    if (alt) { SL.note = '<b>I to je mat!</b> U partiji je odigrano ' + esc(plyLabel(SL.i, SL.S[SL.i])) + '.'; }
    else SL.note = '<b>' + (SL.tr ? 'Tako je!' : 'Odlično, iz prve!') + '</b> ' + esc(SL.g.k[SL.i] || '');
    sound('good'); slNext(dr && ok, SL.tr ? 1 : 2);
    return true;
  }
  function slNext(dr, p) { SL.pts += p; SL.max += 2; SL.st = 'auto'; slStep(dr); slPaint(); slAuto(); }
  function slEnd() {
    SL.st = 'end'; const pc = SL.max ? Math.round(SL.pts / SL.max * 100) : 0, old = (save.slv && save.slv[SL.g.id]) || 0;
    save.slv = save.slv || {}; if (!old) { gainXP(20); bumpDay(); } save.slv[SL.g.id] = Math.max(old, pc, 1); persist();
    if (pc >= 60) { Board.confetti(50); sound('win'); }
    slPaint();
  }
  function slPaint() {
    const g = SL.g, a = $('#slA'); if (!a) return;
    $('#slS').innerHTML = '<span><b>' + SL.pts + '</b> / ' + SL.max + ' bodova</span><span class="bar"><i style="width:' + Math.round(SL.i / SL.S.length * 100) + '%"></i></span>';
    $('#slMv').innerHTML = SL.S.slice(0, SL.i).map((x, i) => (i % 2 ? '' : '<i>' + (i / 2 + 1) + '.</i>') + '<span>' + esc(x) + '</span>').join(''); $('#slMv').scrollTop = 1e4;
    const pc = SL.max ? Math.round(SL.pts / SL.max * 100) : 0;
    $('#slN').innerHTML = SL.st === 'intro' ? esc(g.txt) + ' <b>Igraš ' + (g.s === 'w' ? 'bijelima' : 'crnima') + '.</b>' : SL.st === 'end' ? '<b>Kraj! Pogodio si ' + pc + '%.</b> ' + (pc >= 80 ? 'Igraš kao velemajstor.' : pc >= 50 ? 'Jako dobro za ovakvu partiju.' : 'Teška partija. Probaj opet, bit će lakše.') + (SL.note ? '<br>' + SL.note : '') : (SL.note || 'Gledaj početak…') + (SL.st === 'you' ? '<br><span class="sl-y">Tvoj potez: ' + (Math.floor(SL.i / 2) + 1) + (SL.i % 2 ? '...' : '.') + '</span>' : '');
    a.innerHTML = SL.st === 'intro' ? '<button type="button" class="btn big gold" data-s="go">Kreni ▶</button>' : SL.st === 'end' ? '<button type="button" class="btn pri" data-s="re">Još jednom</button><a class="btn" href="#slavne">Druga partija</a>' + (OPS[g.op] ? '<a class="btn" href="#' + g.op + '">Uči: ' + esc(OPS[g.op].name) + '</a>' : '') : SL.st === 'you' ? '<button type="button" class="btn" data-s="show">Pokaži potez</button>' : '';
    $$('[data-s]', a).forEach((b) => { b.onclick = () => { const k = b.dataset.s; if (k === 'go') { SL.st = 'auto'; slPaint(); slAuto(); } else if (k === 're') slPlay(g); else { SL.note = '<b>Odigrano je ' + esc(plyLabel(SL.i, SL.S[SL.i])) + '.</b> ' + esc(g.k[SL.i] || ''); slNext(false, 0); } }; });
  }

  // ---- brza proba
  const BZ = {};
  const bzPools = () => {
    const rep = REP_SLOTS.map((s) => repOf(s[0])).filter(Boolean), L = ALL_LINES.filter(isLearned), man = (o) => o.lines.filter((l) => !l.gen && l.id !== o.stem);
    return [['rep', 'Moj repertoar', rep.length ? [].concat(...rep.map(man)) : []], ['nau', 'Naučeno', L], ['fav', 'Favoriti', [].concat(...OPENINGS.filter((o) => isFav(o.id)).map(man))], ['sve', 'Sva otvaranja', [].concat(...OPENINGS.map(man))]];
  };
  function bzOpen() {
    const P = bzPools();
    pxFrame('#otvaranja', 'Otvaranja', '<div class="px px-n">' + pxHead('Brza proba', 'Imaš 90 sekundi. Dobiješ poziciju iz otvaranja i odigraš teorijski potez. Greška oduzima 5 sekundi.') + '<div class="iz-o">' + P.map((p) => '<button type="button" data-p="' + p[0] + '"' + (p[2].length ? '' : ' disabled') + '><b>' + p[1] + '</b><small>' + (p[2].length ? pxNum(p[2].length, 'linija', 'linije', 'linija') : p[0] === 'rep' ? 'Najprije odaberi otvaranja' : p[0] === 'fav' ? 'Označi zvjezdicom' : 'Još nema') + (save.bz && save.bz[p[0]] ? ' · rekord ' + save.bz[p[0]] : '') + '</small></button>').join('') + '</div></div>');
    $$('[data-p]', $('#anBody')).forEach((b) => { b.onclick = () => bzStart(P.find((p) => p[0] === b.dataset.p)); });
  }
  function bzStart(p) {
    Object.assign(BZ, { p, end: Date.now() + 90000, ok: 0, bad: 0, no: 0, miss: [], lock: false });
    pxFrame('#blitz', 'Brza proba', '<div class="px"><div class="an"><div class="an-l"><div class="bz-t"><b id="bzT">90</b><span class="bar"><i id="bzB" style="width:100%"></i></span><span id="bzS">0</span></div><div class="an-bdw"><div id="bzBoard"></div></div></div><div class="an-r"><div class="sl-n" id="bzN" aria-live="polite"></div></div></div></div>');
    Board.mount($('#bzBoard'));
    const tk = PX_T.tk;
    PX_T.tm = setInterval(() => {
      if (tk !== PX_T.tk || !pxHere('blitz')) { clearInterval(PX_T.tm); return; }
      const l = Math.max(0, BZ.end - Date.now()); $('#bzT').textContent = Math.ceil(l / 1000); $('#bzB').style.width = l / 900 + '%';
      if (!l) { clearInterval(PX_T.tm); bzEnd(); }
    }, 200);
    bzNext();
  }
  function bzNext() {
    const L = BZ.p[2]; let l, c = [];
    for (let t = 0; t < 20 && !c.length; t++) {
      l = L[Math.floor(Math.random() * L.length)];
      const w = sideOf(l.op) === 'w' ? 0 : 1; c = [];
      for (let i = Math.max(2, LINES[l.op.stem].n - 1); i < l.n; i++) if (i % 2 === w) c.push(i);
    }
    if (!c.length) { bzEnd(); return; }
    const i = c[Math.floor(Math.random() * c.length)], pre = l.sans.slice(0, i).map(strip).join(' ');
    BZ.l = l; BZ.i = i; BZ.lock = false;
    BZ.good = new Set(l.op.lines.filter((x) => x.n > i && x.sans.slice(0, i).map(strip).join(' ') === pre).map((x) => strip(x.sans[i])));
    Board.set({ pos: l.pos[i], flipped: sideOf(l.op) === 'b', last: l.mv[i - 1], sel: null, targets: [], marks: {}, good: -1, bad: -1, arrows: [], live: true, onMove: bzMove });
    $('#bzN').innerHTML = '<b>' + esc(l.op.full) + '</b><br>Na potezu: ' + (i % 2 ? 'crni' : 'bijeli') + '. Protivnik je odigrao ' + esc(plyLabel(i - 1, l.sans[i - 1])) + '.';
  }
  function bzMove(mv, dr) {
    if (BZ.lock) return false;
    const s = BZ.l.pos[BZ.i], san = strip(sanOf(s, mv, legalMoves(s))), ok = BZ.good.has(san), m = BZ.l.mv[BZ.i], tk = PX_T.tk;
    BZ.lock = true; BZ.no++;
    if (ok) { BZ.ok++; $('#bzS').textContent = BZ.ok; sound('good'); Board.set({ pos: apply(s, mv), last: mv, live: false, sel: null, targets: [] }); Board.animate(mv.from, mv.to, dr); }
    else { BZ.bad++; BZ.end -= 5000; sound('bad'); BZ.miss.push([BZ.l, BZ.i]); Board.set({ live: false, sel: null, targets: [], arrows: [[m.from, m.to, sideOf(BZ.l.op)]] }); Board.shake(); $('#bzN').innerHTML = '<b>Teorija je ' + esc(plyLabel(BZ.i, BZ.l.sans[BZ.i])) + '.</b> ' + esc(whyOf(BZ.l, BZ.i) || ''); }
    setTimeout(() => { if (tk === PX_T.tk && Date.now() < BZ.end) bzNext(); }, ok ? 260 : 1900);
    return true;
  }
  function bzEnd() {
    const k = BZ.p[0], rec = !(save.bz && save.bz[k] >= BZ.ok) && BZ.ok > 0;
    save.bz = save.bz || {}; if (rec) save.bz[k] = BZ.ok; if (BZ.ok) { gainXP(BZ.ok * 2); bumpDay(); } persist();
    if (rec) sound('win');
    const seen = {}, ms = BZ.miss.filter(([l]) => !seen[l.id] && (seen[l.id] = 1));
    pxFrame('#blitz', 'Brza proba', '<div class="px px-n"><div class="iz"><div class="bz-r"><b>' + BZ.ok + '</b><span>' + (rec ? 'Novi rekord!' : 'točnih poteza') + '</span><small>' + pxNum(BZ.bad, 'greška', 'greške', 'grešaka') + (save.bz[k] ? ' · rekord ' + save.bz[k] : '') + '</small></div>' +
      (ms.length ? '<h3 class="iz-h">Ponovi ove linije</h3><div class="px-res">' + ms.slice(0, 8).map(([l, i]) => '<a class="px-r" href="' + llHref(l.op, l) + '"><span class="px-rk mono">' + esc(plyLabel(i, l.sans[i])) + '</span><span><b>' + esc(l.name) + '</b><small>' + esc(l.op.name) + '</small></span></a>').join('') + '</div>' : '') +
      '<div class="iz-a"><button type="button" class="btn big gold" data-re>Još jednom ▶</button><a class="btn" href="#otvaranja">Otvaranja</a></div></div></div>');
    $('[data-re]', $('#anBody')).onclick = () => bzStart(BZ.p);
  }

  // ---- priprema za protivnika (javni chess.com API)
  const OPP = { u: '', d: {}, mo: 3 };
  function opOpen() {
    pxFrame('#pocetna', 'Početna', '<div class="px">' + pxHead('Priprema za protivnika', 'Upiši chess.com ime i vidi što igra i gdje najviše gubi. Podaci su javni i ostaju u tvom pregledniku.') +
      '<form class="opf" id="opF"><input id="opU" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Korisničko ime na chess.com" aria-label="Korisničko ime" value="' + esc(OPP.u) + '"><select id="opM" aria-label="Razdoblje"><option value="1">Ovaj mjesec</option><option value="3">3 mjeseca</option><option value="6">6 mjeseci</option></select><button class="btn pri" type="submit">Pripremi me ▶</button></form><div id="opR"></div></div>');
    $('#opM').value = String(OPP.mo);
    $('#opF').onsubmit = (e) => { e.preventDefault(); OPP.mo = +$('#opM').value; opRun($('#opU').value); };
    if (OPP.d[OPP.u + OPP.mo]) opPaint();
  }
  async function opRun(v) {
    const u = ccClean(v), box = $('#opR'), tk = PX_T.tk;
    if (!u) { box.innerHTML = '<p class="muted">Upiši korisničko ime.</p>'; return; }
    OPP.u = u; const st = OPP.d[u + OPP.mo] = { m: {} };
    box.innerHTML = '<p class="muted" id="opMsg">Dohvaćam partije…</p>';
    try { await dpFetchAll(u.toLowerCase(), st, (i, n) => { const e = $('#opMsg'); if (e) e.textContent = 'Mjesec ' + i + ' od ' + n + '…'; }, OPP.mo); } catch (e) {
      delete OPP.d[u + OPP.mo]; if (tk !== PX_T.tk) return;
      box.innerHTML = '<p class="ll-none">' + (e && e.k === 'nouser' ? 'Tog igrača nema na chess.com. Provjeri ime.' : 'Ne mogu dohvatiti partije. Provjeri ime i internet pa probaj opet.') + '</p>'; return;
    }
    if (tk === PX_T.tk) opPaint();
  }
  function opPaint() {
    const st = OPP.d[OPP.u + OPP.mo], box = $('#opR'); if (!st || !box) return;
    const R = [].concat(...Object.values(st.m).map((x) => x.g)).filter((r) => r.mv);
    if (!R.length) { box.innerHTML = '<p class="ll-none">U tom razdoblju nema partija. Odaberi dulje razdoblje.</p>'; return; }
    const pct = (L) => (L.length ? Math.round(L.reduce((a, r) => a + (r.r === 'w' ? 1 : r.r === 'd' ? 0.5 : 0), 0) / L.length * 100) : 0);
    const W = R.filter((r) => r.s === 'w'), B = R.filter((r) => r.s === 'b'), sp = (r) => r.mv.split(' ').map(strip);
    const tab = (L, f) => { const m = {}; L.forEach((r) => { const k = f(sp(r)); if (k) (m[k] = m[k] || []).push(r); }); return Object.keys(m).map((k) => [k, m[k]]).sort((a, b) => b[1].length - a[1].length).slice(0, 4); };
    const rows = (T, n, i, pre) => T.map(([k, L]) => '<a class="op-r" href="#istrazi/' + encodeURIComponent((pre ? pre + '_' : '') + k) + '"><b class="mono">' + esc(plyLabel(i, k)) + '</b><span class="ix-b"><i style="width:' + Math.round(L.length / n * 100) + '%"></i></span><small>' + Math.round(L.length / n * 100) + '% · osvaja ' + pct(L) + '%</small></a>').join('');
    const e4 = B.filter((r) => sp(r)[0] === 'e4'), d4 = B.filter((r) => sp(r)[0] === 'd4');
    const card = (t, L, T) => (L.length ? '<section class="st-card"><h2>' + t + '</h2><p class="muted small">' + pxNum(L.length, 'partija', 'partije', 'partija') + ' · osvaja ' + pct(L) + '% bodova</p>' + T + '</section>' : '');
    // najslabija otvaranja
    const fam = {}; R.forEach((r) => { if (r.on) { const k = r.on + '|' + r.s; (fam[k] = fam[k] || []).push(r); } });
    const need = Math.max(3, Math.round(R.length * 0.02)), F = Object.keys(fam).filter((k) => fam[k].length >= need).map((k) => ({ n: k.split('|')[0], s: k.split('|')[1], L: fam[k], p: pct(fam[k]) })).sort((a, b) => a.p - b.p);
    const weak = F.filter((x) => x.p < 50).slice(0, 5), best = F.filter((x) => x.p >= 50).slice(-4).reverse(), tip = [];
    const top = (T) => (T[0] ? plyLabel(0, T[0][0]) : '');
    const tw = tab(W, (s) => s[0]), t4 = tab(e4, (s) => s[1]), td = tab(d4, (s) => s[1]);
    if (tw.length) tip.push('Bijelima najčešće počinje s <b>' + esc(top(tw)) + '</b>, pa spremi obranu protiv toga.');
    if (e4.length > 2 && d4.length > 2) { const a = pct(e4), b = pct(d4); if (Math.abs(a - b) >= 3) tip.push('Crnima lošije prolazi protiv <b>' + (a < b ? '1.e4' : '1.d4') + '</b> (' + Math.min(a, b) + '% prema ' + Math.max(a, b) + '%).'); }
    if (weak[0]) tip.push('Najviše muke ima u: <b>' + esc(weak[0].n) + '</b> (' + (weak[0].s === 'w' ? 'bijelima' : 'crnima') + ', ' + weak[0].p + '%).');
    const kr = R.filter((r) => r.n <= 20 && r.r === 'l').length; if (kr) tip.push('U 20 poteza izgubio je ' + pxNum(kr, 'partiju', 'partije', 'partija') + '.');
    box.innerHTML = '<div class="st-rec">' + mascotHtml(tip.join(' ')) + '</div><div class="st-two">' + card('Bijelima', W, rows(tw, W.length || 1, 0, '')) + card('Crnima protiv 1.e4', e4, rows(t4, e4.length || 1, 1, 'e4')) + card('Crnima protiv 1.d4', d4, rows(td, d4.length || 1, 1, 'd4')) +
      '<section class="st-card"><h2>Gdje je slab</h2>' + (F.length ? (weak.length ? '' : '<p class="muted">Nema otvaranja ispod 50%.</p>') + weak.map((x) => '<div class="op-w"><span class="side ' + x.s + '">' + (x.s === 'w' ? 'B' : 'C') + '</span><span>' + esc(x.n) + '</span><b class="' + (x.p < 45 ? 'lo' : '') + '">' + x.p + '%</b><small>' + x.L.length + '</small></div>').join('') + (best.length ? '<h2 class="op-h">Gdje je jak</h2>' : '') + best.map((x) => '<div class="op-w"><span class="side ' + x.s + '">' + (x.s === 'w' ? 'B' : 'C') + '</span><span>' + esc(x.n) + '</span><b>' + x.p + '%</b><small>' + x.L.length + '</small></div>').join('') : '<p class="muted">Premalo partija po otvaranju. Odaberi dulje razdoblje.</p>') + '</section></div><p class="muted small">Postotak je udio osvojenih bodova (remi je pola). Kod malo partija ga uzmi s rezervom.</p>';
  }

  // ---- trener koji govori
  const TK = { last: '', v: null };
  const tkOn = () => !!(save.settings.talk && window.speechSynthesis);
  function tkVoice() { const V = speechSynthesis.getVoices(); return V.find((v) => /^hr/i.test(v.lang)) || V.find((v) => /^(bs|sr-?latn)/i.test(v.lang)) || null; }
  const TK_P = { N: 'konj', B: 'lovac', R: 'top', Q: 'dama', K: 'kralj' };
  function tkText(t) {
    return String(t).replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\d+\.{1,3}(?=[A-Za-z])/g, '').replace(/\.{2,3}(?=[A-Za-z])/g, '').replace(/O-O-O/g, 'duga rokada').replace(/O-O/g, 'kratka rokada')
      .replace(/\b([NBRQK])?([a-h1-8])?(x)?([a-h][1-8])(=[NBRQ])?([+#])?/g, (m, p, d, x, sq, pr, c) => (p ? TK_P[p] : '') + (x ? ' uzima na ' : ' ') + sq + (c === '#' ? ' mat' : c ? ' šah' : '')).replace(/\s+/g, ' ').trim();
  }
  function tkSay(t, force) {
    if (!force && !tkOn()) return;
    if (!window.speechSynthesis || !t || (!force && t === TK.last)) return; TK.last = t;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(tkText(t)), v = tkVoice(); u.lang = 'hr-HR'; if (v) u.voice = v; u.rate = 1; speechSynthesis.speak(u); } catch (e) { /* govor nije dostupan */ }
  }
  const tkStop = () => { TK.last = ''; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* */ } };

  // ---- alati uz otvaranje: istraživač, slavna partija, izvoz u PGN, dijeljenje
  const ixHash = (op) => '#istrazi/' + LINES[op.stem].sans.slice(0, LINES[op.stem].n).map(strip).join('_');
  function opTools(op) {
    const g = SLV.filter((x) => x.op === op.id);
    return '<h3 class="goal-h">Još uz ovo otvaranje</h3><div class="iz-a"><a class="btn" href="' + ixHash(op) + '">Istraži poteze</a>' + g.map((x) => '<a class="btn" href="#slavne/' + x.id + '">Slavna partija: ' + esc(x.t) + '</a>').join('') +
      '<button type="button" class="btn" data-share="' + op.id + '">Podijeli</button><button type="button" class="btn" data-pgn="' + op.id + '">Preuzmi PGN</button></div>';
  }
  function pgnOf(op) {
    const q = (t) => String(t).replace(/["\\]/g, "'"), c = (t) => String(t).replace(/[{}]/g, '');
    return op.lines.map((l) => {
      let t = '', br = true;
      l.sans.slice(0, l.n).forEach((x, i) => { const w = whyOf(l, i); t += (i % 2 ? (br ? (i + 1) / 2 + '... ' : '') : i / 2 + 1 + '. ') + x + ' '; br = !!w && !l.gen; if (br) t += '{ ' + c(w) + ' } '; });
      return '[Event "' + q(op.full) + '"]\n[Site "Šahovski trener"]\n[White "' + q(l.name) + '"]\n[Black "' + q(op.name) + '"]\n[Result "*"]\n\n' + t + '*\n';
    }).join('\n');
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-share],[data-pgn]'); if (!a) return;
    if (a.dataset.pgn) {
      const op = OPS[a.dataset.pgn], u = URL.createObjectURL(new Blob([pgnOf(op)], { type: 'application/x-chess-pgn' })), x = document.createElement('a');
      x.href = u; x.download = op.id + '.pgn'; document.body.appendChild(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
      toast('PGN sa svim linijama je spreman. Možeš ga otvoriti u Lichess studiju.'); return;
    }
    const op = OPS[a.dataset.share], url = location.href.split('#')[0].split('?')[0] + '#' + op.id;
    if (navigator.share) navigator.share({ title: op.full, text: 'Učim ' + op.full + ' u Šahovskom treneru', url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Poveznica je kopirana.'), () => toast(url)); else toast(url);
  });

  // ---- novosti (jednom po verziji)
  const WN_V = 65;
  function whatsNew() {
    if (!PROF.cur || save.wn >= WN_V || view !== 'home' || !(save.xp > 0)) return;
    save.wn = WN_V; persist();
    const li = [['#otvaranja', '20 novih otvaranja', 'Sada ih je 65, uz tražilicu, filtre i favorite'], ['#izbor', 'Nađi svoje otvaranje', 'Pet pitanja i imaš repertoar'], ['#istrazi', 'Istraživač', 'Igraj poteze i vidi kamo vode'], ['#slavne', 'Slavne partije', 'Pogodi poteze velikana'], ['#blitz', 'Brza proba', '90 sekundi teorije'], ['#protivnik', 'Priprema za protivnika', 'Što igra i gdje je slab']];
    openSheet('<div class="sh-h"><span class="kchip" style="--sc:#15803d">Novo</span><b>Što je novo</b><button class="icon-btn sh-x" data-close aria-label="Zatvori">✕</button></div><div class="px-res">' + li.map((x) => '<a class="px-r" href="' + x[0] + '"><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></a>').join('') + '</div><button class="btn pri wide" data-close>Super!</button>', 'rep');
    $$('[data-close]', $('#sheetIn')).forEach((x) => { x.onclick = () => closeSheet(); });
    $$('a', $('#sheetIn')).forEach((x) => { x.onclick = () => closeSheet(true); });
  }

  // ---- mapa kao popis (mobitel, puno poglavlja)
  function mapList(cv, op, s) {
    let h = '';
    if (!s) {
      const root = rootOf(op), nx = nextStep(op), rd = rootDone(op);
      h += '<button type="button" class="mpl root' + (rd ? ' done' : '') + (nx.root ? ' next' : '') + '" data-n="root" style="--sc:#b58863"><i>' + (rd ? '✓' : '▶') + '</i><span><b>Osnove</b><small>' + (rd ? 'Naučeno' : 'Počni ovdje') + '</small></span></button>';
      chaptersOf(op).forEach((c, k) => {
        const st = chState(op, c), open = chOpen(op, c), n = nx.sys === c;
        h += '<button type="button" class="mpl' + (!open ? ' lock' : st.done ? ' done' : '') + (n ? ' next' : '') + '" data-n="s:' + c.id + '" style="--sc:' + c.color + '"><i>' + (!open ? ICON_LOCK : st.done ? '✓' : k + 1) + '</i><span><b>' + esc(chName(c)) + '</b><small>' + st.learned + '/' + st.total + ' naučeno</small><em><u style="width:' + (st.learned / st.total * 100) + '%"></u></em></span></button>';
      });
    } else {
      const st = chState(op, s), open = chOpen(op, s), nx = open ? nextInChapter(op, s) : null;
      st.ls.forEach((l, k) => { const dn = isLearned(l), n = !!(nx && nx.line === l); h += '<button type="button" class="mpl' + (!open ? ' lock' : dn ? ' done' : save.prog[l.id] ? ' wip' : '') + (n ? ' next' : '') + '" data-n="l:' + l.id + '" style="--sc:' + s.color + '"><i>' + (!open ? ICON_LOCK : dn ? '✓' : k + 1) + '</i><span><b>' + esc(l.name) + '</b></span></button>'; });
      const rdy = open && st.learned === st.total;
      h += '<button type="button" class="mpl' + (st.cp ? ' done' : rdy ? '' : ' lock') + '" data-n="cp" style="--sc:#e9a826"><i>' + (st.cp ? '✓' : rdy ? '★' : ICON_LOCK) + '</i><span><b>Provjera poglavlja</b></span></button>';
    }
    const top = cv.dataset.k === op.id + (s ? s.id : '') ? cv.scrollTop : -1;
    cv.innerHTML = '<div class="mpls">' + h + '</div>'; cv.dataset.k = op.id + (s ? s.id : '');
    if (top >= 0) cv.scrollTop = top; else { const n = cv.querySelector('.next'); cv.scrollTop = n ? Math.max(0, n.offsetTop - 60) : 0; }
  }

