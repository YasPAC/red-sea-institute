from lib import *
os.makedirs(OUT+'lib/design/pages',exist_ok=True)
# ---------- CSS: union of every helmet <style> line across the real pages ----------
pages=['Main','Header','Footer','Article','Contact','Register','Research','Geopolitics','MaritimeSecurity','Geoeconomics','Climate','WhoWeAre','MissionVision','CoreValues','Experts','ExpertProfile','Publications']
seen=[];lines=[]
for f in pages:
    s=read(f); hh=s[:s.index('</helmet>')]
    for st in re.findall(r'<style>(.*?)</style>',hh,flags=re.S):
        for l in st.split('\n'):
            if l.strip() and l not in seen: seen.append(l); lines.append(l)
css='\n'.join(lines)
css+='''
/* article body from the editor: same look as the design's hand-set paragraphs */
.artbody p{font-family:'Libre Caslon Text','Adobe Caslon Pro',Georgia,serif;font-size:18px;line-height:1.65;margin:0 0 18px;color:#1B2B3A}
.artbody h2{margin:34px 0 14px;font-size:clamp(23px,2vw,28px);line-height:1.2;font-weight:600;color:#0B2D4B}
.artbody h3{margin:28px 0 12px;font-size:20px;line-height:1.25;font-weight:600;color:#0B2D4B}
.artbody ul,.artbody ol{font-family:'Libre Caslon Text','Adobe Caslon Pro',Georgia,serif;font-size:18px;line-height:1.65;margin:0 0 18px;padding-left:24px;color:#1B2B3A}
.artbody a{color:#2F6F8F;text-decoration:underline}
.artbody blockquote{margin:24px 0;padding-left:22px;border-left:4px solid #D45A1F;font-style:italic}
.artbody img{max-width:100%;height:auto;margin:20px 0}
.biobody p{margin:0;font-family:'Libre Caslon Text','Adobe Caslon Pro',Georgia,serif;font-size:17px;line-height:1.75;color:#2A3B4C}
.biobody a{color:#2F6F8F;text-decoration:underline}
'''
open(OUT+'app/design.css','w').write(css)
print('css lines',len(lines))
# fonts link
s=read('Main'); fl=re.search(r'<link rel="stylesheet" href="(https://fonts\.googleapis\.com[^"]+)"',s).group(1)
open(OUT+'lib/design/fonts.ts','w').write('export const FONTS_URL = %s;\n'%json.dumps(fl))

# ---------- faces & avatars ----------
b=body('Experts')
faces=[]
for m in re.finditer(r'<div style="aspect-ratio:4/5;background:#E8E8E3;overflow:hidden;">(<svg.*?</svg>)</div>',b,flags=re.S):
    if m.group(1) not in faces: faces.append(m.group(1))
av=[]
for f in ['Main','Article','ExpertProfile']:
    for m in re.finditer(r'<div style="[^"]*border-radius:50%[^"]*">(<svg.*?</svg>)</div>',body(f),flags=re.S):
        if m.group(1) not in av: av.append(m.group(1))
open(OUT+'lib/design/faces.ts','w').write('export const FACES: string[] = [%s];\nexport const AVATARS: string[] = [%s];\n'%(','.join(ts(x) for x in faces),','.join(ts(x) for x in av)))
print('faces',len(faces),'avatars',len(av))

# ---------- shared header / footer ----------
hd=body('Header'); hd=links(hd)
for i,lab in enumerate(['About RSI','Research','Contact']):
    hd=hd.replace('{{l%d}}'%i, X("c('%s')"%lab))
nav='<nav aria-label="Main" style="display:flex;flex-wrap:wrap;gap:4px 32px;align-self:stretch;align-items:stretch">'
assert nav in hd
hd=hd.replace(nav,nav+'<a href="/" style="font-size:15px;font-weight:500;display:flex;align-items:center;border-bottom:3px solid '+X("c('Home')")+';color:#0B2D4B">Home</a>',1)
ft=links(body('Footer'))
assert ' Open access publications. CC BY 4.0' in ft
ft=ft.replace(' Open access publications. CC BY 4.0','')
ctc='<a href="/contact" style="font-size:15px;font-weight:500;display:flex;align-items:center;border-bottom:3px solid '+X("c('Contact')")+';color:#0B2D4B">Contact</a>'
assert ctc in hd, 'contact link'
hd=hd.replace(ctc,'<a href="/forum" style="font-size:15px;font-weight:500;display:flex;align-items:center;border-bottom:3px solid '+X("c('Forum')")+';color:#0B2D4B">Red Sea Forum</a>'+ctc,1)
ft=sub(ft,r'<form style="flex:1 1 420px;display:flex;flex-wrap:wrap;gap:10px">','<form data-rsi="subscribe" style="flex:1 1 420px;display:flex;flex-wrap:wrap;gap:10px">')
ft=rep(ft,'<input id="fe" type="email"','<input id="fe" name="email" required type="email"')
open(OUT+'lib/design/shared.ts','w').write("export function Header(active = ''): string {\n  const c = (x: string) => (active === x ? '#D45A1F' : 'transparent');\n  return %s;\n}\n\nexport function Footer(): string {\n  return %s;\n}\n"%(ts(hd),ts(ft)))
print('shared ok')
