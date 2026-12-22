  // =========================================================
  // Gdje izlaziš iz teorije: tvoje chess.com partije uspoređene s linijama iz trenera
  // =========================================================
  const TH = { ix: null, bk: '', st: '', pc: 0, side: '', all: false, n: 10, res: null, ev: {}, tk: 0, evOn: false };
  const thKey = (s) => axHash(s.b.join(',') + s.turn + s.castle);
  const thHere = () => view === 'analysis' && /^#teorija$/.test(HASH || '');
  const thWait = () => new Promise((r) => setTimeout(r, 0));
  const thEvKey = () => 'sah-teorija-ocjene';
  // stablo svih linija: pozicija -> koji se potezi u treneru igraju (za ručne linije veća težina)
  async function thIndex(tk) {
    if (TH.ix) return TH.ix;
    const all = [];
    for (const op of OPENINGS) for (const sy of op.systems) for (const l of sy.lines) all.push([l.sans.map(strip).join(' '), l, op]);
    all.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    const ix = new Map(), st = [parseFen(START_FEN)], keys = [thKey(st[0])], prev = [];
    let t0 = performance.now();
    for (let k = 0; k < all.length; k++) {
      const [txt, l, op] = all[k], S = txt.split(' ');
      let c = 0; while (c < S.length && c < prev.length && prev[c] === S[c]) c++;
      st.length = c + 1; keys.length = c + 1; prev.length = c;
      for (let i = 0; i < S.length; i++) {
        if (i >= c) { const m = parseSan(st[i], S[i]); if (!m) break; st.push(apply(st[i], m)); keys.push(thKey(st[i + 1])); prev.push(S[i]); }
        let N = ix.get(keys[i]); if (!N) ix.set(keys[i], (N = {}));
        const e = (N[S[i]] = N[S[i]] || { w: { w: 0, b: 0 }, l: { w: null, b: null } }), v = l.gen ? 1 : 6;
        e.w[op.side] += v;
        if (!e.l[op.side] || (!l.gen && e.l[op.side][1].gen)) e.l[op.side] = [op, l];
      }
      if (performance.now() - t0 > 24) { TH.pc = Math.round((60 * k) / all.length); thProg(); await thWait(); if (tk !== TH.tk) return null; t0 = performance.now(); }
    }
    TH.ix = ix;
    return ix;
  }
  async function thRun() {
    const tk = ++TH.tk;
    TH.st = 'run'; TH.pc = 0; thPaint();
    const ix = await thIndex(tk); if (!ix) return;
    const R = dpRecs().filter((r) => r.mv), D = {}, OPN = {}, memo = new Map(), A = { n: 0, me: 0, opp: 0, end: 0, none: 0, dep: [] };
    let t0 = performance.now();
    for (let g = 0; g < R.length; g++) {
      const r = R[g], S = r.mv.split(' ').slice(0, 40).map(strip);
      let s = parseFen(START_FEN), k = thKey(s), pre = '', last = null, i = 0, out = '';
      for (; i < S.length; i++) {
        const N = ix.get(k);
        if (!N) { out = 'end'; break; }
        const e = N[S[i]];
        if (!e) { out = s.turn === r.s ? 'me' : 'opp'; break; }
        const L = e.l[r.s] || e.l[r.s === 'w' ? 'b' : 'w']; if (L) last = L;
        pre += ' ' + S[i];
        let q = memo.get(pre);
        if (!q) { const m = parseSan(s, S[i]); if (!m) break; const n = apply(s, m); q = [n, thKey(n)]; memo.set(pre, q); }
        s = q[0]; k = q[1];
      }
      A.n++;
      if (i < 3 || !last) { A.none++; } else {
        A[out || 'end']++; A.dep.push(i / 2);
        const o = (OPN[last[0].id + r.s] = OPN[last[0].id + r.s] || { op: last[0], s: r.s, n: 0, d: 0, me: 0 }); o.n++; o.d += i / 2; if (out === 'me') o.me++;
        if (out === 'me') {
          const id = k + '|' + S[i], x = (D[id] = D[id] || { id, k, s: r.s, mv: S[i], i, S: S.slice(0, i), pos: s, n: 0, w: 0, d: 0, l: 0, t: 0, op: last[0] });
          x.n++; x[r.r === 'w' ? 'w' : r.r === 'd' ? 'd' : 'l']++; if (r.t > x.t) { x.t = r.t; x.url = r.url; }
        }
      }
      if (performance.now() - t0 > 24) { TH.pc = 60 + Math.round((40 * g) / R.length); thProg(); await thWait(); if (tk !== TH.tk) return; t0 = performance.now(); }
    }
    const L = Object.values(D);
    for (const x of L) {
      const N = ix.get(x.k), own = Object.keys(N).filter((m) => N[m].w[x.s] > 0), use = own.length ? own : Object.keys(N), sd = own.length ? x.s : (x.s === 'w' ? 'b' : 'w');
      use.sort((a, b) => N[b].w[sd] - N[a].w[sd]);
      x.rec = use.slice(0, 3); x.ln = N[use[0]].l[sd]; x.own = own.length > 0;
    }
    TH.res = { A, L, OPN: Object.values(OPN).sort((a, b) => b.n - a.n) };
    TH.st = 'ok'; TH.bk = thStamp();
    thPaint(); thEval(tk);
  }
  const thStamp = () => { const R = dpRecs(); return (DP.data ? DP.data.u : '') + '|' + R.length + '|' + (R[0] ? R[0].id : ''); };
  // koliko potez stvarno gubi (postotak šanse za pobjedu); potez kojeg nema u treneru nije uvijek loš
  function thLoss(x) { const e = TH.ev[x.id]; return e ? e[0] : null; }
  const thRank = (x) => { const l = thLoss(x); return x.n * (l == null ? 4 : 0.6 + l); };
  function thList() { return TH.res.L.filter((x) => (!TH.side || x.s === TH.side) && (TH.all || x.n >= 2)).sort((a, b) => thRank(b) - thRank(a) || b.t - a.t); }
  async function thEval(tk) {
    if (TH.evOn) return;
    TH.evOn = true;
    try {
      await sfReady(9000);
      for (;;) {
        if (!TH.res || !thHere()) break;
        const x = TH.res.L.filter((y) => !TH.ev[y.id] && (!TH.side || y.s === TH.side) && (TH.all || y.n >= 2)).sort((a, b) => b.n - a.n || b.t - a.t).slice(0, 1)[0];
        if (!x || Object.keys(TH.ev).length > 400) break;
        const m = parseSan(x.pos, x.mv), sg = x.s === 'w' ? 1 : -1;
        let v = [0, '', 0];
        if (m) {
          const a = await evalPosA(x.pos, 300, true, true), b = await evalPosA(apply(x.pos, m), 300, true, true);
          if (a && b) v = [strip(a.b || '') === x.mv ? 0 : Math.max(0, Math.round((winP(sg * eCp(a.e)) - winP(sg * eCp(b.e))) * 10) / 10), a.b || '', a.sf && b.sf ? 1 : 0];
        }
        TH.ev[x.id] = v;
        try { localStorage.setItem(thEvKey(), JSON.stringify(TH.ev)); } catch (e) { /* */ }
        thRows(); await new Promise((r) => setTimeout(r, SF.ready ? 0 : 40));
      }
    } catch (e) { /* bez ocjena */ }
    TH.evOn = false;
    thRows();
  }
  function thOpen() {
    $('#anBack').setAttribute('href', '#chesscom'); $('#anBack').innerHTML = '&larr; Chess.com'; $('#anTitle').innerHTML = '';
    const u = ccUser(), head = '<div class="page-h"><h1>Gdje izlaziš iz teorije</h1><p>Tvoje partije uspoređene s linijama iz trenera: gdje prvi odigraš potez kojeg nema i što je bolje.</p></div>';
    if (!u) { $('#anBody').innerHTML = '<div class="ccm">' + head + '<a class="btn pri" href="#chesscom">Poveži chess.com račun ▶</a></div>'; return; }
    if (!DP.data || DP.data.u !== u.toLowerCase()) { DP.run = false; DP.data = dpLoad(u); dpSyncPz(); TH.res = null; }
    try { TH.ev = JSON.parse(localStorage.getItem(thEvKey()) || '{}') || {}; } catch (e) { TH.ev = {}; }
    $('#anBody').innerHTML = '<div class="ccm dp">' + head + '<div id="thBody"></div></div>';
    if (TH.res && TH.bk === thStamp()) { thPaint(); thEval(TH.tk); return; }
    if (dpRecs().length) { thRun(); if (DP.st !== 'load' && Date.now() - (DP.data.at || 0) > 600000) dpRefresh().then(() => { if (thHere() && TH.bk && TH.bk !== thStamp()) thRun(); }); return; }
    TH.st = 'load'; thPaint();
    const iv = setInterval(() => { if (thHere() && TH.st === 'load') { const e = $('#thMsg'); if (e && DP.mn) e.textContent = 'Mjesec ' + DP.mi + ' od ' + DP.mn; } else clearInterval(iv); }, 300);
    const wait = DP.st === 'load' ? new Promise((r) => { const w = setInterval(() => { if (DP.st !== 'load') { clearInterval(w); r(); } }, 300); }) : dpRefresh();
    wait.then(() => { if (!thHere()) return; if (dpRecs().length) thRun(); else { TH.st = 'err'; thPaint(); } });
  }
  function thProg() { const b = $('#thBar'); if (b) b.style.width = TH.pc + '%'; }
  const thMoves = (S, from) => S.map((m, i) => [i, m]).slice(from).map(([i, m], k) => (i % 2 === 0 ? i / 2 + 1 + '.' : k === 0 ? (i - 1) / 2 + 1 + '...' : '') + m).join(' ');
  function thPaint() {
    const b = $('#thBody'); if (!b || !thHere()) return;
    if (TH.st === 'load') { b.innerHTML = '<section class="st-card"><p><b>Učitavam partije s chess.com…</b></p><p class="muted small" id="thMsg">Tražim popis mjeseci</p></section>'; return; }
    if (TH.st === 'err') { b.innerHTML = '<section class="st-card"><p>' + esc(DP.msg || 'Na ovom računu nema standardnih partija.') + '</p><button class="btn pri" data-th="re">Probaj ponovo</button></section>'; $('[data-th="re"]', b).onclick = thOpen; return; }
    if (TH.st === 'run' || !TH.res) { b.innerHTML = '<section class="st-card"><p><b>Uspoređujem partije s linijama…</b></p><div class="dp-bar"><i id="thBar" style="width:' + TH.pc + '%"></i></div></section>'; return; }
    const { A, OPN } = TH.res, known = A.n - A.none, dep = dpAvg(A.dep);
    b.innerHTML = '<section class="st-card"><h2>Ukratko</h2><div class="dp-big"><div><small>Pratiš teoriju</small><b>' + (dep ? dep.toFixed(1).replace('.', ',') : '–') + '</b><span>poteza u prosjeku</span></div>' +
      '<div><small>Prvi izađeš ti</small><b>' + dpPct(A.me, known) + ' %</b><span>' + A.me + ' partija</span></div><div><small>Prvi izađe protivnik</small><b>' + dpPct(A.opp, known) + ' %</b><span>' + A.opp + ' partija</span></div></div>' +
      '<p class="muted small">Pregledano ' + A.n + ' partija. ' + (A.none ? 'U ' + A.none + ' je odigrano otvaranje kojeg još nema u treneru.' : '') + '</p></section>' +
      '<section class="st-card"><h2>Tvoji izlasci</h2><div class="seg2" role="group" aria-label="Boja">' + [['', 'Sve'], ['w', 'Bijeli'], ['b', 'Crni']].map(([k, n]) => '<button type="button" data-ths="' + k + '" aria-pressed="' + (TH.side === k) + '">' + n + '</button>').join('') + '</div>' +
      '<label class="thx-ck"><input type="checkbox" id="thAll"' + (TH.all ? ' checked' : '') + '> Pokaži i poteze odigrane samo jednom</label><p class="muted small" id="thEv"></p><div id="thRows"></div></section>' +
      '<section class="st-card"><h2>Po otvaranjima</h2><div class="dp-why thx-op">' + OPN.slice(0, 12).map((o) => '<a href="#' + o.op.id + '"><span>' + esc(o.op.name) + ' <small>(' + (o.s === 'w' ? 'bijeli' : 'crni') + ', ' + o.n + ')</small></span><b>' + (o.d / o.n).toFixed(1).replace('.', ',') + ' poteza</b></a>').join('') + '</div><p class="muted small">Koliko poteza u prosjeku pratiš linije iz trenera. Dodirni otvaranje da ga vježbaš.</p></section>';
    $$('[data-ths]', b).forEach((x) => { x.onclick = () => { TH.side = x.dataset.ths; TH.n = 10; $$('[data-ths]', b).forEach((y) => y.setAttribute('aria-pressed', y === x)); thRows(); thEval(TH.tk); }; });
    $('#thAll').onchange = (e) => { TH.all = e.target.checked; TH.n = 10; thRows(); thEval(TH.tk); };
    thRows();
  }
  function thRows() {
    const el = $('#thRows'); if (!el || !TH.res || !thHere()) return;
    const L = thList(), left = L.filter((x) => !TH.ev[x.id]).length, no = $('#thEv');
    if (no) no.textContent = left && TH.evOn ? 'Motor još provjerava ' + left + ' poteza, pa se redoslijed može promijeniti.' : '';
    if (!L.length) { el.innerHTML = '<p class="muted">' + (TH.all ? 'Nema takvih partija.' : 'Nijedan potez nisi ponovio dvaput. Uključi i poteze odigrane jednom.') + '</p>'; return; }
    el.innerHTML = L.slice(0, TH.n).map((x) => {
      const l = thLoss(x), ev = TH.ev[x.id], lab = (m) => plyLabel(x.i, m), sc = Math.round((100 * (x.w + x.d / 2)) / x.n);
      const cls = l == null ? 'q' : l < 3 ? 'ok' : l < 8 ? 'mid' : 'bad';
      const txt = l == null ? 'Provjeravam…' : l < 3 ? 'Dobar potez, samo ga nema u treneru' : l < 8 ? 'Malo slabiji potez' : 'Greška';
      const best = ev && ev[1] && cls !== 'ok' && x.rec.indexOf(strip(ev[1])) < 0 ? '<small>Motor predlaže ' + esc(lab(ev[1])) + '</small>' : '';
      const from = Math.max(0, x.i - 6);
      return '<article class="thx-x ' + cls + '"><div class="thx-mb">' + puzzleMini({ id: 'th' + x.id, fen: toFen(x.pos) }) + '</div><div class="thx-t"><span class="thx-tag">' + txt + '</span><b>' + esc(x.op.name) + '</b><span class="thx-mv">' + (from ? '… ' : '') + esc(thMoves(x.S, from)) + '</span>' +
        '<p>Ti: <b class="me">' + esc(lab(x.mv)) + '</b> <span class="muted small">' + x.n + (x.n === 1 ? ' put' : ' puta') + ', ' + sc + ' % bodova</span></p><p>' + (x.own ? 'U treneru: ' : 'U linijama: ') + '<b class="rec">' + x.rec.map((m) => esc(lab(m))).join('</b> ili <b class="rec">') + '</b></p>' + best +
        '<div class="thx-b">' + (x.ln ? '<a class="btn sm' + (cls === 'bad' || cls === 'mid' ? ' pri' : '') + '" href="#' + x.ln[0].id + '/' + x.ln[1].id + '">Nauči liniju ▶</a>' : '') + (x.url ? '<a class="btn sm" href="' + esc(x.url) + '" target="_blank" rel="noopener">Partija ↗</a>' : '') + '</div></div></article>';
    }).join('') + (L.length > TH.n ? '<button class="btn" type="button" data-thm>Prikaži još (' + (L.length - TH.n) + ')</button>' : '');
    const mo = $('[data-thm]', el); if (mo) mo.onclick = () => { TH.n += 15; thRows(); };
  }
