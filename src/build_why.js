const fs=require('fs');const src=fs.readFileSync('/home/claude/chesstrainer/src/why.js','utf8');const axHash=new Function(src.slice(src.indexOf('function axHash'))+';return axHash')();
const L=JSON.parse(fs.readFileSync('dump.json'));const U=L.filter(e=>!e.man).sort((a,b)=>b.c-a.c);const H={};
for(const e of L)if(e.man&&e.un)H[axHash(e.k)]=e.man;const tr=Object.keys(H).length;
let n=0;for(const l of fs.readFileSync('hand.txt','utf8').split('\n')){if(!l.trim())continue;const [i,t]=l.split('|');H[axHash(U[+i].k)]=t;n++;}
fs.writeFileSync('/home/claude/chesstrainer/src/why_data.js','var AX_HAND = '+JSON.stringify(H)+';\n');console.log('prenesenih',tr,'ručnih',n);
