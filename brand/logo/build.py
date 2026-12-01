# Builds the logo SVGs in brand/logo/ from Geist 800. Run from the repo root: python3 brand/logo/build.py (needs fonttools + brotli).
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
T1,T2,NAVY,PAPER,INK_D,INK_L='#5EEAD4','#3B82F6','#0F172A','#FBFCFD','#E2E8F0','#0B1220'
font=instantiateVariableFont(TTFont('fonts/geist.woff2'),{'wght':800})
gs=font.getGlyphSet(); cmap=font.getBestCmap()
def run(text,track=-28):
    pen=SVGPathPen(gs); x=0
    for ch in text:
        g=gs[cmap[ord(ch)]]; g.draw(TransformPen(pen,(1,0,0,-1,x,0))); x+=g.width+track
    return pen.getCommands(), x-track
def eye(cx,cy,r):  # peacock eye: rings touch at the bottom, navy pupil
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{T1}"/><circle cx="{cx}" cy="{cy+r*.375:.1f}" r="{r*.625:.1f}" fill="{T2}"/>'
            f'<circle cx="{cx}" cy="{cy+r*.703:.1f}" r="{r*.297:.1f}" fill="{NAVY}"/>')
R,_=run('R'); RX=659  # right edge of R at wght 800
def mark(ink, r=82, gap=30):
    cx=RX+gap+r
    return f'<path d="{R}" fill="{ink}"/>'+eye(cx,-r,r), (40, -760, cx+r+30, 800)
def svgfile(body,box,extra=''):
    x,y,w,h=box; return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w-x} {h}" {extra}>{body}</svg>\n'
out={}
for k,ink in (('dark',INK_D),('light',INK_L)):
    b,box=mark(ink); out[f'mark-{k}']=svgfile(b,box)
    W,ww=run('Rohan Balkondekar'); r=96
    out[f'wordmark-{k}']=svgfile(f'<path d="{W}" fill="{ink}"/>'+eye(ww+26+r,-r,r),(-10,-760,ww+26+2*r+20,800))
# app icon / avatar: navy square, mark centred
b,_=mark(INK_D); x0,x1,s=68,RX+30+2*82,0.6
tx=500-(x0+x1)/2*s; ty=500+710/2*s
out['icon']=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" rx="220" fill="{NAVY}"/><g transform="translate({tx:.0f},{ty:.0f}) scale({s})">{b}</g></svg>\n'
out['eye']=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">{eye(0,0,100)}</svg>\n'
for n,s in out.items(): open(f'brand/logo/{n}.svg','w').write(s)
open('img/eye.svg','w').write(out['eye'])
print(list(out))
