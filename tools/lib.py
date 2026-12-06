import re, os, json
SRC='/mnt/user-data/outputs/artifacts/36845462-a9cd-4d6b-b9b8-af5e885ea111/project/'
OUT='/home/claude/red-sea-institute/'
M='⟪'; N='⟫'
SVG_RE=re.compile(r'<svg\b.*?</svg>',re.S)

def read(f): return open(SRC+f+'.dc.html').read()
def body(f):
    s=read(f); b=s[s.index('</helmet>')+9:]
    return b[:b.index('</x-dc>')].strip()

LINKS={'Main':'/','Article':'/publications','Publications':'/publications','Experts':'/experts','ExpertProfile':'/experts',
 'Register':'/register','Contact':'/contact','WhoWeAre':'/about','MissionVision':'/about/mission-vision','CoreValues':'/about/core-values',
 'Research':'/research','Geopolitics':'/research/geopolitical-competition','MaritimeSecurity':'/research/maritime-security',
 'Geoeconomics':'/research/geoeconomics','Climate':'/research/climate-resilience'}
def links(h):
    h=re.sub(r'href="(\w+)\.dc\.html"',lambda m:'href="%s"'%LINKS.get(m.group(1),'/'),h)
    return h.replace('href="#portal"','href="/admin"')

def ts(h):
    parts=re.split(M+'(.*?)'+N,h,flags=re.S)
    out=[]
    for i,p in enumerate(parts):
        if i%2==0: out.append(p.replace('\\','\\\\').replace('`','\\`').replace('${','\\${'))
        else: out.append('${'+p+'}')
    return '`'+''.join(out)+'`'

def X(expr): return M+expr+N

def sub(h,pat,repl,count=1,flags=re.S):
    new,n=re.subn(pat,(lambda m:repl) if isinstance(repl,str) else repl,h,count=count,flags=flags)
    if n==0: raise SystemExit('NO MATCH: '+pat[:90])
    return new
def rep(h,old,new,count=1):
    if old not in h: raise SystemExit('NOT FOUND: '+old[:90])
    return h.replace(old,new,count)

def elem_end(h,pos):
    tag=re.match(r'<(\w+)',h[pos:]).group(1)
    depth=0
    for m in re.finditer(r'<(/?)'+tag+r'\b[^>]*>',h[pos:]):
        if m.group(1)=='': 
            depth+=1
        else:
            depth-=1
            if depth==0: return pos+m.end()
    raise SystemExit('unbalanced '+tag)

def items(h,start,token):
    """consecutive sibling elements beginning with token, from index start. returns (list,end)"""
    out=[];pos=start
    while h.startswith(token,pos):
        e=elem_end(h,pos); out.append(h[pos:e]); pos=e
    return out,pos

def sections(h):
    res=[];pos=0
    while True:
        i=h.find('<section',pos)
        if i<0:break
        e=h.index('</section>',i)+10
        res.append((i,e)); pos=e
    return res

CONSTS=[]  # (name, [svgs])
def svgconst(name,svgs):
    CONSTS.append((name,svgs))
    return name
def const_ts():
    out=''
    for n,sv in CONSTS:
        out+='const %s = [%s];\n'%(n,','.join(ts(s) for s in sv))
    return out
def reset(): CONSTS.clear()
