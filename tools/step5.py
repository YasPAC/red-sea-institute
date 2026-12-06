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
    if k=='research':
        h=pages[k]
        h=sub(h,r'(<h1[^>]*>Research</h1><p style="[^"]*">).*?(</p></div></section>)',lambda m:m.group(1)+"Independent research and policy analysis on the Red Sea's geopolitical, security and economic dynamics."+m.group(2))
        assert "Independent research and policy analysis" in h
        CAP="font-family:'Libre Caslon Text','Adobe Caslon Pro',Georgia,serif"
        P1="The Red Sea Institute's work centres on the political, security and economic forces shaping the Red Sea and its surrounding region. We examine how states pursue their interests, how regional and international powers interact, and how competition, cooperation and strategic change affect the region's political and economic relationships."
        P2="Our agenda brings together four connected areas of inquiry: geopolitical competition and regional order; maritime security; geoeconomics and strategic connectivity; and climate, resources and strategic resilience. Across these areas, we focus on the policies and decisions of regional actors, the involvement of external powers, and the institutions and relationships that shape the region's strategic environment."
        AREAS=[('Geopolitics','Geopolitical Competition and Regional Order',"Examining the strategies, interests and rivalries of regional and international powers, and how their interactions shape political relations, strategic alignments and the regional order."),
        ('MaritimeSecurity','Maritime Security',"Examining the security of maritime routes, naval activity and maritime security interests, as well as the regional and international frameworks shaping maritime governance and cooperation."),
        ('Geoeconomics','Geoeconomics and Strategic Connectivity',"Examining the relationship between economic interests and geopolitical influence, particularly through trade, investment, infrastructure and strategic connectivity."),
        ('Climate','Climate, Resources and Strategic Resilience',"Examining the implications of climate change, natural resource pressures and environmental challenges for regional stability and the resilience of states and societies.")]
        A1="RSI approaches the Red Sea as a region of interconnected political, economic and security interests. Our work considers the perspectives and priorities of the countries bordering the Red Sea alongside the involvement of external powers and the region's place in international affairs."
        A2="We focus on understanding the interests behind political decisions, the factors driving regional developments and the consequences for relations between states. By placing regional developments in their broader geopolitical context, RSI seeks to produce independent analysis that informs policy discussions and advances understanding of the region."
        cards=''.join('<a href="%s.dc.html" style="flex:1 1 300px;display:flex;flex-direction:column;justify-content:space-between;gap:28px;border:1.25px solid #0B2D4B;border-radius:5px;padding:32px 32px 28px;background:#fff"><div><p style="margin:0 0 16px;font-family:Montserrat,Helvetica,sans-serif;font-size:12px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#D45A1F">%02d</p><p style="margin:0 0 16px;font-size:clamp(24px,2.2vw,30px);line-height:1.15;font-weight:600;color:#0B2D4B">%s</p><p style="margin:0;%s;font-size:17px;line-height:1.65;color:#4A5A6A">%s</p></div><span style="align-self:flex-start;font-size:15px;font-weight:600;color:#0B2D4B;border-bottom:2px solid #D45A1F;padding-bottom:3px">Explore this area →</span></a>'%(f_,i+1,t,CAP,d) for i,(f_,t,d) in enumerate(AREAS))
        H2='<h2 style="margin:%s;font-size:clamp(26px,2.6vw,36px);line-height:1.15;font-weight:600;color:#0B2D4B">%s</h2>'
        PP='<p style="margin:0 0 24px;%s;font-size:19px;line-height:1.75;color:#1B2B3A">%%s</p>'%CAP
        main=('<div style="flex:1 1 620px;min-width:0"><p style="margin:0 0 32px;padding-left:28px;border-left:4px solid #D45A1F;%s;font-size:clamp(21px,2vw,27px);line-height:1.55;color:#0B2D4B">%s</p>'%(CAP,P1)
              +PP%P2.replace('%','%%')+'<div style="height:24px"></div>'+H2%('0 0 28px','Research Areas')+'<div style="display:flex;flex-wrap:wrap;gap:24px">'+cards+'</div>'
              +H2%('72px 0 28px','Our Approach')+PP%A1+PP%A2+'</div>')
        a=h.index('<div style="flex:1 1 620px;min-width:0">'); b_=h.index('</div></div></div></section>',a)
        h=h[:a]+main+h[b_+6:]
        pages[k]=h
out="import { Header, Footer } from '../shared';\nimport { esc, eventWhen } from '../runtime';\n\n"
for k,v in pages.items():
    fn=re.sub(r'[^a-z]','_',k)
    if k=='register':
        out+="export function register_(d: any): string {\n  const e = d.event;\n  const w = e ? eventWhen(e) : { day: '', time: '' };\n  return %s;\n}\n\n"%ts(links(v))
    else:
        out+="export function %s_(): string {\n  return %s;\n}\n\n"%(fn,ts(links(v)))
open(OUT+'lib/design/pages/static.ts','w').write(out)
print(list(pages))
