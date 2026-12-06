from lib import *
reset()
G=body('Geopolitics')
hero=G[G.index('<section style="background:radial-gradient'):]; hero=hero[:hero.index('</section>')+10]
hero=re.sub(r'<p style="margin:0 0 40px;font-size:14px.*?</p>','<p style="margin:0 0 40px;font-size:14px;color:#C9D3DC"><a href="Main.dc.html" style="color:#C9D3DC">Home</a> &nbsp;/&nbsp; <span style="color:#fff">Red Sea Forum</span></p>',hero,count=1,flags=re.S)
hero=sub(hero,r'<p style="margin:0 0 16px;[^>]*>Research programme 01</p>','')
assert 'Research programme' not in hero
hero=sub(hero,r'(<h1[^>]*>)Geopolitical Competition and Regional Order(</h1>)',lambda m:m.group(1)+'Red Sea Forum'+m.group(2))
LEDE="A platform for dialogue and exchange"
hero=sub(hero,r'(<p style="margin:26px 0 0;[^>]*>).*?(</p>)</div></section>',lambda m:m.group(1)+LEDE+m.group(2)+'</div></section>')
CAP="font-family:'Libre Caslon Text','Adobe Caslon Pro',Georgia,serif"
P1="The Red Sea Forum is the Red Sea Institute's platform for dialogue and debate on the future of the Red Sea. Through panels, expert roundtables, public discussions and conferences, it brings together officials, diplomats, policymakers, practitioners and researchers from the Horn of Africa, the Arabian Peninsula and beyond."
P2="The Forum aims to foster informed discussion, deepen understanding of the forces shaping the Red Sea, and bring regional perspectives into wider international policy debates. Drawing on the Institute's research and analysis, the Forum seeks to:"
AIMS=[("Foster regional dialogue"," by creating space for candid exchange among regional participants and international partners, including across differing perspectives and interests."),
("Explore opportunities for practical cooperation"," on security, trade, connectivity and shared resources, identifying approaches that can inform policy and action."),
("Share insights beyond the Forum"," through event recordings, discussion summaries and analytical publications, bringing its discussions to policymakers and the wider public.")]
rows=''.join('<div style="display:flex;gap:24px;padding:30px 0;border-top:1.25px solid #0B2D4B"><span style="flex:none;width:36px;font-family:Montserrat,Helvetica,sans-serif;font-size:13px;font-weight:600;letter-spacing:.14em;color:#D45A1F;padding-top:8px">%02d</span><p style="margin:0;%s;font-size:clamp(19px,1.8vw,22px);line-height:1.65;color:#1B2B3A"><strong style="font-family:\'DM Sans\',Helvetica,Arial,sans-serif;font-weight:600;color:#0B2D4B">%s</strong>%s</p></div>'%(i+1,CAP,a,b) for i,(a,b) in enumerate(AIMS))
main=('<div style="max-width:880px;margin:0 auto"><p style="margin:0 0 28px;padding-left:28px;border-left:4px solid #D45A1F;%s;font-size:clamp(21px,2vw,27px);line-height:1.55;color:#0B2D4B">%s</p><p style="margin:0 0 28px;%s;font-size:clamp(19px,1.8vw,22px);line-height:1.7;color:#1B2B3A">%s</p><p style="margin:0 0 40px;%s;font-size:clamp(19px,1.8vw,22px);line-height:1.7;color:#1B2B3A">%s</p><div style="border-bottom:1.25px solid #0B2D4B">%s</div></div>')%(CAP,P1.split('. ',1)[0]+'.',CAP,P1.split('. ',1)[1],CAP,P2,rows)
bodysec='<section style="background:#fff"><div style="box-sizing:border-box;max-width:1280px;margin:0 auto;padding:72px 40px 88px">'+main+'</div></section>'
cta='<section style="background:#F4F4F0"><div style="box-sizing:border-box;max-width:1280px;margin:0 auto;padding:56px 40px;display:flex;flex-wrap:wrap;gap:20px 40px;align-items:center;justify-content:space-between"><div><p style="margin:0 0 8px;font-family:Montserrat,Helvetica,sans-serif;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#D45A1F">Join us</p><p style="margin:0;font-size:clamp(26px,2.6vw,36px);font-weight:600;color:#0B2D4B">Take part in the next Forum event</p></div><a class="bd" href="/register" style="background:#0B2D4B;color:#fff;font-size:15px;font-weight:600;height:50px;padding:0 28px;border-radius:5px;display:inline-flex;align-items:center">Register →</a></div></section>'
h='<div style="min-width:320px;background:#fff">'+X("Header('Forum')")+hero+bodysec+X('Footer()')+'</div>'
open(OUT+'lib/design/pages/forum.ts','w').write("import { Header, Footer } from '../shared';\n\nexport function forum_(): string {\n  return %s;\n}\n"%ts(links(h)))
print('forum ok')
