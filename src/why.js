// Zašto se potez igra: razlozi koji se provjere na ploči (dopuna automatskih objašnjenja)
function axWhy(before, m, after, info) {
  var us = before.turn, W = us === 'w', en = W ? 'b' : 'w', t = m.piece.toLowerCase(), out = [], ply = info.ply != null ? info.ply : 20;
  // polja iz perspektive igrača: za crnog se redovi zrcale, pa ista pravila vrijede za obje strane
  function ix(n) { var r = 8 - +n[1]; return (W ? r : 7 - r) * 8 + 'abcdefgh'.indexOf(n[0]); }
  function nm(n) { return sqName(ix(n)); }
  function own(n) { var p = after.b[ix(n)]; return p && (p === p.toUpperCase()) === W ? p.toLowerCase() : ''; }
  function opp(n) { var p = after.b[ix(n)]; return p && (p === p.toUpperCase()) !== W ? p.toLowerCase() : ''; }
  function mine(p) { return p && (p === p.toUpperCase()) === W; }
  function find(ch) { for (var i = 0; i < 64; i++) if (after.b[i] === ch) return i; return -1; }
  var rel = function (i) { return 'abcdefgh'[i & 7] + (W ? 8 - (i >> 3) : (i >> 3) + 1); };
  var T = rel(m.to), F = rel(m.from), sq = sqName(m.to), f = m.to & 7;
  var OK = find(W ? 'k' : 'K'), MK = find(W ? 'K' : 'k'), okRel = OK >= 0 ? rel(OK) : '', mkRel = MK >= 0 ? rel(MK) : '';
  var add = function (x) { if (out.length < 3 && out.indexOf(x) < 0) out.push(x); };
  // odgovor na šah
  if (inCheck(before)) { add(t === 'k' ? 'Kralj se miče iz šaha.' : AX_NAME[t] + ' staje na put i zaklanja kralja od šaha.'); if (t === 'k') return out; }
  // napadnuta figura odlazi
  var hitBy = axAttackers(before, m.from, en), hitMin = hitBy.length ? Math.min.apply(null, hitBy.map(function (x) { return AX_VAL[x]; })) : 99;
  if (t !== 'p' && t !== 'k' && hitBy.length && (hitMin < AX_VAL[t] || !axAttackers(before, m.from, us).length) && !axAttackers(after, m.to, en).length) add(AX_NAME[t] + (t === 'q' ? ' je bila napadnuta, pa se sklanja' : ' je bio napadnut, pa se sklanja') + ' na sigurno polje ' + sq + '.');
  // obrana napadnute figure ili pješaka
  var s2 = { b: after.b, turn: us, castle: '', ep: -1 }, i, p;
  for (i = 0; i < 64 && t !== 'k'; i++) {
    p = after.b[i];
    if (!mine(p) || i === m.to || p.toLowerCase() === 'k') continue;
    var at = axAttackers(before, i, en); if (!at.length) continue;
    var d0 = axAttackers(before, i, us).length, d1 = axAttackers(after, i, us).length;
    if (d1 > d0 && d0 < at.length && axAttackers(after, i, en).length && Math.min.apply(null, at.map(function (x) { return AX_VAL[x]; })) >= AX_VAL[p.toLowerCase()]) { add((d0 ? 'Dodatno čuva ' : 'Čuva ') + AX_ACC[p.toLowerCase()] + ' na ' + sqName(i) + ', kojeg protivnik napada.'.replace('kojeg', p.toLowerCase() === 'q' ? 'koju' : 'kojeg')); break; }
  }
  // vezivanje
  if (t === 'b' || t === 'r' || t === 'q') for (var d = 0; d < 8; d++) {
    var dg = AX_DIRS[d][0] !== 0 && AX_DIRS[d][1] !== 0; if ((t === 'b' && !dg) || (t === 'r' && dg)) continue;
    var r = (m.to >> 3) + AX_DIRS[d][0], c = f + AX_DIRS[d][1], first = -1, sec = -1;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) { if (after.b[r * 8 + c]) { if (first < 0) first = r * 8 + c; else { sec = r * 8 + c; break; } } r += AX_DIRS[d][0]; c += AX_DIRS[d][1]; }
    if (first < 0 || sec < 0 || mine(after.b[first]) || mine(after.b[sec])) continue;
    var a = after.b[first].toLowerCase(), z = after.b[sec].toLowerCase();
    if (a === 'p') continue;
    if (z === 'k') add('Vezuje ' + AX_ACC[a] + ' na ' + sqName(first) + ' za kralja, pa se ' + (a === 'q' ? 'ona' : 'on') + ' ne smije maknuti s te linije.');
    else if (z === 'q' && t !== 'q' && a !== 'k') add('Vezuje ' + AX_ACC[a] + ' na ' + sqName(first) + ': ako se makne, otvara se napad na damu.');
  }
  if (t === 'p') {
    var rk = +T[1], fl = T[0], up = W ? -8 : 8, hits = [];
    [-1, 1].forEach(function (dc) { if (f + dc < 0 || f + dc > 7) return; var q = m.to + up + dc, x = after.b[q]; if (x && !mine(x) && x.toLowerCase() === 'p') hits.push(q); });
    if (hits.length) add('Udara na pješaka ' + sqName(hits[0]) + (fl >= 'c' && fl <= 'f' ? ' i traži otvaranje centra.' : ' i želi otvoriti liniju.'));
    if (T === 'g3' && own('f1') === 'b') add('Sprema lovca na ' + nm('g2') + ', odakle gleda cijelu dugu dijagonalu.');
    if (T === 'b3' && own('c1') === 'b') add('Sprema lovca na ' + nm('b2') + ', na dugu dijagonalu.');
    if (T === 'e3' && own('f1') === 'b') add(own('d4') === 'p' ? 'Čuva pješaka ' + nm('d4') + ' i otvara put lovcu ' + nm('f1') + '.' : 'Otvara put lovcu ' + nm('f1') + '.');
    if (T === 'd3') { if (own('e4') === 'p') add('Čuva pješaka ' + nm('e4') + (own('c1') === 'b' ? ' i otvara put lovcu ' + nm('c1') + '.' : '.')); else if (own('c1') === 'b') add('Otvara put lovcu ' + nm('c1') + '.'); }
    if (T === 'c3') { if (own('d4') === 'p') add('Podupire pješaka ' + nm('d4') + '.'); else if (own('d2') === 'p' && own('e4') === 'p') add('Priprema pješaka na ' + nm('d4') + ', da u centru stoje dva pješaka.'); }
    if (T === 'f3' && own('e4') === 'p') add('Čvrsto čuva pješaka ' + nm('e4') + ' i ne pušta figure na ' + nm('g4') + '.');
    if (T === 'h3' && opp('g4') !== 'b' && (opp('c8') === 'b' || opp('d7') === 'b' || opp('f6') === 'n')) add('Ne pušta protivnikove figure na ' + nm('g4') + '.');
    if (T === 'h3' && !out.length && mkRel === 'g1') add('Daje kralju izlaz, da ne dobije mat na zadnjem redu.');
    if (T === 'a3' && !hits.length && (opp('f8') === 'b' || opp('c6') === 'n' || opp('e7') === 'b')) add('Ne pušta protivnikove figure na ' + nm('b4') + (own('b2') === 'p' ? ' i može pripremiti ' + (W ? 'b4' : '...b5') + '.' : '.'));
    if (T === 'a4' && opp('b7') === 'p') add('Uzima prostor i otežava protivniku pješaka na ' + nm('b5') + '.');
    if (T === 'b4' && !out.length) add('Uzima prostor na damskom krilu.');
    if (T === 'f4' && !out.length) add('Uzima prostor na kraljevu krilu' + (own('e5') === 'p' ? ' i podupire pješaka ' + nm('e5') + '.' : '.'));
    if ((T === 'h4' || T === 'h5') && opp('g6') === 'p' && (okRel === 'g8' || okRel === 'h8') && !hits.length) add('Kreće prema protivnikovu kralju: cilj je otvoriti h-liniju za topa.');
    if ((T === 'g4' || T === 'g5') && !out.length && okRel >= 'f' && okRel[1] === '8' && okRel !== 'e8') add('Pješački juriš prema protivnikovu kralju.');
    if (rk === 5 && !out.length && fl >= 'c' && fl <= 'f') add('Uzima prostor i stišće protivnikove figure.');
    if (F === 'e2' && T === 'e4' && !hits.length && ply > 1) add('Zauzima centar i otvara put lovcu ' + nm('f1') + ' i dami.');
    if (F === 'd2' && T === 'd4' && !hits.length && ply > 1) add('Zauzima centar i otvara put lovcu ' + nm('c1') + '.');
    if (T === 'e6' || T === 'd6') add('Pješak je duboko u protivnikovoj polovici i razdvaja njegove figure.');
    if (F === 'c2' && T === 'c4' && !out.length) add('Pritišće polje ' + nm('d5') + ' sa strane.');
  } else if (t === 'n') {
    if (+T[1] === 5 || +T[1] === 6) {
      var safe = true; [-1, 1].forEach(function (dc) { var cc = f + dc; if (cc < 0 || cc > 7) return; for (var q = m.to + (W ? -8 : 8) + dc; q >= 0 && q < 64; q += W ? -8 : 8) if (after.b[q] === (W ? 'p' : 'P')) safe = false; });
      if (safe && axAttackers(after, m.to, us).length) add('Konj ovdje stoji jako: nijedan protivnikov pješak ga ne može otjerati.');
    }
    pressure('n');
    if (T === 'f3' && F === 'g1') add('Gleda prema ' + nm('e5') + ' i ' + nm('d4') + ' i približava rokadu.');
    if (T === 'c3' && F === 'b1') add('Pojačava kontrolu polja ' + nm('d5') + ' i ' + nm('e4') + '.');
    if (T === 'd2' && F === 'b1') add(own('c3') === 'p' || own('c2') === 'p' ? 'Na ' + sq + ' ne zatvara put pješaku c.' : 'Odavde može dalje na ' + nm('f3') + ', ' + nm('b3') + ' ili ' + nm('c4') + '.');
    if (T === 'e2' && F === 'g1') add('Na ' + sq + ' ne smeta pješaku f i može dalje na ' + nm('g3') + ' ili ' + nm('f4') + '.');
    if (T === 'g3') add('Približava se kraljevu krilu i gleda prema ' + nm('f5') + ' i ' + nm('h5') + '.');
  } else if (t === 'b') {
    if (T === 'c4' && opp('f7') === 'p' && !after.b[ix('d5')] && !after.b[ix('e6')]) add('Gleda ravno prema ' + nm('f7') + ', najosjetljivijem polju uz kralja.');
    if (T === 'b5' && opp('c6') === 'n' && !out.length) add('Pritišće konja ' + nm('c6') + ', koji čuva centar.');
    if (T === 'g2') add('Na dugoj dijagonali pritišće centar' + (mkRel === 'g1' || mkRel === 'e1' ? ' i čuva kraljevo krilo.' : '.'));
    if (T === 'b2') add('S duge dijagonale pritišće centar i protivnikovo kraljevo krilo.');
    if (T === 'd3' && opp('h7') === 'p' && !after.b[ix('e4')] && !after.b[ix('f5')] && !after.b[ix('g6')]) add('Gleda prema ' + nm('h7') + ', gdje se protivnikov kralj obično skriva.');
    if (T === 'f4' && own('e2') === 'p') add('Izlazi prije pješaka e, da ne ostane zatvoren iza njega.');
    if (T === 'f4' && own('d4') === 'p' && !out.length) add('Pojačava kontrolu polja ' + nm('e5') + '.');
    if (T === 'e3' && own('d4')) add('Podupire ' + nm('d4') + ' i otvara put topu prema c-liniji ili d-liniji.');
    pressure('b');
    if (T === 'e2' && F === 'f1') add('Skroman, ali siguran razvoj: lovac nikome ne smeta.');
    if (T === 'd2' && F === 'c1') add('Miran razvoj koji oslobađa prvi red za topove.');
    if (T === 'e6' || T === 'd7') void 0;
  } else if (t === 'r') {
    var en1 = '', ownP = false, enP = false;
    for (i = 0; i < 8; i++) { p = after.b[i * 8 + f]; if (!p) continue; if (mine(p)) { if (p.toLowerCase() === 'p') ownP = true; } else { if (p.toLowerCase() === 'p') enP = true; if (p.toLowerCase() === 'q' || p.toLowerCase() === 'k') en1 = p.toLowerCase(); } }
    var L = 'abcdefgh'[f];
    if (!ownP && !enP) add('Zauzima otvorenu ' + L + '-liniju, najbolje mjesto za topa.');
    else if (!ownP) add('Pritišće niz poluotvorenu ' + L + '-liniju.');
    if (en1 && !out.length) add('Staje nasuprot ' + (en1 === 'q' ? 'dami' : 'kralju') + ' na ' + L + '-liniji. Kad se linija otvori, to će smetati.');
    if (T === 'e1' && own('e4') === 'p') add('Čuva ' + nm('e4') + ' i podupire napredovanje pješaka e.');
    if (T === 'b1' && own('b2') === 'p') add('Podupire napredovanje pješaka b.');
    if (T === 'c1' && !out.length) add('Priprema se za otvaranje c-linije.');
    if (T === 'd1' && !out.length) add('Podupire centar niz d-liniju.');
  } else if (t === 'q') {
    if (T === 'd2' && own('e3') === 'b' && (opp('g7') === 'b' || opp('h6') === 'p')) add(opp('g7') === 'b' ? 'S lovcem na ' + nm('e3') + ' sprema ' + (W ? 'Bh6' : '...Bh3') + ' i zamjenu lovca koji čuva kralja.' : 'S lovcem na ' + nm('e3') + ' gleda prema ' + nm('h6') + '.');
    pressure('q');
    if (/Q/i.test(after.castle || '') && mkRel === 'e1' && !after.b[ix('b1')] && !after.b[ix('c1')] && !after.b[ix('d1')] && (after.castle.indexOf(W ? 'Q' : 'q') >= 0)) add('Oslobađa mjesto za dugu rokadu.');
    if (+T[1] === 2 && mkRel === 'g1' && !after.b[ix('b1')] && !after.b[ix('c1')] && !after.b[ix('d1')] && !after.b[ix('e1')]) add('Povezuje topove, koji se sad međusobno čuvaju.');
    if (T === 'c2' && !out.length) add('Pojačava kontrolu polja ' + nm('e4') + '.');
    if (T === 'e2' && !out.length) add('Stoji mirno iza pješaka i podupire e-liniju.');
  } else if (t === 'k') {
    if (T === 'b1' && F === 'c1') add('Kralj se miče s c-linije i čuva pješaka ' + nm('a2') + '.');
    else if (T === 'h1' && F === 'g1') add('Kralj se miče s dijagonale i oslobađa ' + nm('g1') + ' za figure.');
  }
  // priprema rokade
  if ((t === 'n' || t === 'b') && +F[1] === 1 && out.length < 2 && mkRel === 'e1' && (after.castle || '').indexOf(W ? 'K' : 'k') >= 0 && !after.b[ix('f1')] && !after.b[ix('g1')] && !axAttackers(after, ix('f1'), en).length && !axAttackers(after, ix('g1'), en).length && !axAttackers(after, MK, en).length) add('Sad je put za kratku rokadu slobodan.');
  return out;
  function pressure(k) {
    if (out.length > 1) return;
    pseudo(s2).some(function (x) {
      if (x.from !== m.to) return false; var tp = after.b[x.to];
      if (!tp || mine(tp) || tp.toLowerCase() === 'k') return false;
      var tl = tp.toLowerCase(); if (AX_VAL[tl] > AX_VAL[k] || !axAttackers(after, x.to, en).length) return false; // te napade već opisuje osnovni dio
      var tn = sqName(x.to), ff = x.to & 7; if (out.some(function (o) { return o.indexOf(tn) >= 0; }) || (tl === 'p' && (ff === 0 || ff === 7))) return false;
      add('Pritišće ' + AX_ACC[tl] + ' na ' + sqName(x.to) + '.'); return true;
    });
  }
}
// ručna objašnjenja po poziciji: vrijede i kad se do pozicije dođe drugim redoslijedom
function axHash(s) { var a = 0xdeadbeef, b = 0x41c6ce57, i, c; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
