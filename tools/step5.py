from lib import *
def chrome(h):
    hd=re.search(r'<dc-import name="Header" active="([^"]*)"[^>]*></dc-import>',h)
    h=h.replace(hd.group(0),X("Header('%s')"%hd.group(1)))
    return re.sub(r'<dc-import name="Footer"[^>]*></dc-import>',X('Footer()'),h)
def nameit(h,label,name,req=False):
    # add name (and required) to the control that follows <label>label</label>
    pat=r'(>'+re.escape(label)+r'</label><(?:input|select|textarea))'
    return sub(h,pat,lambda m:m.group(1)+' name="%s"%s'%(name,' required' if req else ''))

def programme(h,banner,paras,rows):
    CAP="font-family:'Libre Caslon Text','Adobe Caslon Pro',Georgia,serif"
    h=sub(h,r'(<h1[^>]*>[^<]*</h1><p style="[^"]*">).*?(</p></div></section>)',lambda m:m.group(1)+banner+m.group(2))
    assert banner in h
    m=re.search(r'<p style="margin:0 0 56px;padding-left:28px;border-left:4px solid #D45A1F;[^>]*>.*?</p>',h,re.S)
    first,rest=paras[0].split('. ',1); first+='.'
    paras=[first,rest]+list(paras[1:])
    lede=re.sub(r'>[^<]*</p>$','>'+first+'</p>',m.group(0)).replace('margin:0 0 56px','margin:0 0 32px')
    body=''.join('<p style="margin:0 0 24px;%s;font-size:19px;line-height:1.75;color:#1B2B3A">%s</p>'%(CAP,p) for p in paras[1:])+'<div style="height:8px"></div>'
    h=h[:m.start()]+lede+body+h[m.end():]
    a=h.index('<div style="border-bottom:1.25px solid #0B2D4B">'); e=h.index('</div></div></div></section>',a)
    rws=''.join('<div style="display:flex;flex-wrap:wrap;gap:16px clamp(56px,8vw,128px);padding:34px 0;border-top:1.25px solid #0B2D4B"><div style="flex:1 1 240px;display:flex;gap:18px;align-items:baseline"><span style="flex:none;font-family:Montserrat,Helvetica,sans-serif;font-size:13px;font-weight:600;letter-spacing:.14em;color:#D45A1F">%02d</span><p style="margin:0;font-size:clamp(21px,1.9vw,26px);line-height:1.2;font-weight:600;color:#0B2D4B">%s</p></div><p style="flex:1 1 340px;margin:0;%s;font-size:18px;line-height:1.75;color:#2A3B4C">%s</p></div>'%(i+1,t,CAP,d) for i,(t,d) in enumerate(rows))
    return h[:a]+'<div style="border-bottom:1.25px solid #0B2D4B">'+rws+h[e:]
PROG={}
PROG['geopolitical-competition']=dict(
banner="The strategies, interests and relationships shaping regional power dynamics, political alignments and the evolving order across the Red Sea region.",
paras=["The Red Sea's political and strategic environment is shaped by the interests and interactions of regional states and external powers. The United States, China, Russia, European states and India, alongside influential regional powers such as Saudi Arabia, Egypt, the UAE and Türkiye, maintain significant interests in the region, though their objectives, relationships and approaches differ. At the same time, other states bordering the Red Sea and neighbouring countries pursue their own strategic priorities, cultivate external partnerships and navigate competing sources of influence.",
"RSI examines these interactions and their implications for the regional order and wider geopolitical dynamics. The programme explores how regional and international powers pursue their interests, how their relationships and rivalries shape political and strategic developments, and how these dynamics influence the region's position in international affairs."],
rows=[("External Powers","The political, diplomatic and strategic engagement of the United States, European states, China, Russia and India, alongside influential regional actors such as the UAE, Qatar and Türkiye. The focus extends to the relationships these powers develop with Red Sea states, their involvement in regional political and security affairs, and the strategic interests underpinning that engagement."),
("Regional Rivalries and Alignments","The political and strategic relationships among Red Sea states and their neighbours, including bilateral disputes, competing regional ambitions and emerging partnerships. Shifting alliances and patterns of competition and cooperation, and their implications for the regional balance of power, are also central to this area."),
("Agency and Strategic Hedging","The foreign policy decision-making and strategic calculations of individual states across the Red Sea region. This includes how governments define their national interests, assess external pressures, pursue independent strategic priorities and use diplomatic and economic relationships to expand their room for manoeuvre."),
("Institutions and Regional Cooperation","The regional institutions and multilateral frameworks through which Red Sea states and their partners pursue cooperation and manage political relationships. The African Union, IGAD, the Arab League and the Council of Arab and African States Bordering the Red Sea and Gulf of Aden feature in this area, particularly in relation to regional diplomacy, political coordination and collective initiatives.")])
PROG['maritime-security']=dict(
banner="The threats, naval strategies and security arrangements shaping the protection of maritime routes and the wider security environment of the Red Sea.",
paras=["The security of the Red Sea and adjoining waters is shaped by a combination of armed threats, naval competition and efforts to coordinate maritime security. Attacks on commercial shipping, piracy, illicit trafficking and regional conflicts have consequences beyond the immediate maritime environment, affecting international trade, the security interests of coastal states and the presence of external powers.",
"RSI examines the threats and strategic developments affecting maritime security, alongside the policies, naval activities and cooperation arrangements intended to address them. The programme considers how regional security priorities intersect with wider international efforts to protect navigation."],
rows=[("Threats to Shipping and Freedom of Navigation","The threats facing commercial shipping and freedom of navigation across the Red Sea and adjoining waters, including attacks on vessels, piracy and armed conflict at sea. The focus extends to the political, strategic and legal dimensions of these threats and their implications for coastal states and international shipping."),
("Naval Presence and Operations","The presence and activities of regional and external naval forces, including military deployments, overseas bases and operational arrangements. The focus examines naval strategies, access agreements and the role of military presence in shaping maritime security and regional power dynamics."),
("Security Cooperation and Governance","The regional and international missions, institutions and frameworks established to address maritime security challenges, including Operation Prosperity Guardian, EU naval operations, Combined Maritime Forces and the Djibouti Code of Conduct. Their mandates, institutional relationships and approaches to coordination, information-sharing and maritime governance."),
("Illicit Trafficking and Maritime Crime","The networks and activities involved in the illicit movement of arms, people and goods across the Red Sea and Gulf of Aden. Their connections to regional conflicts, organised criminal networks and the challenges they present for maritime enforcement and regional security.")])
PROG['geoeconomics']=dict(
banner="The economic interests, infrastructure networks and strategic relationships shaping trade, investment and connectivity across the Red Sea region.",
paras=["Ports, transport corridors, trade routes and energy infrastructure are central to the Red Sea's economic and strategic significance. Decisions over their development, financing and operation involve commercial interests as well as questions of political influence, access and regional competition. Governments and state-backed investors increasingly use economic partnerships and infrastructure investment to advance wider strategic objectives.",
"RSI examines the economic relationships and infrastructure networks connecting the Red Sea region to wider markets. This line of work considers how states and commercial actors pursue their interests, how economic activity shapes regional relationships, and the strategic opportunities and dependencies arising from investment and connectivity."],
rows=[("Ports and Strategic Infrastructure","The development, financing, ownership and operation of ports, logistics hubs and economic zones across the Red Sea region. The role of these assets in shaping commercial access, strategic influence and competition over critical infrastructure, including relationships between host governments, investors and operators."),
("Trade Routes and Connectivity","The Red Sea's role in international trade and the transport corridors linking its ports to inland markets in Africa and the Arabian Peninsula. The strategic significance of these networks, including efforts to develop alternative routes, expand access to regional markets and reduce dependence on established trade corridors."),
("Investment and Economic Statecraft","How governments and state-backed investors use finance, development assistance and commercial agreements to advance economic and political objectives. The strategic relationships and dependencies created by these arrangements, and how regional states negotiate competing investment interests to secure economic opportunities and advance national priorities."),
("Energy and Supply Chains","The movement of oil, gas and other strategic commodities through the Red Sea, alongside the infrastructure, trade networks and supply chains supporting these flows. The focus considers the region's role in global energy markets, the strategic importance of reliable access to these routes and the implications of disruptions for regional and international actors.")])
PROG['climate-resilience']=dict(
banner="The environmental pressures, resource challenges and political relationships shaping security, economic stability and resilience across the Red Sea region.",
paras=["Climate change, resource pressures and environmental degradation have implications that extend beyond environmental policy. Across the Red Sea region, these pressures affect water and food security, coastal economies, critical infrastructure and the livelihoods of communities. They can compound existing political and economic vulnerabilities, affect relations between neighbouring states and create new demands for regional cooperation.",
"RSI examines the political, economic and security implications of these challenges. Its work considers how environmental and resource pressures affect national priorities, regional relationships and the capacity of states and societies to manage long-term risks."],
rows=[("Climate and Environmental Security","The political, economic and security implications of climate change and environmental stress across the Red Sea region. The effects on livelihoods, food security and economic activity, as well as the ways environmental pressures can intensify existing vulnerabilities and contribute to instability."),
("Water Security","The politics of water scarcity and the management of shared water resources, including the Nile. The competing national interests surrounding transboundary water governance, the role of regional institutions and the prospects for negotiated agreements."),
("Marine and Coastal Environments","The condition of the Red Sea's coral reefs, fisheries and coastlines, and the pressures arising from rising temperatures, pollution and other environmental threats. The changing state of these ecosystems and the pressures on the natural resources and coastal environments that sustain communities across the region."),
("Resilience and Cross-Border Cooperation","Government policies and regional initiatives addressing environmental risks to ports, coastal cities and critical infrastructure. The prospects for coordinated responses to shared challenges, alongside the political and institutional obstacles to effective cooperation.")])

CAPF="font-family:'Libre Caslon Text','Adobe Caslon Pro',Georgia,serif"
def lede_html(first,rest):
    h='<p style="margin:0 0 %s;padding-left:28px;border-left:4px solid #D45A1F;%s;font-size:clamp(21px,2vw,27px);line-height:1.55;color:#0B2D4B">%s</p>'%('32px' if rest else '56px',CAPF,first)
    if rest: h+='<p style="margin:0 0 56px;%s;font-size:19px;line-height:1.75;color:#2A3B4C">%s</p>'%(CAPF,rest)
    return h
def must(h,a,b):
    assert a in h,a[:60]; return h.replace(a,b,1)
def about_edit(h):
    m=re.search(r'<p style="margin:0 0 56px;padding-left:28px;border-left:4px solid #D45A1F;[^>]*>The Red Sea is an increasingly.*?</p>',h,re.S)
    h=h[:m.start()]+lede_html("The Red Sea is an increasingly consequential arena of international politics, where African and Middle Eastern regional dynamics intersect with wider geopolitical competition.","Its surrounding states pursue distinct political, economic and security priorities while navigating relationships with regional powers and international actors. These dynamics connect developments within the Red Sea region to wider questions of international security, political order and economic relations.")+h[m.end():]
    h=must(h,'The Institute approaches the Red Sea as a connected strategic space, while recognising the distinct interests, priorities and agency of the states and societies that surround it.','The Institute recognises the Red Sea as a connected strategic space, shaped by the interests, priorities and decisions of the states and societies that surround it.')
    h=must(h,'>What RSI examines</h2>','>What RSI Examines</h2>')
    h=must(h,'>Regional dynamics</p>','>Regional Dynamics</p>')
    h=must(h,'The regional dynamics shaping political and security relationships','Political, economic and security relationships among the states and societies of the region.')
    h=must(h,'>International developments</p>','>International Developments</p>')
    h=must(h,'The influence of wider international developments','The influence of wider geopolitical developments and international actors on the region.')
    m=re.search(r'<section style="background:#0B2D4B;color:#fff;position:relative;overflow:hidden">.*?Through rigorous analysis.*?</section>',h,re.S)
    assert m
    h=h[:m.start()]+h[m.end():]
    card='<div style="background:#0B2D4B;color:#fff;border:0;border-radius:5px;padding:clamp(32px,4vw,56px);margin:0 0 56px"><p style="margin:0;font-size:clamp(24px,2.5vw,34px);line-height:1.25;font-weight:600;letter-spacing:-.01em">RSI seeks to advance understanding of the Red Sea\'s evolving political, strategic, security and economic environment through independent research, policy analysis and constructive engagement.</p></div>'
    k=h.index('<p style="margin:0 0 28px;font-family:\'Libre Caslon Text\'')
    h=h[:k]+card+h[k:]
    return h
def mission_edit(h):
    h=must(h,'The Red Sea Institute (RSI) is an independent think tank examining the geopolitical, strategic, security and economic dynamics of the Red Sea and its wider regional and international environment.','Our purpose, priorities and long-term ambition for advancing understanding of the Red Sea and its place in international affairs.')
    a=h.index('<div style="background:#0B2D4B;color:#fff;border:0;border-radius:5px')
    h=h[:a]+lede_html("RSI seeks to advance understanding of the Red Sea's evolving political, strategic, security and economic environment through independent research, policy analysis and constructive engagement.","Its work aims to inform regional and international policy discussions and contribute to a deeper understanding of the forces shaping the region.")+h[a:]
    h=must(h,'RSI seeks to examine the interests, relationships and developments shaping the region, bringing analytical depth','RSI examines the interests, relationships and developments shaping the region, bringing analytical depth')
    return h
CV=[("RSI is committed to independent analysis grounded in evidence and professional integrity. Its research is guided by the merits of the issues examined, rather than the interests or positions of particular governments, institutions or political actors. The Institute seeks to approach complex questions with intellectual honesty, transparency and impartiality."),
("We believe that sound policy analysis requires depth, methodological care and critical examination. RSI seeks to move beyond descriptive accounts of events to examine the underlying interests, relationships and forces shaping the region. We value well-supported arguments, careful use of evidence and a willingness to question established assumptions."),
("Understanding the Red Sea requires taking seriously the perspectives and agency of the states and societies that surround it. RSI seeks to examine regional developments from African and Middle Eastern perspectives, recognising the diversity of interests and priorities within the region. We also consider how these interact with the policies and strategic interests of external powers."),
("Complex regional and international issues rarely have straightforward answers. RSI encourages critical inquiry, engagement with competing interpretations and constructive debate. We seek to create space for informed discussion in which arguments are assessed on the basis of evidence and reasoning."),
("Research should contribute to a clearer understanding of the choices facing policymakers and other decision-makers. RSI seeks to connect rigorous analysis with the strategic and policy questions shaping the Red Sea, producing work that is accessible, relevant and useful to regional and international debates.")]
def values_edit(h):
    h=must(h,"The Red Sea Institute's work is guided by a commitment to independence, intellectual rigour and constructive engagement. These values shape how we approach research, assess evidence and contribute to policy debates.","The principles and standards that guide RSI's research, analysis and engagement with regional and international policy debates.")
    ps=re.findall(r'<p style="flex:1 1 360px;margin:0;[^>]*>(.*?)</p>',h,re.S); assert len(ps)==5
    for o,n in zip(ps,CV): h=h.replace('>'+o+'</p>','>'+n+'</p>',1)
    a=h.index('<div style="border-bottom:1.25px solid #0B2D4B"><div style="display:flex;flex-wrap:wrap;gap:16px')
    h=h[:a]+lede_html("RSI is committed to producing independent, rigorous and constructive analysis of the Red Sea region.","Its work is guided by a set of core values that shape how the Institute approaches research, evaluates evidence and engages with different perspectives.")+h[a:]
    return h
EDITS={'about':about_edit,'mission-vision':mission_edit,'core-values':values_edit}

def must(h,a,b):
    assert a in h,a[:60]; return h.replace(a,b,1)
pages={}
# ---- Contact
reset()
h=chrome(body('Contact'))
h=rep(h,'<form style="display:flex;flex-wrap:wrap;gap:24px;border:1.25px solid #0B2D4B','<form data-rsi="contact" style="display:flex;flex-wrap:wrap;gap:24px;border:1.25px solid #0B2D4B')
for l,n,r in [('Name','name',1),('Email','email',1),('Organisation (optional)','organisation',0),('Subject','subject',0),('Message','message',1)]: h=nameit(h,l,n,r)
m=re.search(r'<div style="padding:26px 0;border-top:1.25px solid #0B2D4B"><p style="[^"]*">Address</p>.*?</p></div>',h,re.S)
assert m and 'Corniche' in m.group(0)
h=h[:m.start()]+h[m.end():]
h=must(h,'hello@theredseainstitute.org','info@theredseainstitute.org')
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
    if k=='about':
        a='<div style="flex:1 1 280px;position:relative;padding:36px 40px 40px 0">'; b_='<div style="flex:1 1 280px;position:relative;border-left:1.25px solid #0B2D4B;padding:36px 0 40px 72px">'
        assert a in pages[k] and b_ in pages[k]
        pages[k]=pages[k].replace(a,'<div style="flex:1 1 280px;position:relative;padding:36px 40px 40px;text-align:center">').replace(b_,'<div style="flex:1 1 280px;position:relative;border-left:1.25px solid #0B2D4B;padding:36px 40px 40px;text-align:center">')
    if k in EDITS: pages[k]=EDITS[k](pages[k])
    if k in PROG: pages[k]=programme(pages[k],**PROG[k])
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
        cards=''.join('<a href="%s.dc.html" style="flex:1 1 300px;display:flex;flex-direction:column;justify-content:space-between;gap:28px;border:1.25px solid #0B2D4B;border-radius:5px;padding:32px 32px 28px;background:#fff"><div><p style="margin:0 0 16px;font-family:Montserrat,Helvetica,sans-serif;font-size:12px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#D45A1F">%02d</p><p style="margin:0 0 16px;font-size:clamp(24px,2.2vw,30px);line-height:1.15;font-weight:600;color:#0B2D4B">%s</p><p style="margin:0;%s;font-size:17px;line-height:1.65;color:#4A5A6A">%s</p></div><span style="align-self:flex-start;font-size:15px;font-weight:600;color:#0B2D4B;border-bottom:2px solid #D45A1F;padding-bottom:3px">Explore This Area →</span></a>'%(f_,i+1,t,CAP,d) for i,(f_,t,d) in enumerate(AREAS))
        H2='<h2 style="margin:%s;font-size:clamp(26px,2.6vw,36px);line-height:1.15;font-weight:600;color:#0B2D4B">%s</h2>'
        PP='<p style="margin:0 0 24px;%s;font-size:19px;line-height:1.75;color:#1B2B3A">%%s</p>'%CAP
        main=('<div style="flex:1 1 620px;min-width:0"><p style="margin:0 0 32px;padding-left:28px;border-left:4px solid #D45A1F;%s;font-size:clamp(21px,2vw,27px);line-height:1.55;color:#0B2D4B">%s</p>'%(CAP,P1.split('. ',1)[0]+'.')
              +PP%P1.split('. ',1)[1].replace('%','%%')+PP%P2.replace('%','%%')+'<div style="height:24px"></div>'+H2%('0 0 28px','Research Areas')+'<div style="display:flex;flex-wrap:wrap;gap:24px">'+cards+'</div>'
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
