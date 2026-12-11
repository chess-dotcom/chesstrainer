const { chromium } = require('playwright'); const E = require('./engine.js');
const U = 'file:///home/claude/chesstrainer/index.html';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  ✗', m); } else console.log('  ✓', m); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const OPEN = [['e4','c5','Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6'],['d4','d5','c4','e6','Nc3','Nf6'],['e4','e5','Nf3','Nc6','Bc4','Bc5'],['e4','c6','d4','d5','e5','Bf5']];
let seq = 1000;
function game(me, opp, meWhite, month, k) {
  let s = E.parseFen(E.START_FEN); const sans = [];
  const op = OPEN[k % OPEN.length];
  for (const san of op) { const m = E.parseSan(s, san); sans.push(E.sanOf(s, m, E.legalMoves(s))); s = E.apply(s, m); }
  const N = 24 + Math.floor(rnd() * 40);
  while (sans.length < N) { const lm = E.legalMoves(s); if (!lm.length) break; const caps = lm.filter((m) => s.b[m.to]); const m = caps.length && rnd() < 0.6 ? caps[Math.floor(rnd() * caps.length)] : lm[Math.floor(rnd() * lm.length)]; sans.push(E.sanOf(s, m, lm)); s = E.apply(s, m); }
  const r = rnd(), myRes = r < 0.45 ? 'win' : r < 0.85 ? ['resigned','timeout','checkmated'][k % 3] : 'agreed';
  const opRes = myRes === 'win' ? ['resigned','timeout','checkmated'][k % 3] : myRes === 'agreed' ? 'agreed' : 'win';
  const W = meWhite ? [me, 900 + k * 3, myRes] : [opp, 950, opRes], B = meWhite ? [opp, 950, opRes] : [me, 900 + k * 3, myRes];
  const res = W[2] === 'win' ? '1-0' : B[2] === 'win' ? '0-1' : '1/2-1/2';
  const clk = { w: 300, b: 300 }; let mt = '';
  sans.forEach((san, i) => { const sd = i % 2 ? 'b' : 'w'; clk[sd] = Math.max(1, clk[sd] - 2 - (i % 9)); const t = clk[sd]; mt += (i % 2 ? '' : (i / 2 + 1) + '. ') + san + ' {[%clk 0:' + String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0') + ']} '; });
  const id = ++seq;
  const pgn = '[Event "Live Chess"]\n[Site "Chess.com"]\n[White "' + W[0] + '"]\n[Black "' + B[0] + '"]\n[Result "' + res + '"]\n[ECOUrl "https://www.chess.com/openings/' + ['Sicilian-Defense-Najdorf','Queens-Gambit-Declined','Italian-Game','Caro-Kann-Defense-Advance'][k % 4] + '"]\n\n' + mt + res;
  return { url: 'https://www.chess.com/game/live/' + id, pgn, time_control: '300', end_time: Math.floor(Date.UTC(2026, month, 1 + (k % 27), 12) / 1000), rated: true, rules: 'chess', time_class: 'blitz', accuracies: k % 2 ? { white: 70 + (k % 10), black: 65 + (k % 7) } : undefined,
    white: { username: W[0], rating: W[1], result: W[2] }, black: { username: B[0], rating: B[1], result: B[2] } };
}
const DATA = {};
for (const [user, nm] of [['testkid', 'TestKid'], ['frend', 'Frend']]) {
  DATA[user] = {};
  for (let mo = 8; mo <= 11; mo++) { const key = '2026/' + String(mo).padStart(2, '0'); DATA[user][key] = []; for (let k = 0; k < (user === 'testkid' ? 6 : 4); k++) DATA[user][key].push(game(nm, 'opp' + k, k % 2 === 0, mo - 1, k + mo)); }
}
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[390, 844]]) {
    console.log('== ' + w);
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { if (!localStorage.getItem('sah-trener-igraci')) localStorage.setItem('sah-trener-igraci', JSON.stringify({ list: ['Test'], cur: 'Test' })); } catch (e) {} });
    await p.route('https://cdnjs.cloudflare.com/**', (r) => r.abort());
    await p.route('https://fonts.googleapis.com/**', (r) => r.abort());
    await p.route('https://api.chess.com/**', (route) => {
      const m = /\/pub\/player\/([^/]+)\/games\/(archives|\d{4}\/\d{2})$/.exec(route.request().url());
      const D = m && DATA[m[1]];
      if (!D) return route.fulfill({ status: 404, body: '{}' });
      if (m[2] === 'archives') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ archives: Object.keys(D).map((k) => 'https://api.chess.com/pub/player/' + m[1] + '/games/' + k) }) });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ games: D[m[2]] || [] }) });
    });
    await p.goto(U + '#chesscom'); await p.waitForTimeout(1500);
    await p.fill('#ccUser', 'TestKid');
    const btn = await p.$('#ccForm button[type=submit], #ccForm button');
    if (btn) await btn.click(); await p.waitForTimeout(2500);
    ok(await p.$('.dp-cta'), 'gumb za dubinsku analizu na chess.com stranici');
    await p.click('.dp-cta'); await p.waitForTimeout(3000); if (!(await p.$('#dpBody'))) { console.log('DBG', errs, await p.evaluate(() => location.hash + ' | ' + document.querySelector('#anBody').innerText.slice(0, 300))); process.exit(1); }
    const t1 = await p.textContent('#dpBody');
    ok(/Analizirano \d+ od 24/.test(t1), 'brojač: ' + (t1.match(/Analizirano \d+ od \d+/) || [''])[0]);
    ok(/Stil igre/.test(t1) && /Otvaranja/.test(t1) && /Sažetak/.test(t1), 'brza statistika odmah');
    // čekaj motor (ugrađeni, jer je CDN blokiran)
    for (let i = 0; i < 60; i++) { const t = await p.textContent('#dpBody'); const n = +((t.match(/Analizirano (\d+)/) || [0, 0])[1]); if (n >= 6) break; await p.waitForTimeout(3000); }
    await p.evaluate(() => { location.hash = '#zadaci'; }); await p.waitForTimeout(800);
    console.log('PILL', await p.evaluate(() => { const e = document.querySelector('#dpPill'); if (!e) return 'nema'; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return [e.hidden, cs.display, cs.visibility, cs.opacity, r.x, r.y, r.width, r.height, e.parentElement.tagName].join(' '); })); ok(await p.isVisible('#dpPill'), 'oznaka napretka na drugoj stranici: ' + (await p.textContent('#dpPill').catch(() => '')));
    await p.evaluate(() => { location.hash = '#ccduboka'; }); await p.waitForTimeout(16500);
    const t2 = await p.textContent('#dpBody');
    ok(/Najviše griješiš|Ostavljaš|Propuštaš|Gubiš|Slabo otvaranje|Riješi zadatke|Nastavi ovako/.test(t2), 'plan treninga');
    ok(/Otvaranje\s*[\d.]+ %/.test(t2), 'faze igre izračunate');
    ok(/Točnost \((?:Stockfish|motor)\)\s*[\d.]+ %/.test(t2), 'točnost: ' + (t2.match(/Točnost \((?:Stockfish|motor)\)\s*[\d.]+ %/) || [''])[0]);
    ok(/Točnost \(chess.com\)\s*[\d.]+ %/.test(t2), 'chess.com točnost');
    ok(await p.$('.dp-ch'), 'graf napretka');
    await p.fill('#dpFrIn', 'Frend'); await p.click('[data-dpf] button'); await p.waitForTimeout(2500);
    ok(/Rejting Blitz/.test(await p.textContent('#dpBody')), 'usporedba s prijateljem');
    await p.fill('#dpFrIn', 'nemapostoji'); await p.click('[data-dpf] button'); await p.waitForTimeout(2000);
    ok(/ne postoji/.test(await p.textContent('#dpBody')), 'nepostojeći prijatelj');
    const hs = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    ok(!hs, 'bez horizontalnog skrola');
    await p.screenshot({ path: 'dp_' + w + '.png', fullPage: true });
    const pz = await p.$('a[href="#z-ccmoji"]');
    if (pz) { await p.evaluate(() => { location.hash = '#z-ccmoji'; }); await p.waitForTimeout(1500); ok(/Pronađi bolji potez|na potezu/.test(await p.textContent('#pzCoach')), 'zadatak iz vlastite partije se otvara'); }
    else ok(false, 'nema zadataka iz partija');
    // pauza i nastavak nakon ponovnog učitavanja
    await p.evaluate(() => { location.hash = '#ccduboka'; }); await p.waitForTimeout(1500);
    const st = await p.$('[data-dp="stop"]'); if (st) await st.click();
    const before = +((await p.textContent('#dpBody')).match(/Analizirano (\d+)/) || [0, 0])[1];
    await p.reload(); await p.waitForTimeout(2500);
    await p.evaluate(() => { location.hash = '#ccduboka'; }); await p.waitForTimeout(2500);
    const after = +((await p.textContent('#dpBody')).match(/Analizirano (\d+)/) || [0, 0])[1];
    ok(after >= before && before > 0, 'napredak zapamćen nakon ponovnog učitavanja (' + before + ' → ' + after + ')');
    ok(!errs.length, 'bez JS grešaka ' + JSON.stringify(errs.slice(0, 3)));
    await p.close();
  }
  await b.close();
  console.log(fails ? 'GREŠAKA: ' + fails : 'SVE OK');
})();
