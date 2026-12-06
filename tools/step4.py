from lib import *
def chrome(h):
    hd=re.search(r'<dc-import name="Header" active="([^"]*)"[^>]*></dc-import>',h)
    h=h.replace(hd.group(0),X("Header('%s')"%hd.group(1)))
    return re.sub(r'<dc-import name="Footer"[^>]*></dc-import>',X('Footer()'),h)
def apply(h,regs):
    for a,b,new in sorted(regs,key=lambda r:-r[0]): h=h[:a]+new+h[b:]
    return h
def card_template(it_html, svgname):
    it=it_html; sv=SVG_RE.search(it).group(0)
    it=rep(it,sv,X('art(a.hero_image_url, %s[i %% %s.length])'%(svgname,svgname)))
    it=rep(it,'<a href="Article.dc.html" style="display:flex','<a href="/publications/'+X('esc(a.slug)')+'" style="display:flex')
    it=sub(it,r'(class="hf" style="[^"]*">)(.*?)(</span>)',lambda m:m.group(1)+X('esc(a.title)')+m.group(3))
    it=sub(it,r'(uppercase;color:#D45A1F">)(.*?)(</span> · )(.*?)(</span>)',lambda m:m.group(1)+X('esc(a.type)')+m.group(3)+X('fmt(a.published_at)')+m.group(5))
    it=sub(it,r'By (<a .*?</a>)(?:, <a .*?</a>)*</div>','By '+X('authorLinks(a.authors)')+'</div>')
    return it

# =============== ARTICLE ===============
reset()
h=chrome(body('Article'))
R=[]
b0=h.index('<span><a href="Main.dc.html" style="color:#4A5A6A">Analysis</a>'); b1=h.index('</span>',b0)+7
R.append((b0,b1,X("""'<span><a href="/publications" style="color:#4A5A6A;text-transform:uppercase;letter-spacing:.08em;font-weight:600">' + esc(a.type) + '</a>' + (a.section ? ' › <a href="/publications" style="color:#4A5A6A">' + esc(a.section) + '</a>' : '') + ' › ' + esc(a.title) + '</span>'""")))
# h1
t0=h.index('<h1 '); t1=h.index('</h1>')
h1=h[t0:t1]; R.append((t0,t1,re.sub(r'>[^<]*$','>'+X('esc(a.title)'),h1)))
# hero art + caption
hh0=h.index('<div style="position:relative;aspect-ratio:3/2;overflow:hidden;width:100%">')
hs=SVG_RE.search(h,hh0); svgconst('SV_AHERO',[hs.group(0)])
R.append((hs.start(),hs.end(),X('art(a.hero_image_url, SV_AHERO[0])')))
cm=re.search(r'<p style="margin:10px 0 0;font-size:13px;line-height:1\.45;color:#2A3B4C">.*?</p>',h,re.S)
R.append((cm.start(),cm.end(),X("a.hero_caption ? '<p style=\"margin:10px 0 0;font-size:13px;line-height:1.45;color:#2A3B4C\">' + esc(a.hero_caption) + '</p>' : ''")))
# authors
tok='<a href="ExpertProfile.dc.html" style="display:flex;gap:14px;align-items:center'
a0=h.index(tok); its,aend=items(h,a0,tok)
au=its[0]; sv=SVG_RE.search(au).group(0)
au=rep(au,sv,X('avatar(x)'))
au=rep(au,'<a href="ExpertProfile.dc.html" style="display:flex;gap:14px;align-items:center;','<a href="/experts/'+X('esc(x.slug)')+'" style="display:flex;gap:14px;align-items:center;'+X("i ? 'margin-top:10px;' : ''"))
au=sub(au,r'(border-bottom:1px solid #D45A1F;width:fit-content">)(.*?)(</span>)',lambda m:m.group(1)+X('esc(x.name)')+m.group(3))
au=sub(au,r'(margin-top:3px">)(.*?)(</span></span></a>)',lambda m:m.group(1)+X('esc(x.title)')+m.group(3))
R.append((a0,aend,X("(a.authors || []).map((x: any, i: number) => "+ts(au)+").join('')")))
pdt=re.search(r'<p style="margin:4px 0 0;font-size:13px;line-height:1\.4;color:#4A5A6A">November 27, 2026</p>',h)
R.append((pdt.start(),pdt.end(),'<p style="margin:4px 0 0;font-size:13px;line-height:1.4;color:#4A5A6A">'+X('fmt(a.published_at)')+'</p>'))
pd=re.search(r'<a class="bd" href="#" style="height:44px;padding:0 20px;display:flex;align-items:center;justify-content:center;background:#0B2D4B;color:#fff;font-size:14px;font-weight:600">Download PDF</a>',h)
R.append((pd.start(),pd.end(),X("a.pdf_url ? "+ts(pd.group(0).replace('href="#"','href="'+X('esc(a.pdf_url)')+'" target="_blank" rel="noopener"'))+" : ''")))
# takeaways + body
k0=h.index('<div style="background:#F4F4F0;padding:28px 32px;margin:0 0 32px">'); k1=elem_end(h,k0)
kt=h[k0:k1]
bt='<p style="margin:0 0 12px;font-size:16px;line-height:1.6;color:#1B2B3A;display:flex'
bi=kt.index(bt); bits,bend=items(kt,bi,bt)
bul=sub(bits[0],r'(<span>)(?!<)([^<]*)(</span></p>)$',lambda m:m.group(1)+X('esc(t)')+m.group(3))
kt=kt[:bi]+X("(a.key_takeaways || []).map((t: string) => "+ts(bul)+").join('')")+kt[bend:]
R.append((k0,k1,X("(a.key_takeaways || []).length ? "+ts(kt)+" : ''")))
disc=h.index('<div style="border-top:1.25px solid #0B2D4B;border-bottom:1.25px solid #0B2D4B;padding:22px 0;margin:64px 0 36px">')
R.append((k1,disc,'<div class="artbody">'+X('d.bodyHtml')+'</div>'))
# tags
tg0=h.index('<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:0">'); tg1=elem_end(h,tg0)
tgs=re.findall(r'<a href="#" style="([^"]*)">',h[tg0:tg1])
R.append((tg0,tg1,X("(a.topics || a.regions || []).length ? '<div style=\"display:flex;flex-wrap:wrap;gap:8px;margin-bottom:0\">' + [...(a.topics || []).map((t: string) => ['topic', t]), ...(a.regions || []).map((t: string) => ['region', t])].map(([k, t]: string[]) => '<a href=\"/publications?' + k + '=' + encodeURIComponent(t) + '\" style=\"%s\">' + esc(t) + '</a>').join('') + '</div>' : ''"%tgs[0].replace("'","\\'"))))
# related
rs=h.index('<section style="background:#fff;border-top:1px solid #D2D2CB">'); re_=h.index('</section>',rs)+10
rel=h[rs:re_]
rtok='<div style="display:flex;flex-direction:column;gap:12px"><a href="Article.dc.html"'
ri=rel.index(rtok); rits,rend=items(rel,ri,'<div style="display:flex;flex-direction:column;gap:12px">')
ri_=rits[0]; sv=SVG_RE.search(ri_).group(0); svgconst('SV_REL',[SVG_RE.search(i).group(0) for i in rits])
ri_=rep(ri_,sv,X('art(r.hero_image_url, SV_REL[i % SV_REL.length])'))
ri_=rep(ri_,'<a href="Article.dc.html"','<a href="/publications/'+X('esc(r.slug)')+'"')
ri_=sub(ri_,r'(class="hf" style="[^"]*">)(.*?)(</span></a>)',lambda m:m.group(1)+X('esc(r.title)')+m.group(3))
ri_=sub(ri_,r'By (<a .*?</a>) · [^<]*</span>','By '+X('authorLinks(r.authors)')+' · '+X('fmt(r.published_at)')+'</span>')
rel=rel[:ri]+X("d.related.map((r: any, i: number) => "+ts(ri_)+").join('')")+rel[rend:]
R.append((rs,re_,X("d.related.length ? "+ts(rel)+" : ''")))
h=apply(h,R)
# simple text swaps
h=rep(h,'<a href="#" style="color:#0B2D4B;font-weight:600;height:44px;display:flex;align-items:center">Share</a>','<a href="#share" data-share style="color:#0B2D4B;font-weight:600;height:44px;display:flex;align-items:center">Share</a>')
h=sub(h,r'(<a href=")#("[^>]*uppercase;color:#D45A1F">)Trade(</a>)',lambda m:m.group(1)+X("'/publications?topic=' + encodeURIComponent((a.topics || [])[0] || '')")+m.group(2)+X("esc((a.topics || [])[0] || a.type)")+m.group(3))
h=links(h)
open(OUT+'lib/design/pages/article.ts','w').write("""import { Header, Footer } from '../shared';
import { esc, fmt, authorLinks, art, avatar } from '../runtime';

%s
export function article(d: any): string {
  const a = d.article;
  return %s;
}
"""%(const_ts(),ts(h)))
print('article ok')

# =============== EXPERT PROFILE ===============
reset()
h=chrome(body('ExpertProfile'))
R=[]
bc=re.search(r'<span style="color:#0B2D4B;font-weight:600">Dr\. Amira Hassan</span>',h)
R.append((bc.start(),bc.end(),'<span style="color:#0B2D4B;font-weight:600">'+X('esc(x.name)')+'</span>'))
# portrait
pp=re.search(r'<div style="aspect-ratio:4/5;background:#E8E8E3;overflow:hidden;">(<svg.*?</svg>)</div>',h,re.S)
R.append((pp.start(1),pp.end(1),X('portrait(x)')))
# sidebar groups
gr='<div style="margin-bottom:32px"><p style="margin:0 0 12px;padding-top:14px;border-top:2px solid #0B2D4B;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#D45A1F">'
def group_expr(label,field):
    return ("(x.%s || []).length ? '%s%s</p>' + x.%s.map((v: string) => '<p style=\"margin:0;font-size:15px;line-height:1.9\">' + esc(v) + '</p>').join('') + '</div>' : ''"%(field,gr,label,field))
side0=h.index('<div style="margin-top:32px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:0 20px">')
side1=elem_end(h,side0)
side=h[side0:side1]
# locate groups within side
gs=[];pos=0
while True:
    i=side.find(gr,pos)
    if i<0:break
    e=elem_end(side,i); gs.append((i,e,re.search(r'color:#D45A1F">(.*?)</p>',side[i:e]).group(1))); pos=e
print([g[2] for g in gs])
FIELD={'Expertise':'expertise','Regions':'regions','Languages':'languages','Education':'education'}
sreg=[(g[0],g[1],X(group_expr(g[2],FIELD[g[2]]))) for g in gs if g[2] in FIELD]
mc=re.search(r'<div style="background:#F4F4F0;padding:24px">.*?</div>',side,re.S)
mct=mc.group(0)
mct=sub(mct,r'(<p style="margin:0 0 14px;font-size:15px;line-height:1\.5">)(.*?)(</p>)',lambda m:m.group(1)+X("esc(x.media_contact_name || '')")+'<br>'+X('esc(x.media_contact_email)')+m.group(3))
mct=rep(mct,'<a class="ul" href="#"','<a class="ul" href="mailto:'+X('esc(x.media_contact_email)')+'?subject=Interview request: '+X('encodeURIComponent(x.name)')+'"')
sreg.append((mc.start(),mc.end(),X("x.media_contact_email ? "+ts(mct)+" : ''")))
side=apply(side,sreg)
R.append((side0,side1,side))
# right column
tg=re.search(r'<p style="margin:0 0 10px;font-size:13px;font-weight:600;letter-spacing:\.2em;text-transform:uppercase;color:#D45A1F">(.*?)</p>',h,re.S)
R.append((tg.start(1),tg.end(1),X('esc(x.title)')))
h1=re.search(r'(<h1 style="margin:0 0 22px;font-size:56px;line-height:1\.05;font-weight:600">)(.*?)(</h1>)',h)
R.append((h1.start(2),h1.end(2),X('esc(x.name)')))
lede=re.search(r'(<p style="margin:0 0 24px;font-family:\'Libre Caslon Text\'[^"]*font-size:21px[^"]*">)(.*?)(</p>)',h,re.S)
R.append((lede.start(),lede.end(),X("bio.lede ? '"+lede.group(1).replace("'","\\'")+"' + bio.lede + '</p>' : ''")))
bd0=h.index('<div style="max-width:720px;display:flex;flex-direction:column;gap:18px;margin-bottom:32px">'); bd1=elem_end(h,bd0)
R.append((bd0,bd1,X("bio.rest ? '<div class=\"biobody\" style=\"max-width:720px;display:flex;flex-direction:column;gap:18px;margin-bottom:32px\">' + bio.rest + '</div>' : ''")))
# buttons row
br0=h.index('<div style="display:flex;flex-wrap:wrap;gap:12px"><a class="bd" href="#"'); br1=elem_end(h,br0)
row=h[br0:br1]
bds=re.search(r'<a class="bd" href="#" style="([^"]*)">Media enquiries</a>',row).group(1)
bns=re.search(r'<a class="bn" href="#" style="([^"]*)">Email</a>',row).group(1)
btn=("[x.media_contact_email ? '<a class=\"bd\" href=\"mailto:' + esc(x.media_contact_email) + '\" style=\"%s\">Media enquiries</a>' : '', x.media_contact_email ? '<a class=\"bn\" href=\"mailto:' + esc(x.media_contact_email) + '\" style=\"%s\">Email</a>' : '', x.linkedin_url ? '<a class=\"bn\" href=\"' + esc(x.linkedin_url) + '\" target=\"_blank\" rel=\"noopener\" style=\"%s\">LinkedIn</a>' : '', x.x_url ? '<a class=\"bn\" href=\"' + esc(x.x_url) + '\" target=\"_blank\" rel=\"noopener\" style=\"%s\">X</a>' : ''].join('')"%tuple(s.replace("'","\\'") for s in (bds,bns,bns,bns)))
R.append((br0,br1,'<div style="display:flex;flex-wrap:wrap;gap:12px">'+X(btn)+'</div>'))
# publications section
ps=h.index('<section id="publications"'); pe=h.index('</section>',ps)+10
sec=h[ps:pe]
sec=rep(sec,'Showing 8 of 24',X("'Showing ' + d.pubs.length + ' of ' + d.pubTotal"))
ct='<div class="lift reveal"'; ci=sec.index(ct); cits,cend=items(sec,ci,ct)
svgconst('SV_EPUB',[SVG_RE.search(i).group(0) for i in cits])
card=card_template(cits[0],'SV_EPUB')
sec=sec[:ci]+X("d.pubs.map((a: any, i: number) => "+ts(card)+").join('')")+sec[cend:]
R.append((ps,pe,X("d.pubs.length ? "+ts(sec)+" : ''")))
# videos section
vs=h.index('<section style="background:#0B2D4B;margin-top:72px">'); ve=h.index('</section>',vs)+10
sec=h[vs:ve]
sec=rep(sec,'Expert Takes by Dr. Amira Hassan',X("'Expert Takes by ' + esc(x.name)"))
rt='<a class="reel reveal"'; ri=sec.index(rt); rits,rend=items(sec,ri,rt)
it=rits[0]; svs=[m.group(0) for m in SVG_RE.finditer(it)]
it=rep(it,svs[0],X('v.mux_playback_id ? art(muxThumb(v.mux_playback_id), "") : ""'))
it=rep(it,'<a class="reel reveal" href="#"','<a class="reel reveal" href="#play" data-mux="'+X('esc(v.mux_playback_id)')+'" data-title="'+X('esc(v.title)')+'"')
it=sub(it,r'(padding:6px 9px">)[^<]*(</span>)',lambda m:m.group(1)+X('dur(v.duration_seconds)')+m.group(2))
it=sub(it,r'(class="hf" style="display:block;font-size:19px[^"]*">)(.*?)(</span>)',lambda m:m.group(1)+X('esc(v.title)')+m.group(3))
it=sub(it,r'(<span style="font-size:13px;color:#E8E8E3">)(.*?)(</span></span></a>)$',lambda m:m.group(1)+X('esc(x.name)')+m.group(3))
sec=sec[:ri]+X("d.videos.map((v: any) => "+ts(it)+").join('')")+sec[rend:]
R.append((vs,ve,X("d.videos.length ? "+ts(sec)+" : ''")))
# related experts
rs_=h.index('<section><div style="box-sizing:border-box;max-width:1280px;margin:0 auto;padding:64px 40px 96px">'); re2=h.index('</section>',rs_)+10
sec=h[rs_:re2]
tk='<a href="ExpertProfile.dc.html" style="display:block">'
ri=sec.index(tk); rits,rend=items(sec,ri,tk)
it=rits[0]; sv=SVG_RE.search(it).group(0)
it=rep(it,sv,X('portrait(r)')); it=rep(it,tk,'<a href="/experts/'+X('esc(r.slug)')+'" style="display:block">')
it=sub(it,r'(class="hf" style="[^"]*">)(.*?)(</p>)',lambda m:m.group(1)+X('esc(r.name)')+m.group(3))
it=sub(it,r'(color:#4A5A6A">)(.*?)(</p></a>)$',lambda m:m.group(1)+X('esc(r.title)')+m.group(3))
sec=sec[:ri]+X("d.related.map((r: any) => "+ts(it)+").join('')")+sec[rend:]
R.append((rs_,re2,X("d.related.length ? "+ts(sec)+" : ''")))
h=apply(h,R)
h=links(h)
open(OUT+'lib/design/pages/expert.ts','w').write("""import { Header, Footer } from '../shared';
import { esc, fmt, authorLinks, art, avatar, portrait, muxThumb, dur } from '../runtime';

%s
export function expert(d: any): string {
  const x = d.expert;
  const m = /<p>([\\s\\S]*?)<\\/p>/.exec(x.bio_html || '');
  const bio = { lede: m ? m[1] : '', rest: m ? (x.bio_html || '').replace(m[0], '').trim() : (x.bio_html || '') };
  return %s;
}
"""%(const_ts(),ts(h)))
print('expert ok')
