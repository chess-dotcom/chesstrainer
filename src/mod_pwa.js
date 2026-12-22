  // =========================================================
  // Instalacija na mobitel i rad bez interneta (samo na pravoj stranici, ne u Claude prikazu)
  // =========================================================
  const PWA = { ok: !IN_FRAME && 'serviceWorker' in navigator && (/\.github\.io$/.test(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)), ev: null };
  const pwaIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const pwaIn = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const pwaPhone = () => pwaIos || /Android/.test(navigator.userAgent);
  function pwaPaint() {
    const m = $('#homeMore');
    if (!m || !PWA.ok) return;
    let el = $('#pwaCard'), later = 0;
    try { later = +localStorage.getItem('sah-pwa-kasnije') || 0; } catch (e) { /* */ }
    if (pwaIn() || Date.now() < later || !(PWA.ev || pwaPhone())) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('section');
    el.id = 'pwaCard'; el.className = 'pwa-card';
    el.innerHTML = '<span class="pwa-ic">' + PIECE_SVG.bN + '</span><div><b>Instaliraj na ' + (pwaPhone() ? 'mobitel' : 'računalo') + '</b><small>Ikona na početnom ekranu i rad bez interneta.</small></div>' +
      '<div class="pwa-b"><button class="btn pri" type="button" data-pwa="da">Instaliraj</button><button class="btn" type="button" data-pwa="ne">Ne sada</button></div>';
    m.before(el);
    $('[data-pwa="da"]', el).onclick = pwaGo;
    $('[data-pwa="ne"]', el).onclick = () => { try { localStorage.setItem('sah-pwa-kasnije', String(Date.now() + 14 * 864e5)); } catch (e) { /* */ } el.remove(); };
  }
  async function pwaGo() {
    if (PWA.ev) {
      const ev = PWA.ev; PWA.ev = null;
      try { ev.prompt(); await ev.userChoice; } catch (e) { /* */ }
      return;
    }
    if (!pwaIos) { PWA.shut = false; PWA.open = true; pwaScreen(true); return; }
    const head = '<div class="sh-h"><b>Instaliraj na mobitel</b><button class="icon-btn sh-x" data-close aria-label="Zatvori">✕</button></div>';
    openSheet(head + (pwaIos
      ? '<ol class="pwa-ol"><li>Otvori ovu stranicu u <b>Safariju</b>.</li><li>Dodirni <b>Dijeli</b> (kvadrat sa strelicom prema gore).</li><li>Odaberi <b>Dodaj na početni zaslon</b>, pa <b>Dodaj</b>.</li></ol>' +
        '<p class="pwa-n"><b>Prije toga spremi napredak.</b> Na iPhoneu instalirana aplikacija kreće od nule. Na stranici Napredak, pod „Spremanje napretka“, kopiraj kod i zalijepi ga u instaliranoj aplikaciji.</p><a class="btn pri" href="#napredak" data-close>Otvori Napredak ▶</a>'
      : '<ol class="pwa-ol"><li>Otvori ovu stranicu u <b>Chromeu</b>.</li><li>Dodirni izbornik <b>⋮</b> gore desno.</li><li>Odaberi <b>Dodaj na početni zaslon</b>, pa <b>Instaliraj</b>.</li></ol><p class="pwa-n">Tvoj napredak ostaje sačuvan ako instaliraš iz istog preglednika.</p>'));
  }
  // link ?instaliraj: odmah veliki gumb za instalaciju
  const pwaLink = () => /[?&]instaliraj\b/.test(location.search);
  // Android: koraci ovise o pregledniku (u prozoru unutar druge aplikacije opcije za instalaciju uopće nema)
  function pwaAndroid(chrome) {
    const ua = navigator.userAgent, li = (a) => '<ol class="pwa-ol">' + a.map((x) => '<li>' + x + '</li>').join('') + '</ol>';
    const btn = '<a class="btn pri big" href="' + chrome + '">Otvori u Chromeu</a>', copy = '<button class="btn big" type="button" data-copy>Kopiraj link</button>';
    if (/SamsungBrowser/.test(ua)) return btn + '<p class="pwa-n">Ili ovdje, u Samsung pregledniku:</p>' + li(['Dodirni <b>☰</b> dolje desno.', 'Odaberi <b>Dodaj stranicu na</b> (Add page to).', 'Odaberi <b>Početni zaslon</b>.']);
    if (/Firefox|OPR\/|EdgA|; wv\)/.test(ua)) return btn + copy + '<p class="pwa-n">Ako gumb ne radi, kopiraj link, otvori Chrome i zalijepi ga gore u adresu.</p>';
    return btn + copy + '<p class="pwa-n"><b>Nemaš opciju za instalaciju?</b> Link se vjerojatno otvorio unutar druge aplikacije (npr. Claude ili WhatsApp), a tamo je nema.</p>' +
      li(['Dodirni <b>Kopiraj link</b>.', 'Izađi i otvori <b>Chrome</b> s početnog ekrana (ne anonimnu karticu).', 'Zalijepi link gore u adresu i otvori ga.', 'Pričekaj nekoliko sekundi da se pojavi gumb <b>Instaliraj</b>. Ako ga nema, dodirni <b>⋮</b> pa <b>Instaliraj aplikaciju</b> ili <b>Dodaj na početni zaslon</b>.']) +
      '<p class="muted small">Ako u izborniku piše „Otvori Šah trener“, aplikacija je već instalirana.</p>';
  }
  function pwaScreen(late) {
    if (!PWA.ok || !(pwaLink() || PWA.open) || pwaIn() || PWA.shut) return;
    let el = $('#pwaFull');
    if (!el) { el = document.createElement('div'); el.id = 'pwaFull'; el.className = 'pwa-full'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Instalacija'); document.body.appendChild(el); }
    const chrome = 'intent://' + location.host + location.pathname + '?instaliraj#Intent;scheme=https;package=com.android.chrome;end';
    const how = PWA.done ? '<p><b>Instalirano.</b> Otvori je s ikone na početnom ekranu.</p>'
      : PWA.ev ? '<button class="btn pri big" type="button" data-go>Instaliraj</button>'
      : pwaIos ? '<ol class="pwa-ol"><li>Otvori ovaj link u <b>Safariju</b>.</li><li>Dodirni <b>Dijeli</b> (kvadrat sa strelicom prema gore).</li><li>Odaberi <b>Dodaj na početni zaslon</b>, pa <b>Dodaj</b>.</li></ol><p class="pwa-n">Ako već imaš napredak u Safariju, prvo kopiraj „Kod napretka“ sa stranice Napredak.</p>'
      : !late ? '<p>Pripremam instalaciju…</p>'
      : /Android/.test(navigator.userAgent) ? pwaAndroid(chrome)
      : '<p>Otvori ovaj link u Chromeu ili Edgeu. Ako je aplikacija već instalirana, otvori je s ikone.</p>';
    el.innerHTML = '<div><span class="pwa-ic">' + PIECE_SVG.bN + '</span><h2>Šahovski trener</h2><p class="pwa-s">Instaliraš jednom. Nove verzije stižu same.</p>' + how + '<button class="pwa-skip" type="button" data-skip>' + (PWA.done ? 'Zatvori' : 'Nastavi u pregledniku') + '</button></div>';
    const g = $('[data-go]', el); if (g) g.onclick = async () => { await pwaGo(); if (!PWA.done) pwaScreen(true); };
    const cp = $('[data-copy]', el); if (cp) cp.onclick = async () => { const u = location.origin + location.pathname + '?instaliraj'; try { await navigator.clipboard.writeText(u); cp.textContent = 'Kopirano ✓'; } catch (e) { window.prompt('Kopiraj link:', u); } };
    $('[data-skip]', el).onclick = () => { PWA.shut = true; PWA.open = false; el.remove(); };
  }
  function pwaNew() {
    if ($('#pwaNew')) return;
    const el = document.createElement('div');
    el.id = 'pwaNew'; el.className = 'pwa-new'; el.setAttribute('role', 'status');
    el.innerHTML = '<span>Stigla je nova verzija.</span><button type="button" data-r>Osvježi</button><button type="button" data-x aria-label="Zatvori">✕</button>';
    document.body.appendChild(el);
    $('[data-r]', el).onclick = () => location.reload();
    $('[data-x]', el).onclick = () => el.remove();
  }
  if (PWA.ok) {
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); PWA.ev = e; pwaPaint(); pwaScreen(true); });
    window.addEventListener('appinstalled', () => { PWA.ev = null; PWA.done = true; pwaScreen(true); const el = $('#pwaCard'); if (el) el.remove(); toast('Instalirano. Ikona je na početnom ekranu.'); });
    window.addEventListener('hashchange', () => setTimeout(pwaPaint, 60));
    setTimeout(pwaPaint, 300);
    pwaScreen(false); setTimeout(() => pwaScreen(true), 5000);
    let last = 0;
    const check = () => { const c = navigator.serviceWorker.controller; if (c && Date.now() - last > 6e5) { last = Date.now(); c.postMessage('provjeri'); } };
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data === 'nova-verzija') pwaNew(); });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* radi i bez toga */ });
      setTimeout(check, 2500);
      try { if (pwaIn() && navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* */ }
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  }
