from lib import *
reset()
mv=body('MissionVision')
hero=mv[mv.index('<section style="background:radial-gradient'):]; hero=hero[:hero.index('</section>')+10]
hero=hero.replace('About RSI &nbsp;/&nbsp; <span style="color:#fff">Mission and Vision</span>','<span style="color:#fff">Red Sea Forum</span>')
hero=sub(hero,r'(<h1[^>]*>)Mission and Vision(</h1>)',lambda m:m.group(1)+'Red Sea Forum'+m.group(2))
hero=sub(hero,r'(max-width:760px">)The Red Sea Institute.*?environment\.(</p>)',lambda m:m.group(1)+'A platform for dialogue and exchange'+m.group(2))
CAP='font-family:\'Libre Caslon Text\',\'Adobe Caslon Pro\',Georgia,serif'
items=[('Foster regional dialogue','by creating space for candid exchange among regional participants and international partners, including across differing perspectives and interests.'),
('Explore opportunities for practical cooperation','on security, trade, connectivity and shared resources, identifying approaches that can inform policy and action.'),
('Share insights beyond the Forum','through event recordings, discussion summaries and analytical publications, bringing its discussions to policymakers and the wider public.')]
cards=''.join('<div style="display:flex;gap:24px;padding:28px 0;border-top:1.25px solid #0B2D4B"><span class="hf" style="flex:none;width:48px;font-size:34px;line-height:1;font-weight:600;color:#D45A1F">%d</span><p style="margin:0;font-size:19px;line-height:1.55;color:#0B2D4B"><strong style="font-weight:600">%s</strong> %s</p></div>'%(i+1,a,b) for i,(a,b) in enumerate(items))
body_html=('<section style="background:#fff"><div style="box-sizing:border-box;max-width:1280px;margin:0 auto;padding:72px 40px 88px"><div style="display:flex;flex-wrap:wrap;gap:48px 80px">'
 '<div style="flex:1 1 520px;min-width:0;max-width:820px"><p style="margin:0 0 22px;font-family:Montserrat,Helvetica,sans-serif;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#D45A1F">About the Forum</p>'
 '<p style="margin:0 0 28px;font-size:clamp(24px,2.5vw,34px);line-height:1.25;font-weight:600;letter-spacing:-.01em;color:#0B2D4B">The Red Sea Forum is the Red Sea Institute\'s platform for dialogue and debate on the future of the Red Sea.</p>'
 '<p style="margin:0 0 24px;%s;font-size:19px;line-height:1.7;color:#1B2B3A">Through panels, expert roundtables, public discussions and conferences, it brings together officials, diplomats, policymakers, practitioners and researchers from the Horn of Africa, the Arabian Peninsula and beyond.</p>'
 '<p style="margin:0;%s;font-size:19px;line-height:1.7;color:#1B2B3A">The Forum aims to foster informed discussion, deepen understanding of the forces shaping the Red Sea, and bring regional perspectives into wider international policy debates.</p></div>'
 '<div style="flex:1 1 420px;min-width:0"><div style="background:#0B2D4B;color:#fff;border-radius:5px;padding:clamp(28px,3.5vw,44px)"><p style="margin:0 0 14px;font-family:Montserrat,Helvetica,sans-serif;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#F5935A">Our aims</p><p style="margin:0;font-size:22px;line-height:1.4;font-weight:600">Drawing on the Institute\'s research and analysis, the Forum seeks to:</p></div>%s<div style="border-top:1.25px solid #0B2D4B"></div></div>'
 '</div></div></section>')%(CAP,CAP,cards)
upc='<section style="background:#F4F4F0"><div style="box-sizing:border-box;max-width:1280px;margin:0 auto;padding:56px 40px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px 40px"><p style="margin:0;font-size:24px;line-height:1.3;font-weight:600;color:#0B2D4B">Take part in the next Forum event</p><a class="bd" href="/register" style="height:48px;padding:0 28px;display:inline-flex;align-items:center;background:#0B2D4B;color:#fff;font-size:15px;font-weight:600">Register</a></div></section>'
h='<div style="min-width:320px;background:#fff">'+X("Header('Forum')")+hero+body_html+upc+X('Footer()')+'</div>'
h=links(h)
open(OUT+'lib/design/pages/forum.ts','w').write("import { Header, Footer } from '../shared';\n\nexport function forum_(): string {\n  return %s;\n}\n"%ts(h))
print('forum ok')
