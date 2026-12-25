import json,re,chess,sys
from c5 import O
from chk import parse
N={'P':'p','N':'n'}
def lab(i): return f'{i//2+1}'+('.' if i%2==0 else '...')
def js(x): return json.dumps(x,ensure_ascii=False)
err=0
def conv(o):
    global err
    W=o['side']=='w'; me,op=('Bijeli','Crni') if W else ('Crni','Bijeli')
    def line(id,en,tag,mv,sh,you,opp,note,pt,arr,ex):
        global err
        P,b=parse(mv); CAS=any(a[:4] in('e1g1','e1c1','e8g8','e8c8') for a in arr); keys=[lab(i)+re.sub(r'[+#]','',x[2]) if 0 else lab(i)+x[2] for i,x in enumerate(P)]
        st=[re.sub('[+#]','',k) for k in keys]
        e={}
        for k,v in {**o['stemex'],**ex}.items():
            k2=re.sub('[+#]','',k)
            if k2 not in st:
                if k in ex: print('KLJUC',id,k); err+=1
                continue
            e[k2]=v
        ar=[[a[:2],a[2:4],a[4]] for a in arr]
        for a in ar:
            p=b.piece_at(chess.parse_square(a[0]))
            if p is None and not CAS and not any(x[1]==a[0] for x in ar): print('STRELICA',id,a); err+=1
            if p and p.color!=(a[2]=='w'): print('BOJA',id,a); err+=1
        ids=[[me,you],[op,opp],['Napomena',note]]
        if not W: ids=[ids[1],ids[0],ids[2]]
        return dict(id=id,name=en,en=en,tag=tag,moves=mv,sharp=sh,ideas=ids,notes={},ex=e,plan=dict(text=pt,arrows=ar))
    pre=o['pre']
    S=[dict(id=pre+'-osnove',name='Osnove',short='Osnove',color='#64748b',en=['Starting Moves','Basics'],blurb=o['desc'],lines=[line(pre+'-stem',o['full'],o['stemtag'],o['stem'],1,*o['stemideas'],o['stemplan'][0],o['stemplan'][1],{})])]
    for sid,en,sh,col,bl,L in o['sys']: S.append(dict(id=pre+'-s-'+sid,name=en,short=sh,color=col,en=[en,sh],blurb=bl,lines=[line(*l) for l in L]))
    return dict(id=o['id'],name=o['name'],full=o['full'],side=o['side'],moves=o['stem'],desc=o['desc'],skip=len(parse(o['stem'])[0]),stem=pre+'-stem',hero=o['hero'],king=o['king'],intro=o['intro'],systems=S)
if __name__=='__main__':
    out="// 10 novih otvaranja (glavne linije, ručno)\nvar OPX_LIST = typeof OPX_LIST !== 'undefined' ? OPX_LIST : [];\n"
    for o in O: out+='OPX_LIST.push('+js(conv(o))+');\n'
    open('op_novih10c.js','w').write(out); print('greške',err,len(out), sum(len(s[5]) for o in O for s in o['sys']))
