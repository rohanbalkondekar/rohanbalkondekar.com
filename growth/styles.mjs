export const css = `
@font-face{font-family:Geist;src:url('/fonts/geist.woff2') format('woff2');font-weight:100 900;font-display:swap}
*{box-sizing:border-box}
:root{color-scheme:dark;--bg:#11130F;--text:#F4F1E9;--body:#A9ABA2;--muted:#8E9187;--line:#282A25;--strong:#45483F;--raised:#22241F;--bar:#6B6E64;--accent:#5EEAD4;--mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,monospace}
:root[data-theme=light]{color-scheme:light;--bg:#F4F1E9;--text:#151712;--body:#55594F;--muted:#62675D;--line:#DDD9CE;--strong:#B9B6AA;--raised:#E5E1D7;--bar:#A3A297;--accent:#0F766E}
:root[data-theme=dark]{--bg:#0F172A;--text:#E2E8F0;--body:#94A3B8;--muted:#91A1B9;--line:#1E293B;--strong:#475569;--raised:#1E293B;--bar:#64748B}
:root[data-theme=light] .home img{content:url(/img/mark-light.svg?v=fan)}
body{margin:0;color:var(--body);background:var(--bg);font:400 15px/1.6 Geist,system-ui,sans-serif;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
main{width:min(100% - 48px,960px);margin:0 auto}
header{display:flex;align-items:center;justify-content:space-between;padding:28px 0;font-size:14px}
.home{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;letter-spacing:-.01em;color:var(--text)}
a{color:var(--body);text-decoration:none}a:hover,summary:hover{color:var(--text)}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:3px}
p{margin:0}h1,h2,dd{margin:0;color:var(--text);font-weight:600}
h1{margin-top:52px;font-size:clamp(32px,5vw,42px);letter-spacing:-.036em;line-height:1.1}
h2{font-size:20px;letter-spacing:-.02em;line-height:1.3;margin-bottom:6px}
.intro{margin-top:12px;font-size:16px;text-wrap:pretty}
dl{display:grid;grid-template-columns:repeat(4,1fr);margin:44px 0 0;border-block:1px solid var(--line)}
dl>div{padding:22px 20px 24px}dl>div:first-child{padding-left:0}dl>div+div{border-left:1px solid var(--line)}
dt{font-size:14px}
dd{margin:4px 0 6px;font-size:32px;line-height:1.2;letter-spacing:-.03em}
small{display:block;color:var(--muted);font-weight:400;font-size:13px;line-height:1.5}
.gains{display:block;width:fit-content;color:var(--text);text-decoration:underline;text-decoration-color:var(--strong);text-underline-offset:3px}.gains:hover{text-decoration-color:currentColor}
.timeline{margin:44px 0 64px}.timeline>span{display:block;scroll-margin-top:16px}
.tabs{display:flex;gap:24px;border-bottom:1px solid var(--line)}
button{border:0;background:none;font:inherit;cursor:pointer;color:var(--body);padding:0;touch-action:manipulation}
button:hover{color:var(--text)}
.tabs button{padding:10px 0;margin-bottom:-1px;border-bottom:1px solid transparent;font-weight:500}
.tabs [aria-pressed=true]{color:var(--text);border-color:var(--text)}
.headline{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap;margin:24px 0 0}
.headline strong{font-weight:600;font-size:22px;color:var(--text);letter-spacing:-.025em}
.filters{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:20px 0 0}.filters:empty{display:none}
.filters select{appearance:none;height:36px;color:var(--text);border:1px solid var(--line);border-radius:6px;font:inherit;font-size:14px;padding:0 34px 0 12px;cursor:pointer;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none' stroke='%237D8077' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1 1 4 4 4-4'/%3E%3C/svg%3E") right 12px center no-repeat var(--bg)}
.filters select:hover{border-color:var(--strong)}
.period{display:inline-flex;height:36px;border-radius:6px;padding:3px;border:1px solid var(--line);margin-left:auto}
.period button{font-size:14px;padding:0 12px;border-radius:3px}
.period button[aria-pressed=true]{background:var(--raised);color:var(--text)}
.graph{height:clamp(190px,28vw,264px);position:relative;margin:4px 0 44px 48px}
.axis{position:absolute;left:-48px;top:0;bottom:0;width:38px;font:11px/0 var(--mono);color:var(--muted)}
.axis span{position:absolute;right:0}
.graph svg{height:100%;width:100%;display:block;overflow:visible}
.graph path{vector-effect:non-scaling-stroke;fill:none;stroke:var(--line);stroke-width:1}
.graph .line{stroke:var(--text);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.graph .line.partial{stroke-dasharray:3 5}
.point{position:absolute;top:0;height:94%;transform:translateX(-50%)}
.point:before,.cumulative .point[aria-pressed=true]:after{content:"";position:absolute}
.cumulative .point:before{left:50%;top:var(--top);width:10px;height:10px;border-radius:50%;transform:translate(-50%,-50%);z-index:1}
.cumulative .point[aria-pressed=true]:before{background:var(--accent);border:0;box-shadow:0 0 0 3px var(--bg)}
.cumulative .point[aria-pressed=true]:after{left:50%;top:12%;bottom:0;width:1px;background:var(--strong)}
.bars .point:before{left:20%;width:60%;top:var(--top);height:max(2px,var(--height));background:var(--bar);border-radius:2px 2px 0 0}
.bars .point.partial:before{background:repeating-linear-gradient(-45deg,var(--bar) 0 2px,transparent 2px 5px);box-shadow:inset 0 0 0 1px var(--bar)}
.bars .point[aria-pressed=true]{--bar:var(--accent)}
.tick{position:absolute;top:calc(94% + 12px);transform:translateX(-50%);color:var(--muted);font:11px var(--mono);white-space:nowrap}
.readout{min-height:46px;margin:0 0 14px}
output{display:block;color:var(--text);font-size:14px;font-weight:500}
.explain,section>p,footer,details p{font-size:14px;max-width:72ch}
.explain{color:var(--muted)}
.lists{display:grid;grid-template-columns:1fr 1fr;gap:56px;margin-bottom:56px}
table{width:100%;border-collapse:collapse;margin-top:16px;text-align:right;color:var(--text)}
th,td{border-top:1px solid var(--line);padding:11px 0}
th{font-weight:500;text-align:left}td{font-weight:500}td:last-child{width:76px}
.aside{color:var(--muted);font-weight:400;font-size:13px}
.lists .missing{border-top:1px solid var(--line);padding-top:12px;font-size:13px;color:var(--muted)}
summary{cursor:pointer;color:var(--text);font-weight:500}details p{margin:12px 0}
footer{margin:40px 0 56px;border-top:1px solid var(--line);padding-top:24px;color:var(--muted)}
header nav{display:flex;align-items:center;gap:8px}
.theme{display:grid;place-items:center;width:44px;height:44px;margin:-10px -15px -10px 0;-webkit-tap-highlight-color:transparent}.theme svg{width:15px;height:15px;fill:currentColor}
footer nav{display:flex;gap:20px;margin-top:16px}footer nav a{color:var(--text)}footer nav a:hover{text-decoration:underline;text-underline-offset:3px}
[hidden]{display:none!important}
@media(max-width:695px){
main{width:calc(100% - 40px)}header{padding:20px 0}h1{margin-top:32px}
dl{grid-template-columns:1fr 1fr;margin-top:32px}dl>div,dl>div:first-child{padding:16px 0}
dl>div:nth-child(even){padding-left:16px}dl>div:nth-child(3){border-left:0}dl>div:nth-child(n+3){border-top:1px solid var(--line)}
dd{font-size:28px}small{font-size:12px}
.timeline{margin:32px 0 48px}
.period{order:-1;width:100%;height:40px;margin:0}.period button{flex:1}
.filters select{flex:1;min-width:0;height:40px;font-size:16px}
.graph{margin-left:40px}.axis{left:-40px;width:32px;font-size:10px}
.lists{grid-template-columns:minmax(0,1fr);gap:44px;margin-bottom:44px}
}
`;
