cd /home/claude/chesstrainer && python3 - <<'P'
import re
s=open('/home/claude/chesstrainer/index.html').read()
open('/tmp/m.js','w').write(max(re.findall(r'<script[^>]*>(.*?)</script>',s,re.S),key=len))
P
node --check /tmp/m.js && echo sintaksa ok
