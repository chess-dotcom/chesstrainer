const {chromium}=require('playwright'),fs=require('fs');(async()=>{
let s=fs.readFileSync('/home/claude/chesstrainer/index.html','utf8');
s=s.replace("  applyTheme();\n  checkAch(true);\n  route();","  window.__X={OPENINGS,OPS,LINES,whyOf,strip,posKey,legalMoves,apply,sanOf,parseFen,parseSan,toFen,plyLabel,mv:0};\n  applyTheme();\n  checkAch(true);\n  route();");
fs.writeFileSync('x.html',s);const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.route('https://**',r=>r.abort());
await p.goto('file:///home/claude/work/x.html');await p.waitForTimeout(3000);
const r=await p.evaluate(()=>{const {OPENINGS,whyOf,posKey,toFen}=window.__X;const M={};let tot=0,man=0;const t0=performance.now();
for(const op of OPENINGS)for(const sy of op.systems)for(const l of sy.lines){for(let i=0;i<l.n;i++){tot++;const k=toFen(l.pos[i]).split(' ').slice(0,4).join(' ')+'|'+l.sans[i];const e=M[k]=M[k]||{k,c:0,man:'',auto:'',ops:{},sans:l.sans.slice(0,i+1).join(' '),ply:i};e.c++;e.ops[op.id]=(e.ops[op.id]||0)+1;const w=l.why&&l.why[i];if(w){man++;e.man=e.man||w;}else{e.un=(e.un||0)+1;e.auto=e.auto||whyOf(l,i);}}}
return {ms:performance.now()-t0,tot,man,L:Object.values(M)}});
fs.writeFileSync('dump.json',JSON.stringify(r.L));const U=r.L.filter(e=>!e.man).sort((a,b)=>b.c-a.c);
console.log('ms',r.ms|0,'potezi',r.tot,'ručno',r.man,'jedinstveno',r.L.length,'transp.dobitak',r.L.filter(e=>e.man&&e.un).reduce((a,e)=>a+e.un,0));
let c=0;const un=U.reduce((a,e)=>a+e.c,0);console.log('bez',un,'jed',U.length);[100,200,300,500,1000].forEach(n=>console.log(n,U.slice(0,n).reduce((a,e)=>a+e.c,0)));
const T={};for(const e of U){const t=e.auto.replace(/[a-h][1-8]/g,'#');T[t]=(T[t]||0)+e.c;}
console.log(Object.entries(T).sort((a,b)=>b[1]-a[1]).slice(0,45).map(x=>x[1]+' '+x[0]).join('\n'));await b.close()})();
