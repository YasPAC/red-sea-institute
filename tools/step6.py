from lib import *
reset()
G=body('Geopolitics')
hero=G[G.index('<section style="background:radial-gradient'):]; hero=hero[:hero.index('</section>')+10]
hero=re.sub(r'<p style="margin:0 0 40px;font-size:14px.*?</p>','<p style="margin:0 0 40px;font-size:14px;color:#C9D3DC"><a href="Main.dc.html" style="color:#C9D3DC">Home</a> &nbsp;/&nbsp; <span style="color:#fff">Red Sea Forum</span></p>',hero,count=1,flags=re.S)
hero=rep(hero,'Research programme 01','Red Sea Institute')
hero=sub(hero,r'(<h1[^>]*>)Geopolitical Competition and Regional Order(</h1>)',lambda m:m.group(1)+'Red Sea Forum'+m.group(2))
LEDE="The Red Sea Forum is the Red Sea Institute's platform for dialogue and debate on the future of the Red Sea. Through panels, expert roundtables, public discussions and conferences, it brings together officials, diplomats, policymakers, practitioners and researchers from the Horn of Africa, the Arabian Peninsula and beyond."
hero=sub(hero,r'(<p style="margin:26px 0 0;[^>]*>).*?(</p>)</div></section>',lambda m:m.group(1)+LEDE+m.group(2)+'<div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:36px">'+''.join('<span style="border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:8px 18px;font-size:14px;font-weight:500;color:#fff">%s</span>'%t for t in ['Panels','Expert roundtables','Public discussions','Conferences'])+'</div></div></section>')
assert 'Expert roundtables' in hero
def row(n,t,d): return '<div style="display:flex;flex-wrap:wrap;gap:16px clamp(56px,8vw,128px);padding:34px 0;border-top:1.25px solid #0B2D4B"><div style="flex:1 1 240px;display:flex;gap:18px;align-items:baseline"><span style="flex:none;font-family:Montserrat,Helvetica,sans-serif;font-size:13px;font-weight:600;letter-spacing:.14em;color:#D45A1F">%02d</span><p style="margin:0;font-size:clamp(21px,1.9vw,26px);line-height:1.2;font-weight:600;color:#0B2D4B">%s</p></div><p style="flex:1 1 340px;margin:0;font-family:\'Libre Caslon Text\',\'Adobe Caslon Pro\',Georgia,serif;font-size:18px;line-height:1.75;color:#2A3B4C">%s</p></div>'%(n,t,d)
def h2(id,t): return '<h2 id="%s" style="margin:64px 0 28px;font-size:clamp(26px,2.6vw,36px);line-height:1.15;font-weight:600;color:#0B2D4B;scroll-margin-top:110px">%s</h2>'%(id,t)
def block(rows): return '<div style="border-bottom:1.25px solid #0B2D4B">'+''.join(row(i+1,t,d) for i,(t,d) in enumerate(rows))+'</div>'
side_items=[('overview','Overview'),('aims','What the Forum seeks to do'),('participants','Who takes part'),('formats','Formats'),('beyond','Beyond the Forum')]
side='<aside style="flex:0 0 260px;position:sticky;top:96px;align-self:flex-start"><p style="margin:0 0 18px;font-family:Montserrat,Helvetica,sans-serif;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#D45A1F">Red Sea Forum</p>'+''.join('<a href="#%s" style="display:block;padding:14px 0 14px 20px;border-left:3px solid %s;font-size:16px;line-height:1.35;font-weight:%s;color:#0B2D4B">%s</a>'%(i,'#D45A1F' if k==0 else '#D2D2CB','600' if k==0 else '500',t) for k,(i,t) in enumerate(side_items))+'</aside>'
aims=[('Foster regional dialogue','Creating space for candid exchange among regional participants and international partners, including across differing perspectives and interests.'),
('Explore practical cooperation','Identifying opportunities for cooperation on security, trade, connectivity and shared resources, and approaches that can inform policy and action.'),
('Share insights beyond the Forum','Bringing its discussions to policymakers and the wider public through event recordings, discussion summaries and analytical publications.')]
people=[('Officials and diplomats','Representatives of governments and institutions from the Horn of Africa, the Arabian Peninsula and beyond.'),
('Policymakers','Decision-makers who shape policy on security, trade, connectivity and shared resources in the Red Sea.'),
('Practitioners','Those working on the ground on the issues the Forum discusses, bringing practical experience to the conversation.'),
('Researchers','Analysts and scholars whose work informs the debate, drawing on the Institute\'s research and analysis.')]
formats=[('Panels','Structured discussions that bring different perspectives on a Red Sea question into the same room.'),
('Expert roundtables','Closer exchanges among specialists and decision-makers on specific themes.'),
('Public discussions','Open conversations that bring regional perspectives to a wider audience.'),
('Conferences','Larger gatherings that bring participants from across the region and beyond together.')]
beyond=[('Event recordings','Sessions shared so that discussions reach those who could not attend.'),('Discussion summaries','Short accounts of the main points raised and where views differ.'),('Analytical publications','Analysis that builds on the Forum and the Institute\'s research.')]
main=('<div style="flex:1 1 620px;min-width:0"><p id="overview" style="margin:0 0 56px;padding-left:28px;border-left:4px solid #D45A1F;font-family:\'Libre Caslon Text\',\'Adobe Caslon Pro\',Georgia,serif;font-size:clamp(21px,2vw,27px);line-height:1.55;color:#0B2D4B;scroll-margin-top:110px">The Forum aims to foster informed discussion, deepen understanding of the forces shaping the Red Sea, and bring regional perspectives into wider international policy debates.</p>'
 +h2('aims','What the Forum seeks to do')+'<p style="margin:-8px 0 28px;font-size:18px;line-height:1.6;color:#2A3B4C">Drawing on the Institute\'s research and analysis, the Forum seeks to:</p>'+block(aims)
 +h2('participants','Who takes part')+block(people)
 +h2('formats','Formats')+block(formats)
 +h2('beyond','Beyond the Forum')+block(beyond)+'</div>')
bodysec='<section style="background:#fff"><div style="box-sizing:border-box;max-width:1280px;margin:0 auto;padding:72px 40px 88px"><div style="display:flex;flex-wrap:wrap;gap:48px 72px">'+side+main+'</div></div></section>'
cta='<section style="background:#F4F4F0"><div style="box-sizing:border-box;max-width:1280px;margin:0 auto;padding:56px 40px;display:flex;flex-wrap:wrap;gap:20px 40px;align-items:center;justify-content:space-between"><div><p style="margin:0 0 8px;font-family:Montserrat,Helvetica,sans-serif;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#D45A1F">Join us</p><p style="margin:0;font-size:clamp(26px,2.6vw,36px);font-weight:600;color:#0B2D4B">Take part in the next Forum event</p></div><a class="bd" href="/register" style="background:#0B2D4B;color:#fff;font-size:15px;font-weight:600;height:50px;padding:0 28px;border-radius:5px;display:inline-flex;align-items:center">Register →</a></div></section>'
h='<div style="min-width:320px;background:#fff">'+X("Header('Forum')")+hero+bodysec+cta+X('Footer()')+'</div>'
open(OUT+'lib/design/pages/forum.ts','w').write("import { Header, Footer } from '../shared';\n\nexport function forum_(): string {\n  return %s;\n}\n"%ts(links(h)))
print('forum ok')
