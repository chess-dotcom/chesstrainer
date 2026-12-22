const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const R='/home/claude/chesstrainer';let extra='',down=false;
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,s)=>{if(down){q.socket.destroy();return;}let f=decodeURI(q.url.split('?')[0]).replace('/chesstrainer/','/');if(f==='/')f='/index.html';
 fs.readFile(R+f,(e,d)=>{if(e){s.writeHead(404);return s.end();}if(f==='/index.html'&&extra)d=Buffer.from(d.toString().replace('</title>',extra+'</title>'));
 const t='"'+crypto.createHash('md5').update(d).digest('hex')+'"';if(q.headers['if-none-match']===t){s.writeHead(304,{etag:t});return s.end();}
 s.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain',etag:t});s.end(d);});}).listen(8123);
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log(c?'✓':'✗',m);};const U='http://localhost:8123/chesstrainer/';
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'});
await ctx.addInitScript(()=>{if(!localStorage.getItem('sah-trener-igraci'))localStorage.setItem('sah-trener-igraci',JSON.stringify({list:['Test'],cur:'Test'}))});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(1500);
ok(await p.$('#pwaCard'),'kartica za instalaciju');await p.screenshot({path:'pwa_home.png',fullPage:true});
await p.click('[data-pwa="da"]');await p.waitForTimeout(500);await p.screenshot({path:'pwa_sheet.png'});
const cdp=await ctx.newCDPSession(p);const ie=await cdp.send('Page.getInstallabilityErrors');ok(!ie.installabilityErrors.filter(x=>x.errorId!=='in-incognito').length,'instalabilno '+JSON.stringify(ie.installabilityErrors));
const m=await cdp.send('Page.getAppManifest');ok(!m.errors.length,'manifest bez grešaka '+JSON.stringify(m.errors));
// offline
down=true;const t0=Date.now();await p.goto(U+'#igraj').catch(e=>console.log(e.message));await p.reload();await p.waitForTimeout(1500);
ok(/Igraj protiv bota/.test(await p.textContent('body')),'bez interneta se otvara');
const sf=await p.evaluate(async()=>{const c="importScripts('"+new URL('engine/stockfish.js',location.href).href+"');";const w=new Worker(URL.createObjectURL(new Blob([c],{type:'application/javascript'})));
 return await new Promise(r=>{setTimeout(()=>r('timeout'),20000);w.onerror=e=>r('err '+e.message);w.onmessage=e=>{const s=String(e.data);if(s==='uciok'){w.postMessage('position startpos moves e2e4 e7e5');w.postMessage('go depth 12');}if(/^bestmove/.test(s))r(s);};w.postMessage('uci');});});
ok(/^bestmove/.test(sf),'Stockfish bez interneta: '+sf);
// ista verzija -> nema poruke; nova -> poruka
down=false;await p.goto('about:blank');await p.goto(U);await p.waitForTimeout(5000);ok(!(await p.$('#pwaNew')),'nema lažne poruke o novoj verziji');
extra=' v2';await p.goto('about:blank');await p.goto(U);await p.waitForSelector('#pwaNew',{timeout:10000}).catch(()=>{});ok(await p.$('#pwaNew'),'poruka o novoj verziji');await p.screenshot({path:'pwa_new.png'});
await p.click('#pwaNew [data-r]');await p.waitForTimeout(2000);ok((await p.title()).includes('v2'),'nakon Osvježi je nova verzija');
await p.click('[data-pwa="ne"]');await p.reload();await p.waitForTimeout(1500);ok(!(await p.$('#pwaCard')),'Ne sada pamti');
// iPhone
const c2=await b.newContext({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'});
await c2.addInitScript(()=>localStorage.setItem('sah-trener-igraci',JSON.stringify({list:['Test'],cur:'Test'})));
const i=await c2.newPage();i.on('pageerror',e=>errs.push(e.message));await i.goto(U);await i.waitForTimeout(1500);await i.click('[data-pwa="da"]');await i.waitForTimeout(500);await i.screenshot({path:'pwa_ios.png'});ok(/Dijeli/.test(await i.textContent('body')),'upute za iPhone');
for(const h of ['otvaranja','najdorf','zadaci','chesscom','napredak','igraj','reti/re-d4g3']){await i.goto(U+'#'+h);await i.waitForTimeout(600);}
ok(!errs.length,'bez JS grešaka '+errs);console.log(bad?'GREŠAKA '+bad:'SVE OK');await b.close();srv.close();process.exit();})();
