import os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
rd=lambda f: open(R+f,encoding='utf-8').read()
s=rd('index.html'); assert 'const PWA =' not in s
def rep(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
rep('<title>Šahovski trener</title>\n','<title>Šahovski trener</title>\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<link rel="icon" type="image/png" href="icons/icon-192.png">\n')
rep("  const SF_URL = 'https://cdnjs.cloudflare.com","  // na našoj stranici motor je uz nju (radi i bez interneta), drugdje se učita s CDN-a\n  const SF_URL = /\\.github\\.io$|^localhost$|^127\\.0\\.0\\.1$/.test(location.hostname) ? new URL('engine/stockfish.js', location.href).href : 'https://cdnjs.cloudflare.com")
a="  applyTheme();\n  checkAch(true);\n  route();"
rep(a,rd('src/mod_pwa.js')+a)
i=s.index('</style>'); s=s[:i]+rd('src/pwa.css')+s[i:]
open(R+'index.html','w',encoding='utf-8').write(s)
