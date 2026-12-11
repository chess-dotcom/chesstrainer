  // =========================================================
  // Dubinska analiza chess.com računa: sve partije (brza statistika) + Stockfish u pozadini (točnost, faze, greške, zadaci)
  // =========================================================
  const DP = { user: null, st: '', msg: '', mi: 0, mn: 0, data: null, run: false, paused: false, cur: null, wake: null, wakeOn: false, sfNote: false, fr: null, frSt: '', frErr: '', tk: 0, dirty: 0, last: 0 };
  const DP_V = 1;
  const DP_VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const DP_ACC2ELO = [[55, 400], [62, 700], [68, 1000], [73, 1300], [77, 1600], [81, 1900], [85, 2200], [89, 2500], [93, 2800]];
  const dpKey = (u) => 'sah-ccd-' + (PROF.cur || 'x') + '-' + String(u || '').toLowerCase();
  function dpLoad(u) {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(dpKey(u)) || 'null'); } catch (e) { d = null; }
    if (!d || d.v !== DP_V) d = { v: DP_V, u: String(u).toLowerCase(), m: {}, e: {}, auto: true };
    return d;
  }
  function dpSave() {
    if (!DP.data) return;
    try { localStorage.setItem(dpKey(DP.data.u), JSON.stringify(DP.data)); } catch (e) {
      // premalo mjesta: izbaci poteze najstarijih već analiziranih partija
      const all = dpRecs().slice().reverse();
      let k = 0;
      for (const r of all) { if (DP.data.e[r.id] && r.mv) { r.mv = ''; r.ck = ''; if (++k > 200) break; } }
      try { localStorage.setItem(dpKey(DP.data.u), JSON.stringify(DP.data)); } catch (e2) { /* */ }
    }
  }
  const dpRecs = () => { const d = DP.data; if (!d) return []; const out = []; for (const k in d.m) out.push(...d.m[k].g); return out.sort((a, b) => b.t - a.t); };
  const dpPct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const dpAvg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
  const dpFam = (n) => String(n || 'Nepoznato otvaranje').split(/[:,]/)[0].trim();
  const dpMon = (k) => { const p = k.split('/'); return CCM_MON[+p[1] - 1].slice(0, 3) + ' ' + p[0].slice(2); };

  // ---- satovi iz PGN-a ({[%clk 0:04:58.1]})
  function dpClocks(pgn) {
    const out = [], re = /\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/g;
    let m;
    while ((m = re.exec(pgn))) out.push(Math.round(+m[1] * 3600 + +m[2] * 60 + +m[3]));
    return out;
  }
  // ---- jedna partija: brzi zapis (bez motora) sa stilom igre
  function dpRec(g, me) {
    const sm = ccSum(g, me);
    if (!sm) return null;
    const P = pgnParse(g.pgn);
    let s = parseFen(START_FEN);
    const sans = [], side = sm.side;
    const st = { ch: 0, sc: 0, cp: 0, oc: 0, sw: 0, qe: 0, eg: 0 };
    let myC = 0, opC = 0, opK = -1;
    for (let k = 0; k < P.moves.length; k++) {
      const r = ccFind(s, P.moves[k]);
      if (!r) return null;
      const m = r.m, mine = s.turn === side, san = sanOf(s, m, r.lm);
      if (mine) {
        if (/[+#]/.test(san)) st.ch++;
        if (s.b[m.to] || m.flag === 'ep') st.cp++;
        if (k < 16 && m.piece.toLowerCase() === 'q') st.qe = 1;
        if (m.flag === 'K' || m.flag === 'Q') myC = m.flag;
        if (m.piece.toLowerCase() === 'p' && opK >= 0) { const f = m.to & 7, rk = side === 'w' ? 8 - (m.to >> 3) : (m.to >> 3) + 1; if (Math.abs(f - opK) <= 1 && rk >= 4) st.sw++; }
        try { if (isSac(s, m)) st.sc++; } catch (e) { /* */ }
      } else if (m.flag === 'K' || m.flag === 'Q') { opC = m.flag; opK = m.flag === 'K' ? 6 : 2; }
      sans.push(san);
      s = apply(s, m);
      if (!st.eg) { let q = 0, t = 0; for (const p of s.b) if (p) { const v = DP_VAL[p.toLowerCase()]; if (v > 1) { t += v; if (v === 9) q++; } } if ((!q && t <= 26) || t <= 20) st.eg = 1; }
    }
    if (sans.length < 2) return null;
    st.oc = myC && opC && myC !== opC ? 1 : 0;
    const ck = dpClocks(g.pgn).filter((x, i) => (i % 2 === 0) === (side === 'w'));
    const acc = g.accuracies || {};
    return {
      id: sm.id, t: sm.t, s: side, r: sm.res, y: sm.why, tc: sm.tcl, tcs: String(sm.tcs || ''), me: sm.meElo || 0, oe: sm.oppElo || 0, o: sm.opp,
      on: dpFam(sm.opName || ccEcoName(P.tags)), op: sm.op || null,
      ca: typeof acc[side === 'w' ? 'white' : 'black'] === 'number' ? acc[side === 'w' ? 'white' : 'black'] : null,
      mv: sans.join(' '), ck: ck.join(','), b: /^\d+/.test(String(sm.tcs || '')) && !/\//.test(String(sm.tcs)) ? +String(sm.tcs).split('+')[0] : 0,
      n: Math.ceil(sans.length / 2), st, url: /^https:\/\/www\.chess\.com\//.test(g.url || '') ? g.url : null
    };
  }
  // ---- dohvat svih mjeseci (prošli mjeseci se spremaju, tekući se uvijek osvježi)
  async function dpFetchAll(user, store, prog, maxMonths) {
    const a = await ccFetch(CCM_API + encodeURIComponent(user) + '/games/archives', true);
    const arch = (a && Array.isArray(a.archives) ? a.archives : []).filter((x) => typeof x === 'string' && /\/games\/\d{4}\/\d{2}$/.test(x)).reverse();
    const list = maxMonths ? arch.slice(0, maxMonths) : arch;
    const nowK = new Date().getUTCFullYear() + '/' + String(new Date().getUTCMonth() + 1).padStart(2, '0');
    for (let i = 0; i < list.length; i++) {
      const k = /(\d{4}\/\d{2})$/.exec(list[i])[1];
      if (store.m[k] && store.m[k].fin && k !== nowK) continue;
      if (prog) prog(i + 1, list.length);
      let d = null;
      for (let t = 0; t < 3; t++) {
        try { d = await ccFetch(list[i], false); break; } catch (e) { if (e && e.k === 'busy') await new Promise((r) => setTimeout(r, 2500 * (t + 1))); else if (t === 2) throw e; }
      }
      const g = [];
      for (const x of d && Array.isArray(d.games) ? d.games : []) { let r = null; try { r = dpRec(x, user); } catch (e) { r = null; } if (r) g.push(r); }
      store.m[k] = { fin: k !== nowK, g };
      await new Promise((r) => setTimeout(r, 0));
    }
    return store;
  }

  // ---- Stockfish analiza jedne partije (moji potezi)
  async function dpEngine(r) {
    const sans = r.mv.split(' '), side = r.s;
    let s = parseFen(START_FEN);
    const pos = [s];
    for (const san of sans) { const m = parseSan(s, san); if (!m) break; s = apply(s, m); pos.push(s); }
    const n = pos.length - 1, J0 = Math.min(8, n), ev = [];
    for (let j = J0; j <= n; j++) {
      if (!DP.run) return null;
      while (dpBusy()) { await new Promise((res) => setTimeout(res, 1500)); if (!DP.run) return null; }
      ev[j] = await evalPosA(pos[j], 90, true, false);
      await new Promise((res) => setTimeout(res, SF.ready ? 0 : 30));
    }
    const ck = r.ck ? r.ck.split(',').map(Number) : [], low = Math.max(15, 0.1 * (r.b || 0));
    const accs = [], ph = [[], [], []], E = { a: null, ph: [null, null, null], n: [0, 0, 0], ty: { h: 0, f: 0, m: 0, mm: 0, t: 0, p: 0 }, tt: 0, ec: [0, 0, 0], pz: [] };
    let eg = false;
    for (let j = J0; j < n; j++) {
      const P0 = pos[j];
      if (!eg) { let q = 0, t = 0; for (const p of P0.b) if (p) { const v = DP_VAL[p.toLowerCase()]; if (v > 1) { t += v; if (v === 9) q++; } } if ((!q && t <= 26) || t <= 20) eg = true; }
      if (P0.turn !== side || !ev[j] || !ev[j + 1]) continue;
      const sg = side === 'w' ? 1 : -1, vb = sg * ev[j].e, va = sg * ev[j + 1].e;
      const wb = winP(eCp(vb)), wa = winP(eCp(va)), best = !!ev[j].b && strip(ev[j].b) === strip(sans[j]);
      const loss = best ? 0 : Math.max(0, wb - wa), a = Math.max(1, accOf(loss)), f = eg ? 2 : j < 24 ? 0 : 1;
      accs.push(a); ph[f].push(a);
      if (loss < 5) continue;
      const c = loss >= 20 ? 2 : loss >= 10 ? 1 : 0;
      E.n[c]++;
      if (c === 0) continue;
      E.ec[f]++;
      const myI = (j - (side === 'w' ? 0 : 1)) / 2;
      if (ck[myI] != null && r.b && ck[myI] < low) E.tt++;
      const T = MATE_T();
      let ty = 'p';
      if (vb > T) ty = 'mm';
      else if (va < -T) ty = 'm';
      else {
        const P1 = pos[j + 1], rp = ev[j + 1].b ? parseSan(P1, ev[j + 1].b) : null;
        if (rp) {
          const capV = P1.b[rp.to] ? DP_VAL[P1.b[rp.to].toLowerCase()] : 0, attV = DP_VAL[rp.piece.toLowerCase()] || 0, s2 = apply(P1, rp);
          if (capV >= 3 && (capV > attV || !isAttacked(s2, rp.to, side))) ty = 'h';
          else {
            try {
              const s3 = Object.assign({}, s2, { turn: P1.turn, ep: -1 });
              const hits = legalMoves(s3).filter((x) => x.from === rp.to && s3.b[x.to] && (DP_VAL[s3.b[x.to].toLowerCase()] >= 3 || s3.b[x.to].toLowerCase() === 'k'));
              if (new Set(hits.map((x) => x.to)).size >= 2) ty = 'f';
            } catch (e) { /* */ }
          }
        }
        if (ty === 'p' && ev[j].b) { const bm = parseSan(P0, ev[j].b); if (bm && P0.b[bm.to] && DP_VAL[P0.b[bm.to].toLowerCase()] >= 3) ty = 't'; }
      }
      E.ty[ty]++;
      if (loss >= 15 && wb >= 30 && ev[j].b) E.pz.push([toFen(P0), ev[j].b, sans[j], j, Math.round(loss)]);
    }
    const hm = (L) => { if (!L.length) return null; const mean = dpAvg(L), harm = L.length / L.reduce((x, v) => x + 1 / v, 0); return Math.round(((mean + harm) / 2) * 10) / 10; };
    E.a = hm(accs); E.ph = ph.map(hm);
    E.pz = E.pz.sort((x, y) => y[4] - x[4]).slice(0, 2);
    return E;
  }
  // analiza ne smije smetati partiji ni analizi pojedine partije
  const dpBusy = () => (view === 'game' && G && G.kind === 'game' && !G.done) || (view === 'analysis' && /^#analiza\//.test(HASH || '')) || (typeof JOB !== 'undefined' && JOB.live);
  async function dpLoop() {
    if (DP.run || !DP.data) return;
    DP.run = true; DP.paused = false;
    dpWakeSync();
    const ok = await sfReady(9000);
    DP.sfNote = !ok;
    while (DP.run) {
      const next = dpRecs().find((r) => !DP.data.e[r.id] && r.mv);
      if (!next) break;
      DP.cur = next.id;
      let E = null;
      try { E = await dpEngine(next); } catch (e) { E = null; }
      if (!DP.run) break;
      DP.data.e[next.id] = E || { a: null, ph: [null, null, null], n: [0, 0, 0], ty: {}, tt: 0, ec: [0, 0, 0], pz: [], x: 1 };
      if (++DP.dirty >= 3 || Date.now() - DP.last > 20000) { dpSave(); DP.dirty = 0; DP.last = Date.now(); }
      dpSyncPz();
      dpPaintLive();
    }
    dpSave();
    DP.run = false; DP.cur = null;
    dpWakeSync();
    dpPaintLive();
  }
  function dpStop() { DP.run = false; DP.paused = true; dpSave(); dpWakeSync(); dpPaintLive(); }

  // ---- ekran upaljen dok analiza radi
  async function dpWakeSync() {
    const want = DP.wakeOn && DP.run && document.visibilityState === 'visible';
    try {
      if (want && !DP.wake && navigator.wakeLock) { DP.wake = await navigator.wakeLock.request('screen'); DP.wake.addEventListener('release', () => { DP.wake = null; }); }
      else if (!want && DP.wake) { await DP.wake.release(); DP.wake = null; }
    } catch (e) { DP.wake = null; }
  }
  document.addEventListener('visibilitychange', dpWakeSync);
  window.addEventListener('hashchange', () => setTimeout(dpPill, 60));

  // ---- zadaci iz mojih chess.com partija
  const CCMOJI = { id: 'ccmoji', name: 'Iz tvojih chess.com partija', set: { id: 'ccmoji', name: 'Chess.com' }, cat: 'mg', icon: 'wQ', desc: 'Ovu poziciju si imao u partiji na chess.com i tada odigrao slabiji potez.', puzzles: [] };
  LESSONS.ccmoji = CCMOJI;
  function dpSyncPz() {
    if (!DP.data) { CCMOJI.puzzles = []; return; }
    const out = [];
    for (const r of dpRecs()) {
      const E = DP.data.e[r.id];
      if (!E || !E.pz) continue;
      for (const z of E.pz) {
        const pos = parseFen(z[0]), lm = legalMoves(pos), bm = parseSan(pos, z[1]);
        if (!bm) continue;
        const best = sanOf(pos, bm, lm), cap = !!pos.b[bm.to], chk = /[+#]/.test(best);
        out.push({ id: 'D' + r.id + '-' + z[3], src: r.id, ply: z[3], fen: z[0], solution: [best], accept: { 0: [] }, goal: 'Pronađi bolji potez',
          hint: chk ? 'Kreni od šahova.' : cap ? 'Pogledaj koje protivnikove figure nisu dobro branjene.' : 'Pazi što protivnik prijeti i pronađi najjači potez.',
          explain: 'U partiji protiv igrača ' + r.o + ' ovdje si odigrao ' + plyLabel(z[3], z[2]) + '. Bolje je bilo ' + plyLabel(z[3], best) + '.', t: r.t, op: r.op });
        if (out.length >= 80) break;
      }
      if (out.length >= 80) break;
    }
    CCMOJI.puzzles = out.map((p, i) => Object.assign(p, { lesson: CCMOJI, n: i }));
  }

  // ---- statistika
  function dpElo(acc) {
    const T = DP_ACC2ELO;
    if (acc <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++) if (acc <= T[i][0]) { const [a0, e0] = T[i - 1], [a1, e1] = T[i]; return Math.round((e0 + ((acc - a0) / (a1 - a0)) * (e1 - e0)) / 10) * 10; }
    return T[T.length - 1][1];
  }
  function dpStats(R, EN) {
    const S = { n: R.length, tc: {}, main: null };
    for (const r of R) { const t = (S.tc[r.tc] = S.tc[r.tc] || { n: 0, w: 0, d: 0, l: 0, rat: 0, t: 0 }); t.n++; t[r.r === 'w' ? 'w' : r.r === 'd' ? 'd' : 'l']++; if (r.t > t.t && r.me) { t.t = r.t; t.rat = r.me; } }
    S.main = Object.keys(S.tc).sort((a, b) => S.tc[b].n - S.tc[a].n)[0] || null;
    const mainR = R.filter((r) => r.tc === S.main).slice(0, 100);
    if (mainR.length >= 5) { const w = mainR.filter((r) => r.r === 'w').length, l = mainR.filter((r) => r.r === 'l').length, oe = dpAvg(mainR.map((r) => r.oe).filter(Boolean)) || 0; S.perf = Math.round(oe + Math.max(-800, Math.min(800, (400 * (w - l)) / mainR.length))); }
    const en = R.map((r) => [r, EN[r.id]]).filter((x) => x[1] && x[1].a != null);
    S.en = en.length;
    S.acc = en.length ? Math.round(dpAvg(en.map((x) => x[1].a)) * 10) / 10 : null;
    const ca = R.filter((r) => r.ca != null);
    S.ca = ca.length ? Math.round(dpAvg(ca.map((r) => r.ca)) * 10) / 10 : null; S.can = ca.length;
    S.accElo = S.acc != null && en.length >= 10 ? dpElo(S.acc) : null;
    S.est = S.accElo && S.perf ? Math.round((S.accElo + S.perf) / 20) * 10 : S.perf || S.accElo || null;
    // stil
    const k = (f) => dpAvg(R.map(f)) || 0;
    const wins = R.filter((r) => r.r === 'w'), dec = R.filter((r) => r.r !== 'd');
    const M = { ch: k((r) => r.st.ch), sc: k((r) => r.st.sc), oc: k((r) => r.st.oc), sw: k((r) => r.st.sw), qe: k((r) => r.st.qe), eg: k((r) => r.st.eg), len: k((r) => r.n),
      sh: dec.length ? dec.filter((r) => r.n <= 30).length / dec.length : 0, mt: wins.length ? wins.filter((r) => /mat/.test(r.y)).length / wins.length : 0 };
    S.M = M;
    S.att = Math.round(Math.max(5, Math.min(95, 50 + 9 * (M.ch - 2.5) + 45 * (M.sc - 0.2) + 25 * (M.oc - 0.2) + 4 * (M.sw - 1.5) + 30 * (M.sh - 0.4) + 20 * (M.mt - 0.25) - 30 * (M.eg - 0.4) - 0.4 * (M.len - 38))));
    // otvaranja
    const O = {};
    for (const r of R) { const key = r.s + '|' + r.on; const o = (O[key] = O[key] || { s: r.s, on: r.on, op: null, n: 0, w: 0, d: 0, l: 0, a: [] }); o.n++; o[r.r === 'w' ? 'w' : r.r === 'd' ? 'd' : 'l']++; if (r.op) o.op = r.op; const e = EN[r.id]; if (e && e.ph && e.ph[0] != null) o.a.push(e.ph[0]); }
    S.ops = Object.values(O).map((o) => Object.assign(o, { sc: (o.w + o.d / 2) / o.n, oa: o.a.length ? Math.round(dpAvg(o.a)) : null })).sort((a, b) => b.n - a.n);
    const okO = S.ops.filter((o) => o.n >= 5);
    S.bestO = okO.slice().sort((a, b) => b.sc - a.sc)[0] || null; S.worstO = okO.slice().sort((a, b) => a.sc - b.sc)[0] || null;
    // faze i greške
    S.ph = [0, 1, 2].map((i) => { const v = en.map((x) => x[1].ph && x[1].ph[i]).filter((x) => x != null); return v.length ? Math.round(dpAvg(v) * 10) / 10 : null; });
    S.ec = [0, 1, 2].map((i) => en.reduce((s, x) => s + ((x[1].ec || [])[i] || 0), 0));
    S.nn = [0, 1, 2].map((i) => en.reduce((s, x) => s + ((x[1].n || [])[i] || 0), 0));
    S.ty = {}; for (const x of en) for (const t in x[1].ty || {}) S.ty[t] = (S.ty[t] || 0) + x[1].ty[t];
    S.tt = en.reduce((s, x) => s + (x[1].tt || 0), 0);
    // vrijeme
    const live = R.filter((r) => r.b > 0 && r.ck);
    S.tTr = live.length ? dpPct(live.filter((r) => Math.min(...r.ck.split(',').map(Number)) < Math.max(15, 0.1 * r.b)).length, live.length) : null;
    const losses = R.filter((r) => r.r === 'l'), winsT = R.filter((r) => r.r === 'w');
    S.lTime = dpPct(losses.filter((r) => /vrijeme/.test(r.y)).length, losses.length); S.wTime = dpPct(winsT.filter((r) => /vrijeme/.test(r.y)).length, winsT.length);
    S.lRes = dpPct(losses.filter((r) => /predaja/.test(r.y)).length, losses.length); S.lMate = dpPct(losses.filter((r) => /mat/.test(r.y)).length, losses.length);
    // napredak po mjesecima
    const MO = {};
    for (const r of R) { const d = new Date(r.t), key = d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0'); const m = (MO[key] = MO[key] || { n: 0, w: 0, rat: 0, rt: 0, a: [] }); m.n++; if (r.r === 'w') m.w++; if (r.tc === S.main && r.t > m.rt && r.me) { m.rt = r.t; m.rat = r.me; } const e = EN[r.id]; if (e && e.a != null) m.a.push(e.a); }
    S.mon = Object.keys(MO).sort().map((key) => ({ k: key, n: MO[key].n, w: MO[key].w, rat: MO[key].rat || null, a: MO[key].a.length ? Math.round(dpAvg(MO[key].a)) : null }));
    const ew = en.filter((x) => x[0].r === 'w');
    S.bestG = ew.sort((a, b) => b[1].a - a[1].a)[0] || null;
    S.worstG = en.slice().sort((a, b) => a[1].a - b[1].a)[0] || null;
    let cur = 0; S.streak = 0;
    for (const r of R.slice().reverse()) { cur = r.r === 'w' ? cur + 1 : 0; S.streak = Math.max(S.streak, cur); }
    return S;
  }
  function dpPlan(S) {
    const P = [];
    const ph = S.ph, nm = ['otvaranju', 'sredini igre', 'završnici'];
    if (ph.some((x) => x != null)) {
      const i = [0, 1, 2].filter((x) => ph[x] != null).sort((a, b) => ph[a] - ph[b])[0];
      if (i === 0) P.push(['Najviše griješiš u otvaranju', 'Točnost u otvaranju ti je ' + ph[0] + ' %. Ponovi linije svog najčešćeg otvaranja dok ih ne odigraš bez greške.', S.worstO && S.worstO.op ? '#' + S.worstO.op : '#otvaranja', 'Otvaranja']);
      else if (i === 1) P.push(['Najviše griješiš u sredini igre', 'Točnost u sredini igre ti je ' + ph[1] + ' %. Rješavaj 15 taktičkih zadataka dnevno.', '#z-trening', 'Trening po mjeri']);
      else P.push(['Najviše griješiš u završnici', 'Točnost u završnici ti je ' + ph[2] + ' %. Vježbaj osnovne završnice: kralj i pješak, top i pješak.', '#zadaci-zavrsnica', 'Završnice']);
    }
    const ty = S.ty || {}, err = Object.values(ty).reduce((a, b) => a + b, 0);
    if (err >= 5 && (ty.h || 0) / err >= 0.25) P.push(['Ostavljaš figure da vise', dpPct(ty.h, err) + ' % tvojih grešaka su figure koje protivnik samo uzme. Prije svakog poteza pitaj se: što protivnik sad može uzeti?', '#z-trening', 'Zadaci']);
    if (err >= 5 && ((ty.f || 0) + (ty.t || 0)) / err >= 0.2) P.push(['Propuštaš taktiku', 'Često ne vidiš vilicu ili dobitak figure. Rješavaj zadatke s vilicama i dvostrukim napadom.', '#zadaci', 'Zadaci']);
    if (S.lTime >= 20 || (S.tTr != null && S.tTr >= 30)) P.push(['Gubiš na vrijeme', S.lTime + ' % poraza ti je zbog isteka vremena. Igraj partije s dodatkom (npr. 10+5) i ne razmišljaj predugo u otvaranju.', '#igraj', 'Igraj']);
    if (S.worstO && S.worstO.sc < 0.45) P.push(['Slabo otvaranje: ' + S.worstO.on, 'U njemu imaš samo ' + Math.round(S.worstO.sc * 100) + ' % bodova u ' + S.worstO.n + ' partija. ' + (S.worstO.op ? 'Nauči ga u treneru.' : 'Probaj naučiti otvaranje iz trenera za ' + (S.worstO.s === 'w' ? 'bijele.' : 'crne.')), S.worstO.op ? '#' + S.worstO.op : '#otvaranja', 'Vježbaj']);
    if (CCMOJI.puzzles.length) P.push(['Riješi zadatke iz svojih partija', CCMOJI.puzzles.length + ' pozicija u kojima si pogriješio. Nađi potez koji nisi vidio.', '#z-ccmoji', 'Zadaci']);
    if (!P.length) P.push(['Nastavi ovako', 'Nema velike slabosti. Igraj duže partije i analiziraj svaki poraz.', '#igraj', 'Igraj']);
    return P.slice(0, 5);
  }

  // ---- prikaz
  const dpHere = () => view === 'analysis' && /^#ccduboka$/.test(HASH || '');
  function dpOpen() {
    $('#anBack').setAttribute('href', '#chesscom'); $('#anBack').innerHTML = '&larr; Chess.com';
    $('#anTitle').innerHTML = '';
    const u = ccUser();
    if (!u) { $('#anBody').innerHTML = '<div class="ccm"><div class="page-h"><h1>Dubinska analiza</h1><p>Najprije poveži svoj chess.com račun.</p></div><a class="btn pri" href="#chesscom">Poveži račun ▶</a></div>'; return; }
    if (!DP.data || DP.data.u !== u.toLowerCase()) { DP.run = false; DP.data = dpLoad(u); dpSyncPz(); }
    $('#anBody').innerHTML = '<div class="ccm dp" id="dpRoot"><div class="page-h"><h1>Dubinska analiza</h1><p>Račun <b>' + esc(u) + '</b>: sve tvoje partije, stil igre, stvarna razina i plan treninga.</p></div><div id="dpBody"></div></div>';
    dpPaint();
    if (DP.st !== 'load' && (Date.now() - (DP.data.at || 0) > 600000 || !dpRecs().length)) dpRefresh();
  }
  async function dpRefresh() {
    const u = ccUser(); if (!u) return;
    const tk = ++DP.tk;
    DP.st = 'load'; DP.msg = ''; dpPaint();
    try {
      await dpFetchAll(u.toLowerCase(), DP.data, (i, n) => { if (tk === DP.tk) { DP.mi = i; DP.mn = n; dpPaintLive(); } });
      if (tk !== DP.tk) return;
      DP.data.at = Date.now(); DP.st = 'ok'; dpSave();
    } catch (e) {
      if (tk !== DP.tk) return;
      DP.st = dpRecs().length ? 'ok' : 'err';
      DP.msg = e && e.k === 'nouser' ? 'Taj račun ne postoji na chess.com.' : e && e.k === 'busy' ? 'Chess.com je trenutno zauzet. Probaj za minutu.' : 'Ne mogu doći do chess.com. Provjeri internet i probaj ponovo.';
    }
    dpPaint();
    if (DP.st === 'ok' && DP.data.auto && !DP.run && !DP.paused) dpLoop();
  }
  function dpProgHtml() {
    const R = dpRecs(), tot = R.filter((r) => r.mv || DP.data.e[r.id]).length, done = R.filter((r) => DP.data.e[r.id]).length;
    const left = tot - done, mins = Math.ceil((left * 9) / 60);
    const pc = tot ? Math.round((100 * done) / tot) : 0;
    const state = DP.run ? (dpBusy() ? 'Pauza dok igraš' : 'Analiza radi') : done >= tot ? 'Sve analizirano' : 'Zaustavljeno';
    return '<section class="st-card dp-prog"><div class="dp-ph"><b>Analizirano ' + done + ' od ' + tot + ' partija</b><span class="dp-st ' + (DP.run ? 'on' : '') + '">' + state + '</span></div>' +
      '<div class="dp-bar"><i style="width:' + pc + '%"></i></div>' +
      '<p class="muted small">' + (left > 0 ? 'Još oko ' + (mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' min') + '. Najnovije partije idu prve. Radi i dok koristiš ostatak aplikacije, a kad izađeš iz preglednika stane i poslije nastavi gdje je stala.' : 'Sve partije su pregledane motorom.') +
      (DP.sfNote ? ' Stockfish se nije učitao pa koristim ugrađeni motor (slabija procjena).' : '') + '</p>' +
      '<div class="dp-btns">' + (left > 0 ? (DP.run ? '<button class="btn" data-dp="stop">Pauziraj</button>' : '<button class="btn pri" data-dp="go">Nastavi analizu ▶</button>') : '') +
      ('wakeLock' in navigator ? '<button class="btn' + (DP.wakeOn ? ' on' : '') + '" data-dp="wake" aria-pressed="' + DP.wakeOn + '">' + (DP.wakeOn ? 'Ekran ostaje upaljen ✓' : 'Drži ekran upaljen') + '</button>' : '') +
      '<button class="btn" data-dp="ref">Osvježi partije</button></div></section>';
  }
  const dpBarRow = (lbl, v, max, txt, col) => '<div class="dp-row"><span>' + lbl + '</span><div class="dp-bar sm"><i style="width:' + Math.max(2, Math.min(100, (100 * v) / max)) + '%;' + (col ? 'background:' + col : '') + '"></i></div><b>' + txt + '</b></div>';
  function dpChart(pts, fmt, col) {
    const v = pts.filter((p) => p.v != null);
    if (v.length < 2) return '<p class="muted small">Premalo podataka za graf.</p>';
    const W = 320, H = 120, lo = Math.min(...v.map((p) => p.v)), hi = Math.max(...v.map((p) => p.v)), sp = hi - lo || 1;
    const x = (i) => 4 + (i * (W - 8)) / (pts.length - 1 || 1), y = (val) => H - 18 - ((val - lo) / sp) * (H - 36);
    const d = pts.map((p, i) => (p.v == null ? null : [x(i), y(p.v)])).filter(Boolean);
    const step = Math.max(1, Math.ceil(pts.length / 6));
    return '<svg class="dp-ch" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Graf"><polyline fill="none" stroke="' + col + '" stroke-width="2.5" stroke-linejoin="round" points="' + d.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '"/>' +
      d.map((p) => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.6" fill="' + col + '"/>').join('') +
      '<text x="4" y="12" class="dp-tx">' + fmt(hi) + '</text><text x="4" y="' + (H - 22) + '" class="dp-tx">' + fmt(lo) + '</text>' +
      pts.map((p, i) => (i % step === 0 || i === pts.length - 1 ? '<text x="' + x(i).toFixed(1) + '" y="' + (H - 3) + '" text-anchor="' + (i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle') + '" class="dp-tx">' + dpMon(p.k) + '</text>' : '')).join('') + '</svg>';
  }
  function dpHtml() {
    const R = dpRecs();
    if (DP.st === 'load' && !R.length) return '<section class="st-card"><p><b>Učitavam partije s chess.com…</b></p><p class="muted small">' + (DP.mn ? 'Mjesec ' + DP.mi + ' od ' + DP.mn : 'Tražim popis mjeseci') + '</p><div class="dp-bar"><i style="width:' + (DP.mn ? Math.round((100 * DP.mi) / DP.mn) : 3) + '%"></i></div></section>';
    if (DP.st === 'err' && !R.length) return '<section class="st-card"><p>' + esc(DP.msg) + '</p><button class="btn pri" data-dp="ref">Probaj ponovo</button></section>';
    if (!R.length) return '<section class="st-card"><p>Na ovom računu nema standardnih partija.</p></section>';
    const S = dpStats(R, DP.data.e), tcs = Object.keys(S.tc).sort((a, b) => S.tc[b].n - S.tc[a].n);
    const enough = S.en >= 5, pend = '<p class="muted small">Pojavit će se kad motor pregleda barem 5 partija.</p>';
    const load = DP.st === 'load' ? '<p class="muted small dp-ld">Osvježavam partije: mjesec ' + DP.mi + ' od ' + DP.mn + '…</p>' : DP.msg ? '<p class="muted small">' + esc(DP.msg) + '</p>' : '';
    const sty = S.att >= 62 ? ['Napadački', 'Voliš napad na kralja: puno šahova, žrtava i oštrih partija.'] : S.att <= 38 ? ['Strateški', 'Igraš mirno i pozicijski: duže partije, manje rizika i više završnica.'] : ['Univerzalan', 'Miješaš napad i mirnu igru, ovisno o poziciji.'];
    const M = S.M;
    const why = [['Šahova po partiji', M.ch.toFixed(1)], ['Žrtava figura (po 10 partija)', (M.sc * 10).toFixed(1)], ['Suprotne rokade', Math.round(M.oc * 100) + ' %'], ['Juriš pješaka na kralja (po partiji)', M.sw.toFixed(1)], ['Odlučene u 30 poteza', Math.round(M.sh * 100) + ' %'], ['Pobjede matom', Math.round(M.mt * 100) + ' %'], ['Partije do završnice', Math.round(M.eg * 100) + ' %'], ['Prosječna duljina', Math.round(M.len) + ' poteza']];
    const TYN = { h: 'Ostavljena figura (visi)', f: 'Upao u vilicu', t: 'Propuštena taktika', mm: 'Propušten mat', m: 'Dopušten mat', p: 'Pozicijska greška' };
    const tyT = Object.values(S.ty).reduce((a, b) => a + b, 0) || 1;
    const errN = S.nn[1] + S.nn[2];
    return load + dpProgHtml() +
      '<section class="st-card dp-sum"><h2>Sažetak</h2><div class="dp-big">' +
      '<div><small>Igraš kao</small><b>' + (S.est ? '~' + S.est : '–') + '</b><span>Elo (procjena)</span></div>' +
      '<div><small>Točnost (' + (DP.sfNote ? 'motor' : 'Stockfish') + ')</small><b>' + (S.acc != null ? S.acc + ' %' : '–') + '</b><span>' + S.en + ' partija</span></div>' +
      '<div><small>Točnost (chess.com)</small><b>' + (S.ca != null ? S.ca + ' %' : '–') + '</b><span>' + S.can + ' partija s pregledom</span></div></div>' +
      '<p class="muted small">Procjena spaja tvoje rezultate u ' + (CCM_TC[S.main] || S.main) + ' partijama' + (S.perf ? ' (~' + S.perf + ')' : '') + ' i točnost poteza' + (S.accElo ? ' (~' + S.accElo + ')' : ', kad motor pregleda 10 partija') + '. To je procjena, ne službeni rejting.</p>' +
      '<div class="dp-tcs">' + tcs.map((k) => { const t = S.tc[k]; return '<div><b>' + esc(CCM_TC[k] || k) + '</b><span>' + (t.rat || '–') + '</span><small>' + t.n + ' partija · ' + dpPct(t.w, t.n) + ' % pobjeda</small></div>'; }).join('') + '</div></section>' +
      '<section class="st-card"><h2>Stil igre: ' + sty[0] + '</h2><div class="dp-sty"><span>Strateški</span><div class="dp-scale"><i style="left:' + S.att + '%"></i></div><span>Napadački</span></div><p>' + sty[1] + '</p>' +
      '<div class="dp-why">' + why.map((w) => '<div><span>' + w[0] + '</span><b>' + w[1] + '</b></div>').join('') + '</div></section>' +
      '<section class="st-card"><h2>Otvaranja</h2><div class="dp-ops">' + S.ops.slice(0, 10).map((o) => '<div class="dp-op"><span class="dp-side ' + o.s + '">' + (o.s === 'w' ? 'Bijeli' : 'Crni') + '</span><b>' + esc(o.on) + '</b><small>' + o.n + ' partija · ' + o.w + '-' + o.d + '-' + o.l + (o.oa != null ? ' · točnost u otvaranju ' + o.oa + ' %' : '') + '</small><div class="dp-bar sm"><i style="width:' + Math.round(o.sc * 100) + '%;background:' + (o.sc >= 0.55 ? '#16a34a' : o.sc < 0.45 ? '#dc2626' : '#ca8a04') + '"></i></div><em>' + Math.round(o.sc * 100) + ' %</em>' + (o.op ? '<a class="btn sm" href="#' + o.op + '">Vježbaj ▶</a>' : '') + '</div>').join('') + '</div>' +
      (S.bestO ? '<p class="small">Najbolje ti ide <b>' + esc(S.bestO.on) + '</b> (' + Math.round(S.bestO.sc * 100) + ' %)' + (S.worstO && S.worstO !== S.bestO ? ', a najslabije <b>' + esc(S.worstO.on) + '</b> (' + Math.round(S.worstO.sc * 100) + ' %).' : '.') + '</p>' : '') + '</section>' +
      '<section class="st-card"><h2>Faze igre</h2>' + (enough ? ['Otvaranje', 'Sredina igre', 'Završnica'].map((n, i) => dpBarRow(n, S.ph[i] || 0, 100, S.ph[i] != null ? S.ph[i] + ' %' : '–')).join('') + '<p class="muted small">Točnost tvojih poteza u svakoj fazi. Greške: otvaranje ' + S.ec[0] + ', sredina ' + S.ec[1] + ', završnica ' + S.ec[2] + '.</p>' : pend) + '</section>' +
      '<section class="st-card"><h2>Greške i vrijeme</h2>' + (enough ? '<p>Po partiji: <b>' + (S.nn[2] / S.en).toFixed(1) + '</b> grubih grešaka, <b>' + (S.nn[1] / S.en).toFixed(1) + '</b> grešaka i <b>' + (S.nn[0] / S.en).toFixed(1) + '</b> netočnosti.</p>' +
        Object.keys(TYN).filter((k) => S.ty[k]).sort((a, b) => S.ty[b] - S.ty[a]).map((k) => dpBarRow(TYN[k], S.ty[k], tyT, dpPct(S.ty[k], tyT) + ' %', '#e5862a')).join('') : pend) +
      '<div class="dp-why">' + [['Porazi zbog isteka vremena', S.lTime + ' %'], ['Pobjede na vrijeme', S.wTime + ' %'], ['Partije u kojima si pao ispod 10 % vremena', S.tTr != null ? S.tTr + ' %' : '–'], ['Greške u cajtnotu', enough && errN ? dpPct(S.tt, errN) + ' %' : '–'], ['Porazi predajom', S.lRes + ' %'], ['Porazi matom', S.lMate + ' %']].map((w) => '<div><span>' + w[0] + '</span><b>' + w[1] + '</b></div>').join('') + '</div></section>' +
      '<section class="st-card"><h2>Napredak kroz vrijeme</h2><h3 class="dp-h3">Rejting (' + esc(CCM_TC[S.main] || S.main || '') + ')</h3>' + dpChart(S.mon.map((m) => ({ k: m.k, v: m.rat })), (v) => Math.round(v), '#3a46d1') +
      '<h3 class="dp-h3">Točnost</h3>' + dpChart(S.mon.map((m) => ({ k: m.k, v: m.a })), (v) => Math.round(v) + '%', '#16a34a') +
      '<div class="dp-why">' + [['Najduži niz pobjeda', S.streak], ['Ukupno partija', S.n]].map((w) => '<div><span>' + w[0] + '</span><b>' + w[1] + '</b></div>').join('') + '</div>' +
      [['Najbolja partija', S.bestG], ['Najslabija partija', S.worstG]].filter((x) => x[1]).map((x) => '<p class="small">' + x[0] + ': protiv <b>' + esc(x[1][0].o) + '</b>, točnost ' + x[1][1].a + ' % ' + (x[1][0].url ? '<a href="' + esc(x[1][0].url) + '" target="_blank" rel="noopener">otvori na chess.com ↗</a>' : '') + '</p>').join('') + '</section>' +
      '<section class="st-card"><h2>Tvoj plan treninga</h2><ol class="dp-plan">' + dpPlan(S).map((p) => '<li><b>' + esc(p[0]) + '</b><p>' + esc(p[1]) + '</p><a class="btn sm" href="' + p[2] + '">' + esc(p[3]) + ' ▶</a></li>').join('') + '</ol></section>' +
      '<section class="st-card"><h2>Zadaci iz tvojih partija</h2>' + (CCMOJI.puzzles.length ? '<p>' + CCMOJI.puzzles.length + ' pozicija u kojima si odigrao slabiji potez. Nađi bolji.</p><a class="btn pri" href="#z-ccmoji">Rješavaj ▶</a>' : '<p class="muted small">Zadaci se pojavljuju dok motor pregledava partije.</p>') + '</section>' +
      dpFriendHtml(S);
  }
  // ---- usporedba s prijateljem (brza statistika zadnjih 12 mjeseci)
  function dpFriendHtml(S) {
    const F = DP.fr;
    let body = '<form class="dp-fr" data-dpf><input id="dpFrIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Korisničko ime prijatelja" aria-label="Korisničko ime prijatelja" value="' + esc(F ? F.u : '') + '"><button class="btn pri" type="submit">Usporedi</button></form>';
    if (DP.frSt === 'load') body += '<p class="muted small">Učitavam partije prijatelja…</p>';
    else if (DP.frErr) body += '<p class="small">' + esc(DP.frErr) + '</p>';
    else if (F && F.S) {
      const A = S, B = F.S, me = esc(ccUser()), fr = esc(F.u);
      const row = (n, a, b, hi) => { const an = parseFloat(a), bn = parseFloat(b), w = isNaN(an) || isNaN(bn) || an === bn ? 0 : (hi ? an > bn : an < bn) ? 1 : 2; return '<tr><th>' + n + '</th><td class="' + (w === 1 ? 'win' : '') + '">' + a + '</td><td class="' + (w === 2 ? 'win' : '') + '">' + b + '</td></tr>'; };
      const sty = (x) => (x.att >= 62 ? 'Napadački' : x.att <= 38 ? 'Strateški' : 'Univerzalan');
      const tcs = Array.from(new Set(Object.keys(A.tc).concat(Object.keys(B.tc)))).filter((k) => CCM_TC[k]);
      body += '<table class="dp-cmp"><thead><tr><th></th><th>' + me + '</th><th>' + fr + '</th></tr></thead><tbody>' +
        tcs.map((k) => row('Rejting ' + CCM_TC[k], (A.tc[k] && A.tc[k].rat) || '–', (B.tc[k] && B.tc[k].rat) || '–', true)).join('') +
        row('Pobjede', dpPct(dpW(A), A.n) + ' %', dpPct(dpW(B), B.n) + ' %', true) +
        row('Točnost (chess.com)', A.ca != null ? A.ca + ' %' : '–', B.ca != null ? B.ca + ' %' : '–', true) +
        row('Porazi na vrijeme', A.lTime + ' %', B.lTime + ' %', false) +
        row('Šahova po partiji', A.M.ch.toFixed(1), B.M.ch.toFixed(1), true) +
        '<tr><th>Stil</th><td>' + sty(A) + '</td><td>' + sty(B) + '</td></tr>' +
        '<tr><th>Omiljeno otvaranje</th><td>' + esc(A.ops[0] ? A.ops[0].on : '–') + '</td><td>' + esc(B.ops[0] ? B.ops[0].on : '–') + '</td></tr>' +
        '<tr><th>Partija</th><td>' + A.n + '</td><td>' + B.n + ' (12 mj.)</td></tr></tbody></table><p class="muted small">Zelenom je označeno tko je bolji. Za prijatelja ne pokrećem motor, pa se uspoređuje točnost koju daje chess.com.</p>';
    }
    return '<section class="st-card"><h2>Usporedba s prijateljem</h2>' + body + '</section>';
  }
  const dpW = (S) => Object.values(S.tc).reduce((s, t) => s + t.w, 0);
  async function dpFriend(raw) {
    const u = ccClean(raw);
    if (!u) { DP.frErr = 'Upiši ispravno korisničko ime.'; dpPaint(); return; }
    DP.frSt = 'load'; DP.frErr = ''; DP.fr = { u }; dpPaint();
    try {
      const st = await dpFetchAll(u.toLowerCase(), { m: {} }, null, 12);
      const R = []; for (const k in st.m) R.push(...st.m[k].g);
      R.sort((a, b) => b.t - a.t);
      if (!R.length) throw { k: 'empty' };
      DP.fr = { u, S: dpStats(R, {}) }; DP.frSt = 'ok';
    } catch (e) { DP.frSt = ''; DP.frErr = e && e.k === 'nouser' ? 'Taj račun ne postoji na chess.com.' : e && e.k === 'empty' ? 'Taj igrač nema standardnih partija u zadnjih godinu dana.' : 'Ne mogu doći do chess.com. Probaj ponovo.'; }
    dpPaint();
  }
  function dpPaint() {
    const b = $('#dpBody');
    if (!dpHere() || !b) { dpPill(); return; }
    const fi = $('#dpFrIn'), fv = fi ? fi.value : null, foc = fi && document.activeElement === fi;
    b.innerHTML = dpHtml();
    if (fv != null && $('#dpFrIn')) { $('#dpFrIn').value = fv; if (foc) $('#dpFrIn').focus(); }
    $$('[data-dp]', b).forEach((x) => { x.onclick = () => { const a = x.dataset.dp; if (a === 'go') { DP.paused = false; DP.data.auto = true; dpSave(); dpLoop(); dpPaint(); } else if (a === 'stop') { DP.data.auto = false; dpStop(); } else if (a === 'ref') dpRefresh(); else if (a === 'wake') { DP.wakeOn = !DP.wakeOn; dpWakeSync(); dpPaint(); } }; });
    const f = $('[data-dpf]', b); if (f) f.onsubmit = (e) => { e.preventDefault(); dpFriend($('#dpFrIn').value); };
    dpPill();
  }
  // osvježavanje dok analiza radi: samo traka napretka, cijela stranica najviše svakih 15 s
  let dpFull = 0;
  function dpPaintLive() {
    dpPill();
    if (!dpHere()) return;
    const fi = $('#dpFrIn');
    if (fi && document.activeElement === fi) return;
    if (Date.now() - dpFull > 15000 || !DP.run || DP.st === 'load') { dpFull = Date.now(); dpPaint(); return; }
    const p = $('.dp-prog'); if (p) { const t = document.createElement('div'); t.innerHTML = dpProgHtml(); p.replaceWith(t.firstChild); dpPaintBind(); }
  }
  function dpPaintBind() { const b = $('#dpBody'); if (!b) return; $$('.dp-prog [data-dp]', b).forEach((x) => { x.onclick = () => { const a = x.dataset.dp; if (a === 'go') { DP.paused = false; DP.data.auto = true; dpSave(); dpLoop(); dpPaint(); } else if (a === 'stop') { DP.data.auto = false; dpStop(); } else if (a === 'ref') dpRefresh(); else if (a === 'wake') { DP.wakeOn = !DP.wakeOn; dpWakeSync(); dpPaint(); } }; }); }
  // mala oznaka napretka na svim stranicama dok analiza radi
  function dpPill() {
    let el = $('#dpPill');
    const show = DP.run && DP.data && !dpHere();
    if (!show) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('a'); el.id = 'dpPill'; el.className = 'dp-pill'; el.href = '#ccduboka'; document.body.appendChild(el); }
    const R = dpRecs(), tot = R.filter((r) => r.mv || DP.data.e[r.id]).length, done = R.filter((r) => DP.data.e[r.id]).length;
    el.hidden = false;
    el.innerHTML = '<i></i>Analiza ' + done + '/' + tot;
  }
  // pri pokretanju: nastavi analizu ako je ostala nedovršena
  setTimeout(() => {
    try {
      const u = ccUser();
      if (!u || DP.run) return;
      if (!DP.data) { DP.data = dpLoad(u); dpSyncPz(); }
      if (DP.data.auto && dpRecs().some((r) => r.mv && !DP.data.e[r.id])) dpLoop();
    } catch (e) { /* */ }
  }, 5000);
