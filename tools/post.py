"""Post-process generated page templates so that article bylines and dates link to the article, not to authors.
Run after tools/step*.py:  python3 tools/post.py   (from the repository root)"""
import re
P='lib/design/pages/'
def rw(name,fn):
    t=open(P+name).read(); t2=fn(t); open(P+name,'w').write(t2)
UNLINK=re.compile(r'<a href="/experts(?:/[^"]*)?" style="color:inherit">(.*?)</a>')
def home(t):
    t=UNLINK.sub(r'\1',t)
    # hero byline + date
    t=t.replace('Read the brief →','Read the Brief →')
    t,n1=re.subn(r'(<p class="hf" style="margin:28px 0 0;font-size:19px;font-weight:600;color:#fff">By .*?</p><p style="margin:6px 0 0;font-size:15px;color:#9DB0C1">.*?</p>)(<a class="bl" href="([^"]+)")',
        lambda m:'<a href="%s" style="display:block;color:inherit">%s</a>%s'%(m.group(3),m.group(1),m.group(2)),t,flags=re.S)
    t,n2=cards(t); print('home hero',n1,'cards',n2); return t
CARD=re.compile(r'(<a href="([^"]+)" style="display:flex;flex-direction:column;flex:1[^"]*">(?:(?!</a>).)*</a>)<div (style="padding:14px 22px;border-top:1.25px solid #0B2D4B;font-size:14px;font-weight:600">)(By .*?)</div>',re.S)
def cards(t): return CARD.subn(lambda m:'%s<a href="%s" %s%s</a>'%(m.group(1),m.group(2),m.group(3).replace('style="','style="display:block;color:inherit;'),m.group(4)),t)
def expert(t):
    t=UNLINK.sub(r'\1',t); t,n=cards(t); print('expert cards',n); return t
ROW=re.compile(r'<span style="font-size:13px;color:#4A5A6A">(.{0,80}?)</span></div><a class="hf" href="([^"]+)" (style="[^"]*">)(.*?)</a><span style="font-size:14px;color:#4A5A6A">(By .*?)</span>',re.S)
def pubs(t):
    t=UNLINK.sub(r'\1',t)
    t,n=ROW.subn(lambda m:'<a href="%s" style="font-size:13px;color:#4A5A6A">%s</a></div><a class="hf" href="%s" %s%s</a><a href="%s" style="font-size:14px;color:#4A5A6A">%s</a>'%(m.group(2),m.group(1),m.group(2),m.group(3),m.group(4),m.group(2),m.group(5)),t)
    print('publication rows',n); return t
REL=re.compile(r'(<a href="(/publications/\$\{esc\(r\.slug\)\})" style="display:flex;flex-direction:column;gap:12px;color:inherit">.*?</a>)<span style="font-size:13px;color:#4A5A6A">(By .*?)</span>',re.S)
def article(t):
    t,n=REL.subn(lambda m:'%s<a href="%s" style="font-size:13px;color:#4A5A6A">%s</a>'%(m.group(1),m.group(2),m.group(3)),t); print('related',n); return t
rw('home.ts',home); rw('publications.ts',pubs); rw('expert.ts',expert); rw('article.ts',article)

# title-case topic and region names in filters and sample cards
M={'Maritime security':'Maritime Security','Trade and shipping':'Trade and Shipping','Energy and resources':'Energy and Resources','Regional politics':'Regional Politics','Climate and environment':'Climate and Environment','Migration and humanitarian response':'Migration and Humanitarian Response','Gulf states':'Gulf States'}
def titles(t):
    for a,b in M.items(): t=t.replace('"%s"'%a,'"%s"'%b).replace(">%s<"%a,">%s<"%b).replace(">%s ·"%a,">%s ·"%b).replace("· %s<"%a,"· %s<"%b)
    return t
rw('publications.ts',titles); rw('experts.ts',titles)

# extra topics and regions: listed in the filters only once a published article / expert uses them
def more_pubs(t):
    if 'd.extraTopics' in t: return t
    for name,last,key in (('region','Europe and Asia','extraRegions'),('topic','Migration and Humanitarian Response','extraTopics')):
        m=re.search(r'<label[^>]*><input type="checkbox" name="%s" value="%s".*?</label>'%(name,last),t,re.S)
        blk=m.group(0); tpl=blk.replace(last,'${esc(v)}').replace("includes('%s')"%last,'includes(v)')
        t=t.replace(blk,blk+"${(d.%s || []).map((v: string) => `%s`).join('')}"%(key,tpl),1)
    return t
def more_experts(t):
    if 'd.extraTopics' in t: return t
    for k,last,key in (('region','Europe and Asia','extraRegions'),('topic','Migration and Humanitarian Response','extraTopics')):
        o='<option value="%s"${d.f.%s === \'%s\' ? \' selected\' : \'\'}>%s</option>'%(last,k,last,last)
        tpl='<option value="${esc(v)}"${d.f.%s === v ? \' selected\' : \'\'}>${esc(v)}</option>'%k
        t=t.replace(o,o+"${(d.%s || []).map((v: string) => `%s`).join('')}"%(key,tpl),1)
    return t
rw('publications.ts',more_pubs); rw('experts.ts',more_experts)

# expert groups: Non-Resident spelling, plus Fellows and Associate Fellows
def roles(t):
    t=t.replace('Nonresident Fellows','Non-Resident Fellows')
    if '>Associate Fellows<' in t: return t
    o='<option value="Senior Fellows"${d.f.role === \'Senior Fellows\' ? \' selected\' : \'\'}>Senior Fellows</option>'
    add=''.join('<option value="%s"${d.f.role === \'%s\' ? \' selected\' : \'\'}>%s</option>'%(v,v,v) for v in ('Fellows','Associate Fellows'))
    return t.replace(o,o+add,1)
rw('experts.ts',roles)
