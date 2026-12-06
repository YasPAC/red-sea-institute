from lib import *
reset()
h=body('Main')
hd=re.search(r'<dc-import name="Header" active="([^"]*)"[^>]*></dc-import>',h)
h=h.replace(hd.group(0),X("Header('%s')"%hd.group(1)))
h=re.sub(r'<dc-import name="Footer"[^>]*></dc-import>',X('Footer()'),h)
secs=sections(h)
S=[h[a:b] for a,b in secs]
assert len(S)==5,len(S)
hero,latest,take,event,about=S
LIST=lambda s: svgconst('SV_'+s,[])  # placeholder

# ---------------- HERO ----------------
o=hero
svg=SVG_RE.search(hero).group(0)
c=svgconst('SV_HERO',[svg])
x=hero
x=rep(x,'Policy brief · Featured',X("esc(f.type)")+' · Featured')
x=rep(x,'Geopolitics of the Red Sea:<br>rivalries, risks and regional order',X('heroTitle(f.title)'))
x=rep(x,'By <a href="ExpertProfile.dc.html" style="color:inherit">Dr. Amira Hassan</a>','By '+X('authorLinks(f.authors)'))
x=rep(x,'November 27, 2026',X('fmt(f.published_at)'))
x=rep(x,'<a class="bl" href="Article.dc.html"','<a class="bl" href="/publications/'+X('esc(f.slug)')+'"')
x=rep(x,svg,X('art(f.hero_image_url, SV_HERO[0])'))
hero_t=X('f ? '+ts(x)+' : '+ts(o))

# ---------------- LATEST CARDS ----------------
o=latest
tok='<div class="lift reveal"'
i0=latest.index(tok)
its,end=items(latest,i0,tok)
svgs=[SVG_RE.search(i).group(0) for i in its]
svgconst('SV_CARDS',svgs)
it=its[0]
it=rep(it,svgs[0],X('art(a.hero_image_url, SV_CARDS[i % SV_CARDS.length])'))
it=rep(it,'<a href="Article.dc.html" style="display:flex','<a href="/publications/'+X('esc(a.slug)')+'" style="display:flex')
it=sub(it,r'(class="hf" style="[^"]*">)(.*?)(</span>)',lambda m:m.group(1)+X('esc(a.title)')+m.group(3))
it=sub(it,r'(uppercase;color:#D45A1F">)(.*?)(</span> · )(.*?)(</span>)',lambda m:m.group(1)+X('esc(a.type)')+m.group(3)+X('fmt(a.published_at)')+m.group(5))
it=sub(it,r'By (<a .*?</a>)(?:, <a .*?</a>)*</div>','By '+X('authorLinks(a.authors)')+'</div>')
card_t=it
list_expr=X("d.cards.length ? d.cards.map((a: any, i: number) => "+ts(card_t)+").join('') : "+ts(latest[i0:end]))
latest_t=latest[:i0]+list_expr+latest[end:]

# ---------------- TAKE FIVE ----------------
o=take
x=take
sv=[m.group(0) for m in SVG_RE.finditer(take)]
assert len(sv)==3,len(sv)
face_svg,reel_svg,play_svg=sv
x=sub(x,r'In this week\'s episode, <a href="ExpertProfile.dc.html"[^>]*>Dr\. Amira Hassan</a> examines how growing geopolitical competition in the Red Sea is reshaping regional security and the calculations of external powers\.',
   X("(v.expert ? 'In this week&#39;s episode, <a href=\"/experts/' + esc(v.expert.slug) + '\" style=\"color:inherit;border-bottom:1px solid #D45A1F\">' + esc(v.expert.name) + '</a> ' : '') + esc(v.summary || v.title)"))
x=rep(x,'<a href="ExpertProfile.dc.html" style="display:flex;align-items:center;gap:16px;color:#fff;padding:20px 0;','<a href="/experts/'+X('esc(v.expert.slug)')+'" style="display:flex;align-items:center;gap:16px;color:#fff;padding:20px 0;')
x=rep(x,face_svg,X('avatar(v.expert)'))
x=rep(x,'<p class="hf" style="margin:0;font-size:18px;font-weight:600">Dr. Amira Hassan</p>','<p class="hf" style="margin:0;font-size:18px;font-weight:600">'+X('esc(v.expert.name)')+'</p>')
x=rep(x,'Senior Fellow, Geopolitical Competition and Regional Order',X('esc(v.expert.title)'))
x=rep(x,'<a class="reel" href="#" aria-label="Play Expert Take"','<a class="reel" href="#play" data-mux="'+X('esc(v.mux_playback_id)')+'" data-title="'+X('esc(v.title)')+'" aria-label="Play '+X('esc(v.title)')+'"')
x=rep(x,reel_svg,X('v.mux_playback_id ? art(muxThumb(v.mux_playback_id), "") : ""')+'<svg viewBox="0 0 800 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;display:block;z-index:-1"></svg>')
# person block only when an expert is attached
pb0=x.index('<a href="/experts/'+X('esc(v.expert.slug)'))
pb1=elem_end(x,pb0)
x=x[:pb0]+X("v.expert ? "+ts(x[pb0:pb1])+" : ''")+x[pb1:]
def fit(t):
    assert 'min-height:clamp(560px,100vh,1000px)' in t and 'height:clamp(420px,calc(100vh - 64px),900px)' in t
    return t.replace('min-height:clamp(560px,100vh,1000px)','min-height:max(560px,calc(100vh - 68px))').replace('height:clamp(420px,calc(100vh - 64px),900px)','height:clamp(420px,calc(100vh - 68px - 120px),1200px)')
x=fit(x); o=fit(o)
take_t=X('v ? '+ts(x)+' : '+ts(o))

# ---------------- EVENT ----------------
o=event
x=event
sv=[m.group(0) for m in SVG_RE.finditer(event)]
art_svg=sv[0]
svgconst('SV_EVENT',[art_svg])
x=rep(x,art_svg,X('art(e.image_url, SV_EVENT[0])'))
x=rep(x,'Thursday, January 22, 2027',X('w.day'))
x=rep(x,'10:00–12:30 · Djibouti City',X("w.time + (e.location ? ' · ' + esc(e.location) : '')"))
x=sub(x,r'(letter-spacing:\.16em;text-transform:uppercase;color:#E8E8E3">)Conference',lambda m:m.group(1)+X('esc(e.type)'))
x=rep(x,'Securing the Red Sea: Trade, Navies and Regional Order',X('esc(e.title)'))
x=sub(x,r'(color:#E8E8E3;max-width:620px">)A full-day conference.*?press\.',lambda m:m.group(1)+X('esc(e.summary)'))
x=rep(x,'>10:00–12:30</p>','>'+X('w.time')+'</p>')
x=rep(x,'>Djibouti City</p>','>'+X('esc(e.location)')+'</p>')
x=rep(x,'>In person</p>','>'+X('esc(e.format)')+'</p>')
# speakers
sp0=x.index('<div style="display:flex;flex-wrap:wrap;gap:16px 32px">')
inner0=sp0+len('<div style="display:flex;flex-wrap:wrap;gap:16px 32px">')
sptok='<div style="display:flex;align-items:center;gap:12px">'
spits,spend=items(x,inner0,sptok)
sit=spits[1]
sv_=SVG_RE.search(sit).group(0)
sit=rep(sit,sv_,X('sp.expert ? avatar(sp.expert) : avatar({ photo_url: sp.photo_url, name: sp.name })'))
sit=sub(sit,r'<p style="margin:0;font-size:15px;font-weight:600;color:#fff">.*?</p>','<p style="margin:0;font-size:15px;font-weight:600;color:#fff">'+X("sp.expert ? '<a href=\"/experts/' + esc(sp.expert.slug) + '\" style=\"color:inherit\">' + esc(sp.name) + '</a>' : esc(sp.name)")+'</p>')
sit=sub(sit,r'(<p style="margin:2px 0 0;font-size:13px;color:#E8E8E3">)(.*?)(</p>)',lambda m:m.group(1)+X('esc(sp.title)')+m.group(3))
x=x[:inner0]+X("(e.speakers || []).map((sp: any) => "+ts(sit)+").join('')")+x[spend:]
# speakers block hidden when none
sb0=x.rindex('<div><p style="margin:0 0 14px;',0,sp0)
sb1=elem_end(x,sb0)
x=x[:sb0]+X("(e.speakers || []).length ? "+ts(x[sb0:sb1])+" : ''")+x[sb1:]
x=rep(x,'<a class="bd" href="Register.dc.html"','<a class="bd" href="/register?event='+X('esc(e.slug)')+'"')
x=sub(x,r'<a class="calitem" href="https://calendar\.google\.com[^"]*"','<a class="calitem" href="'+X('esc(googleCal(e))')+'"')
x=sub(x,r'<a class="calitem" href="data:text/calendar[^"]*" download="[^"]*"','<a class="calitem" href="'+X('icsUri(e)')+'" download="red-sea-institute-event.ics"')
event_t=X('e ? '+ts(x)+' : '+ts(o))

about_t=h[secs[4][0]:secs[4][1]]
assert 'min-height:460px' in about_t
about_t=about_t.replace('min-height:460px','min-height:620px').replace('padding:64px 72px 64px 56px','padding:80px 72px 80px 56px')
g=lambda i:h[secs[i][1]:secs[i+1][0]]
FIT="min-height:max(560px,calc(100vh - 68px))"
def fullh(t):
    return t.replace('min-height:clamp(560px,100vh,1000px)',FIT).replace('min-height:clamp(560px,calc(100vh - 100px),900px)',FIT)
about_t=fullh(about_t)
out=h[:secs[0][0]]+hero_t+g(0)+latest_t+g(1)+take_t+g(2)+event_t+g(3)+about_t+h[secs[-1][1]:]
out=fullh(out)
out=links(out)
mod="""import { Header, Footer } from '../shared';
import { AVATARS } from '../faces';
import { esc, fmt, heroTitle, authorLinks, art, avatar, muxThumb, eventWhen, googleCal, icsUri } from '../runtime';

%s
export function home(d: any): string {
  const f = d.featured, v = d.video, e = d.event;
  const w = e ? eventWhen(e) : { day: '', time: '' };
  return %s;
}
"""%(const_ts(),ts(out))
open(OUT+'lib/design/pages/home.ts','w').write(mod)
h_=open(OUT+'lib/design/pages/home.ts').read() if False else None
print('home ok',len(mod))
