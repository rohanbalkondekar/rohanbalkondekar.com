export const css = `
@font-face{font-family:Geist;src:url('/fonts/geist.woff2') format('woff2');font-weight:100 900;font-display:swap}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
:root{color-scheme:dark;--bg:#11130F;--text:#F4F1E9;--body:#A9ABA2;--muted:#8E9187;--line:#282A25;--strong:#45483F;--accent:#5EEAD4;--mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,monospace}
:root[data-theme=light]{color-scheme:light;--bg:#F4F1E9;--text:#151712;--body:#55594F;--muted:#62675D;--line:#DDD9CE;--strong:#B9B6AA;--accent:#0F766E}
:root[data-theme=dark]{--bg:#0F172A;--text:#E2E8F0;--body:#94A3B8;--muted:#91A1B9;--line:#1E293B;--strong:#475569;}
:root[data-theme=light] .home img{content:url(/img/mark-light.svg?v=fan)}
body{margin:0;color:var(--body);background:var(--bg);font:400 15px/1.6 Geist,system-ui,sans-serif;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
main{width:min(100% - 48px,960px);margin:0 auto}
header{display:flex;align-items:center;justify-content:space-between;padding:28px 0;font-size:14px}
.home{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;letter-spacing:-.01em;color:var(--text)}
a{color:var(--body);text-decoration:none;-webkit-tap-highlight-color:transparent}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:3px}
p{margin:0}h1,h2{margin:0;color:var(--text);font-weight:600}
h1{margin-top:52px;font-size:clamp(32px,5vw,42px);letter-spacing:-.036em;line-height:1.1}
h2{font-size:15px;letter-spacing:-.01em;line-height:1.3}
.intro{margin-top:12px;font-size:16px;text-wrap:pretty}
.total{margin-top:56px;font-size:16px}
.total strong{display:block;color:var(--text);font-size:clamp(64px,13vw,120px);font-weight:600;letter-spacing:-.035em;line-height:1;margin:0 0 12px -.04em}
button{border:0;background:none;font:inherit;cursor:pointer;color:var(--body);padding:0;touch-action:manipulation}
@media(hover:hover){a:hover,button:hover{color:var(--text)}}
figure{margin:56px 0 32px}
.graph{position:relative;height:clamp(220px,34vw,320px);margin:0 6px 0 48px}
.graph svg{display:block;width:100%;height:100%;overflow:visible}
.graph path{vector-effect:non-scaling-stroke;fill:none;stroke:var(--line);stroke-width:1}
.graph .area{stroke:none;fill:var(--text);opacity:.05}
.graph .line{stroke:var(--text);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.level,.tick{position:absolute;color:var(--muted);font:11px/1 var(--mono);white-space:nowrap}
.level{right:calc(100% + 14px);transform:translateY(-50%)}
.tick{top:calc(100% + 14px);transform:translateX(-50%)}
.tick:last-child{transform:translateX(calc(-100% + 6px))}
.graph{touch-action:pan-y;-webkit-tap-highlight-color:transparent}
.point{position:absolute;touch-action:pan-y;top:0;height:100%;transform:translateX(-50%);outline:0}
.point:before,.point.on:after{content:"";position:absolute;left:50%;transform:translate(-50%,-50%)}
.point.last:before,.point.on:before{top:var(--y);width:10px;height:10px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px var(--bg);z-index:1}
.graph:has(.on) .last:not(.on):before{display:none}
.point.on:after{top:0;height:100%;width:1px;transform:translateX(-50%);background:var(--strong)}
figcaption{margin-top:48px;min-height:44px;font-size:14px;color:var(--muted);text-wrap:pretty}
.weeks{margin:0 0 48px}.weeks thead th{text-align:right;color:var(--body);font-size:13px;font-weight:400;border:0}
.weeks th:first-child{text-align:left}.weeks td{width:21%}.weeks td.aside{font-size:inherit}
table small{display:block;color:var(--muted);font-size:12px;font-weight:400}
.accounts{margin-top:28px}.accounts table{margin-top:10px}.accounts td{width:28%}.accounts thead th{vertical-align:bottom;line-height:1.3}.accounts td small{font-size:11px}
.creator{font-size:24px;letter-spacing:-.025em}.creator+.intro{margin-top:4px}
.lists{display:grid;grid-template-columns:1fr 1fr;gap:56px;margin-bottom:56px}
table{width:100%;border-collapse:collapse;margin-top:14px;text-align:right;color:var(--text)}
th,td{border-top:1px solid var(--line);padding:11px 0;font-weight:500}
th{text-align:left}td:last-child{width:76px}
.aside{color:var(--muted);font-weight:400;font-size:13px}
footer{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px 24px;margin:40px 0 56px;border-top:1px solid var(--line);padding-top:24px;color:var(--muted);font-size:14px}
header nav{display:flex;align-items:center;gap:8px}
.theme{display:grid;place-items:center;width:44px;height:44px;margin:-10px -15px -10px 0;-webkit-tap-highlight-color:transparent}.theme svg{width:15px;height:15px;fill:currentColor}
footer nav{display:flex;gap:20px}footer nav a{color:var(--text)}footer nav a:hover{text-decoration:underline;text-underline-offset:3px}
@media(max-width:695px){
.weeks{font-size:14px}.weeks thead th,table small{font-size:11px}header{padding:20px 0}h1{margin-top:32px}.intro{text-wrap:balance}
header nav a,.home,footer a{padding-block:11px}footer nav{margin-block:-11px}
.total{margin-top:40px}figure{margin:40px 0 24px}.graph{margin-left:40px}.level{right:calc(100% + 10px)}
.lists{grid-template-columns:minmax(0,1fr);gap:44px;margin-bottom:44px}
}
`;
