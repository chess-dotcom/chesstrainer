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
    const head = '<div class="sh-h"><b>Instaliraj na mobitel</b><button class="icon-btn sh-x" data-close aria-label="Zatvori">✕</button></div>';
    openSheet(head + (pwaIos
      ? '<ol class="pwa-ol"><li>Otvori ovu stranicu u <b>Safariju</b>.</li><li>Dodirni <b>Dijeli</b> (kvadrat sa strelicom prema gore).</li><li>Odaberi <b>Dodaj na početni zaslon</b>, pa <b>Dodaj</b>.</li></ol>' +
        '<p class="pwa-n"><b>Prije toga spremi napredak.</b> Na iPhoneu instalirana aplikacija kreće od nule. Na stranici Napredak, pod „Spremanje napretka“, kopiraj kod i zalijepi ga u instaliranoj aplikaciji.</p><a class="btn pri" href="#napredak" data-close>Otvori Napredak ▶</a>'
      : '<ol class="pwa-ol"><li>Otvori ovu stranicu u <b>Chromeu</b>.</li><li>Dodirni izbornik <b>⋮</b> gore desno.</li><li>Odaberi <b>Dodaj na početni zaslon</b>, pa <b>Instaliraj</b>.</li></ol><p class="pwa-n">Tvoj napredak ostaje sačuvan ako instaliraš iz istog preglednika.</p>'));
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
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); PWA.ev = e; pwaPaint(); });
    window.addEventListener('appinstalled', () => { PWA.ev = null; const el = $('#pwaCard'); if (el) el.remove(); toast('Instalirano. Ikona je na početnom ekranu.'); });
    window.addEventListener('hashchange', () => setTimeout(pwaPaint, 60));
    setTimeout(pwaPaint, 300);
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
