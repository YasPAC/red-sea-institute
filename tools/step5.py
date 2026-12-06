from lib import *
def chrome(h):
    hd=re.search(r'<dc-import name="Header" active="([^"]*)"[^>]*></dc-import>',h)
    h=h.replace(hd.group(0),X("Header('%s')"%hd.group(1)))
    return re.sub(r'<dc-import name="Footer"[^>]*></dc-import>',X('Footer()'),h)
def nameit(h,label,name,req=False):
    # add name (and required) to the control that follows <label>label</label>
    pat=r'(>'+re.escape(label)+r'</label><(?:input|select|textarea))'
    return sub(h,pat,lambda m:m.group(1)+' name="%s"%s'%(name,' required' if req else ''))
pages={}
# ---- Contact
reset()
h=chrome(body('Contact'))
h=rep(h,'<form style="display:flex;flex-wrap:wrap;gap:24px;border:1.25px solid #0B2D4B','<form data-rsi="contact" style="display:flex;flex-wrap:wrap;gap:24px;border:1.25px solid #0B2D4B')
for l,n,r in [('Name','name',1),('Email','email',1),('Organisation (optional)','organisation',0),('Subject','subject',0),('Message','message',1)]: h=nameit(h,l,n,r)
pages['contact']=h
# ---- Register (event info from DB)
h=chrome(body('Register'))
orig=h
h=rep(h,'<form style="display:flex;flex-wrap:wrap;gap:24px;border:1.25px solid #0B2D4B','<form data-rsi="register" data-event="'+X('esc(e.id)')+'" style="display:flex;flex-wrap:wrap;gap:24px;border:1.25px solid #0B2D4B')
for l,n,r in [('First name','first_name',1),('Last name','last_name',1),('Email','email',1),('Organisation','organisation',0),('How will you attend?','attendance',0),('Questions for the speakers (optional)','questions',0)]: h=nameit(h,l,n,r)
h=rep(h,'<p class="hf" style="margin:0 0 22px;font-size:26px;line-height:1.2;font-weight:600">Securing the Red Sea: Trade, Navies and Regional Order</p>','<p class="hf" style="margin:0 0 22px;font-size:26px;line-height:1.2;font-weight:600">'+X('esc(e.title)')+'</p>')
h=rep(h,'>Thursday, January 22, 2027</p>','>'+X('w.day')+'</p>')
h=rep(h,'color:#E8E8E3">10:00–12:30</p>','color:#E8E8E3">'+X('w.time')+'</p>')
h=rep(h,'color:#E8E8E3">Djibouti City</p>','color:#E8E8E3">'+X('esc(e.location)')+'</p>')
h=sub(h,r'(line-height:1\.6;color:#fff">)A full-day conference.*?press\.(</p>)',lambda m:m.group(1)+X('esc(e.summary)')+m.group(2))
reg_t=X('e ? '+ts(h)+' : '+ts(orig))
pages['register']=reg_t
# ---- static research / about pages
for f,k in [('Research','research'),('Geopolitics','geopolitical-competition'),('MaritimeSecurity','maritime-security'),('Geoeconomics','geoeconomics'),('Climate','climate-resilience'),('WhoWeAre','about'),('MissionVision','mission-vision'),('CoreValues','core-values')]:
    pages[k]=chrome(body(f))
out="import { Header, Footer } from '../shared';\nimport { esc, eventWhen } from '../runtime';\n\n"
for k,v in pages.items():
    fn=re.sub(r'[^a-z]','_',k)
    if k=='register':
        out+="export function register_(d: any): string {\n  const e = d.event;\n  const w = e ? eventWhen(e) : { day: '', time: '' };\n  return %s;\n}\n\n"%ts(links(v))
    else:
        out+="export function %s_(): string {\n  return %s;\n}\n\n"%(fn,ts(links(v)))
open(OUT+'lib/design/pages/static.ts','w').write(out)
print(list(pages))
