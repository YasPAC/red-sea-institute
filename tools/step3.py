from lib import *
def chrome(h):
    hd=re.search(r'<dc-import name="Header" active="([^"]*)"[^>]*></dc-import>',h)
    h=h.replace(hd.group(0),X("Header('%s')"%hd.group(1)))
    return re.sub(r'<dc-import name="Footer"[^>]*></dc-import>',X('Footer()'),h)

# =============== PUBLICATIONS ===============
reset()
h=chrome(body('Publications'))
h=rep(h,'<form aria-label="Filter publications" style="flex:1 1 260px;max-width:300px">','<form id="pubfilter" action="/publications" method="get" aria-label="Filter publications" style="flex:1 1 260px;max-width:300px">')
h=rep(h,'<input id="ps" type="search" placeholder="Search publications"','<input id="ps" name="q" value="'+X('esc(d.f.q)')+'" type="search" placeholder="Search publications"')
TYPE={'Policy briefs':'Policy brief','Reports':'Report','Working papers':'Working paper','Commentary':'Commentary','Data and trackers':'Data','Podcasts':'Podcast'}
def fix_fieldset(m):
    fs=m.group(0); legend=re.search(r'<legend[^>]*>(.*?)</legend>',fs).group(1)
    field={'Type':'type','Topic':'topic','Region':'region'}[legend]
    def cb(mm):
        attrs,label=mm.group(1),mm.group(2)
        style=re.search(r'style="([^"]*)"',mm.group(0)).group(1)
        if label.startswith('All '):
            return '<input type="checkbox" '+X("d.f.%s.length ? '' : 'checked'"%field)+' style="%s" data-all>%s</label>'%(style,label)
        val=TYPE.get(label,label) if field=='type' else label
        return '<input type="checkbox" name="%s" value="%s" '%(field,val)+X("d.f.%s.includes('%s') ? 'checked' : ''"%(field,val.replace("'","\\'")))+' style="%s">%s</label>'%(style,label)
    return re.sub(r'<input type="checkbox"([^>]*)>(.*?)</label>',cb,fs,flags=re.S)
h=re.sub(r'<fieldset.*?</fieldset>',fix_fieldset,h,flags=re.S)
h=sub(h,r'<select id="py" style="([^"]*)"><option>All years</option><option>2026</option></select>',
  lambda m:'<select id="py" name="year" data-auto style="%s">'%m.group(1)+X("'<option value=\"\">All years</option>' + d.years.map((y: string) => '<option' + (d.f.year === y ? ' selected' : '') + '>' + y + '</option>').join('')")+'</select>')
h=rep(h,'<a class="bn" href="#" style="height:48px;padding:0 18px;display:flex;align-items:center;border:1.5px solid #0B2D4B;font-size:14px;font-weight:600">Clear</a>','<a class="bn" href="/publications" style="height:48px;padding:0 18px;display:flex;align-items:center;border:1.5px solid #0B2D4B;font-size:14px;font-weight:600">Clear</a>')
h=rep(h,'[000] results',X("d.total + (d.total === 1 ? ' result' : ' results')"))
h=sub(h,r'<select id="so" style="([^"]*)"><option>Newest first</option><option>Oldest first</option></select>',
  lambda m:'<select id="so" name="sort" form="pubfilter" data-auto style="%s"><option value="new"'%m.group(1)+X("d.f.sort === 'old' ? '' : ' selected'")+'>Newest first</option><option value="old"'+X("d.f.sort === 'old' ? ' selected' : ''")+'>Oldest first</option></select>')
a0=h.index('<article'); n0=h.index('<nav aria-label="Pagination"')
its,end=items(h,a0,'<article')
assert end==n0
svgs=[SVG_RE.search(i).group(0) for i in its]; svgconst('SV_PUBS',svgs)
it=its[0]
it=rep(it,svgs[0],X('art(a.hero_image_url, SV_PUBS[i % SV_PUBS.length])'))
it=sub(it,r'(uppercase;color:#D45A1F">)(.*?)(</span><span style="font-size:13px;color:#4A5A6A">)(.*?)(</span>)',lambda m:m.group(1)+X('esc(a.type)')+m.group(3)+X('fmt(a.published_at)')+m.group(5))
it=sub(it,r'<a class="hf" href="Article.dc.html"([^>]*)>(.*?)</a>',lambda m:'<a class="hf" href="/publications/'+X('esc(a.slug)')+'"'+m.group(1)+'>'+X('esc(a.title)')+'</a>')
it=sub(it,r'By (<a .*?</a>)(?:, <a .*?</a>)*</span>','By '+X('authorLinks(a.authors)')+'</span>')
pm=re.search(r'<p style="(margin:0;font-family:[^"]*font-size:17px[^"]*)">(.*?)</p>',it,re.S)
it=it.replace(pm.group(0),X("a.summary ? '<p style=\"%s\">' + esc(a.summary) + '</p>' : ''"%pm.group(1).replace("'","\\'")))
tg=re.search(r'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">(.*?)</div></div></article>',it,re.S)
tags=re.findall(r'<a href="#" style="([^"]*)">(.*?)</a>',tg.group(1))
tagstyle=tags[0][0]; pdfstyle=tags[-1][0]
tag_expr=("[...(a.topics || []).map((t: string) => ['topic', t]), ...(a.regions || []).map((t: string) => ['region', t])].slice(0, 3).map(([k, t]: string[]) => '<a href=\"/publications?' + k + '=' + encodeURIComponent(t) + '\" style=\"%s\">' + esc(t) + '</a>').join('') + (a.pdf_url ? '<a href=\"' + esc(a.pdf_url) + '\" target=\"_blank\" rel=\"noopener\" style=\"%s\">PDF</a>' : '')"%(tagstyle,pdfstyle))
it=it.replace(tg.group(1),X(tag_expr))
empty='<p style="margin:48px 0;font-size:17px;color:#4A5A6A">No publications match these filters. <a href="/publications" style="color:#0B2D4B;border-bottom:2px solid #D45A1F">Clear filters</a></p>'
lst=X("d.items.length ? d.items.map((a: any, i: number) => "+ts(it)+").join('') : (d.filtered ? "+ts(empty)+" : "+ts(h[a0:end])+")")
h=h[:a0]+lst+h[end:]
pe=elem_end(h,h.index('<nav aria-label="Pagination"'))
h=h[:h.index('<nav aria-label="Pagination"')]+X('d.items.length ? pager(d.page, d.pages, d.href) : ""')+h[pe:]
h=links(h)
mod="""import { Header, Footer } from '../shared';
import { esc, fmt, authorLinks, art, pager } from '../runtime';

%s
export function publications(d: any): string {
  return %s;
}
"""%(const_ts(),ts(h))
open(OUT+'lib/design/pages/publications.ts','w').write(mod)
print('publications ok')

# =============== EXPERTS ===============
reset()
h=chrome(body('Experts'))
h=rep(h,'<form style="box-sizing:border-box;max-width:1280px;margin:0 auto;padding:28px 40px;display:flex;flex-wrap:wrap;gap:16px 20px;align-items:flex-end">','<form action="/experts" method="get" style="box-sizing:border-box;max-width:1280px;margin:0 auto;padding:28px 40px;display:flex;flex-wrap:wrap;gap:16px 20px;align-items:flex-end">')
h=rep(h,'<input id="es" type="search" placeholder="Name or keyword"','<input id="es" name="q" value="'+X('esc(d.f.q)')+'" type="search" placeholder="Name or keyword"')
for sid,fld in [('er','region'),('et','topic'),('eo','role')]:
    def fixsel(m,fld=fld):
        opts=re.findall(r'<option>(.*?)</option>',m.group(2))
        o=''
        for k,t in enumerate(opts):
            if k==0: o+='<option value="">%s</option>'%t
            else: o+='<option value="%s"'%t+X("d.f.%s === '%s' ? ' selected' : ''"%(fld,t.replace("'","\\'")))+'>%s</option>'%t
        return '<select id="%s" name="%s" data-auto %s</select>'%(sid,fld,m.group(1).split('"',0)[0])
    pat=r'<select id="%s" (style="[^"]*")>(.*?)</select>'%sid
    def mk(m,fld=fld,sid=sid):
        opts=re.findall(r'<option>(.*?)</option>',m.group(2)); o=''
        for k,t in enumerate(opts):
            if k==0: o+='<option value="">%s</option>'%t
            else: o+='<option value="%s"'%t+X("d.f.%s === '%s' ? ' selected' : ''"%(fld,t.replace("'","\\'")))+'>%s</option>'%t
        return '<select id="%s" name="%s" data-auto %s>%s</select>'%(sid,fld,m.group(1),o)
    h=sub(h,pat,mk)
h=rep(h,'<a class="bn bl" href="#" style="height:52px','<a class="bn bl" href="/experts" style="height:52px')
# alphabet nav
n0=h.index('<nav aria-label="Alphabetical"'); n1=elem_end(h,n0)
nav=h[n0:n1]
navopen=re.match(r'<nav[^>]*>',nav).group(0)
allst=re.search(r'<a class="bd" href="#" style="([^"]*)">All</a>',nav).group(1)
lst_=re.search(r'<a href="#" style="([^"]*)">A</a>',nav).group(1)
act=allst.replace('padding:0 12px','')
alpha=X("['All', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')].map((l: string) => { const on = l === 'All' ? !d.f.letter : d.f.letter === l; return '<a ' + (on ? 'class=\"bd\" ' : '') + 'href=\"' + (l === 'All' ? '/experts' : '/experts?letter=' + l) + '\" style=\"' + (on ? '%s' : '%s') + '\">' + l + '</a>'; }).join('')"%(allst,lst_))
h=h[:n0]+navopen+alpha+'</nav>'+h[n1:]
h=rep(h,'[000] results',X("d.total + (d.total === 1 ? ' result' : ' results')"))
g0=h.index('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:48px 32px">')
gopen='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:48px 32px">'
tok='<a href="ExpertProfile.dc.html" style="display:block">'
its,end=items(h,g0+len(gopen),tok)
it=its[0]; sv=SVG_RE.search(it).group(0)
it=rep(it,sv,X('portrait(x)'))
it=rep(it,tok,'<a href="/experts/'+X('esc(x.slug)')+'" style="display:block">')
it=sub(it,r'(class="hf" style="[^"]*">)(.*?)(</p>)',lambda m:m.group(1)+X('esc(x.name)')+m.group(3))
it=sub(it,r'(color:#4A5A6A">)(.*?)(</p><p style="margin:0;font-size:12px)',lambda m:m.group(1)+X('esc(x.title)')+m.group(3))
it=sub(it,r'(color:#D45A1F;line-height:1\.5">)(.*?)(</p>)',lambda m:m.group(1)+X("esc([(x.expertise || [])[0], (x.regions || [])[0]].filter(Boolean).join(' · '))")+m.group(3))
empty='<p style="margin:24px 0 48px;font-size:17px;color:#4A5A6A">No experts match these filters. <a href="/experts" style="color:#0B2D4B;border-bottom:2px solid #D45A1F">Clear filters</a></p>'
inner=X("d.items.length ? d.items.map((x: any) => "+ts(it)+").join('') : (d.filtered ? "+ts(empty)+" : "+ts(h[g0+len(gopen):end])+")")
h=h[:g0+len(gopen)]+inner+h[end:]
p0=h.index('<nav aria-label="Pagination"'); p1=elem_end(h,p0)
h=h[:p0]+X('d.items.length ? pager(d.page, d.pages, d.href) : ""')+h[p1:]
h=links(h)
mod="""import { Header, Footer } from '../shared';
import { esc, portrait, pager } from '../runtime';

export function experts(d: any): string {
  return %s;
}
"""%ts(h)
open(OUT+'lib/design/pages/experts.ts','w').write(mod)
print('experts ok')
