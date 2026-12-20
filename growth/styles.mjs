export const css = `
@font-face{font-family:Geist;src:url('/fonts/geist.woff2') format('woff2');font-weight:100 900;font-display:swap}
*{box-sizing:border-box}
:root{color-scheme:dark;--bg:#0F172A;--text:#E2E8F0;--body:#94A3B8;--muted:#91A1B9;--teal:#5EEAD4;--blue:#3B82F6;--line:#27354b;--mono:ui-monospace,SFMono-Regular,Consolas,monospace}
body{margin:0;color:var(--body);background:radial-gradient(ellipse 60% 80% at 70% 50%,#122044 0%,transparent 70%) top center/100% 900px no-repeat,var(--bg);font:400 16px/1.55 Geist,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
main{width:min(90%,920px);margin:0 auto}
header,nav,.home,.tabs{display:flex;align-items:center;gap:22px}
header{justify-content:space-between;padding:36px 0 0;font-size:15px}
.home{font-size:17px;font-weight:600;gap:11px;letter-spacing:-.025em;color:var(--text)}
a{color:var(--body);text-decoration:none}a:hover,summary:hover{color:var(--teal)}
:focus-visible{outline:2px solid var(--teal);outline-offset:4px}
p{margin:0} h1,h2,dd{margin:0;color:var(--text);font-weight:650;letter-spacing:-.041em;line-height:1.1}
.kicker{margin:74px 0 15px;text-transform:uppercase;font:12px var(--mono);color:var(--teal);letter-spacing:.08em}
h1{font-size:clamp(40px,7.7vw,72px)}
h1 span{background:linear-gradient(90deg,var(--teal),var(--blue));background-clip:text;color:transparent}
.intro{margin-top:16px;font-size:clamp(16px,2vw,19px);letter-spacing:-.014em}
dl{display:grid;grid-template-columns:1fr 1fr 1.25fr 1.25fr;gap:24px 20px;padding:30px 0 34px;margin:43px 0 0;border-block:1px solid var(--line)}
dt{font-size:15px}
dd{margin:7px 0;font-weight:600;font-size:clamp(33px,5vw,47px);font-variant-numeric:tabular-nums}
small,td time{display:block;color:var(--muted);font-weight:400;font-size:13px}
.timeline{margin:28px 0 48px}.tabs{gap:24px}
button{border:0;background:none;font:inherit;cursor:pointer;color:var(--body);padding:0;touch-action:manipulation}
.tabs button{font-size:15px;letter-spacing:-.015em;padding:10px 0;border-bottom:2px solid transparent}
.tabs [aria-pressed=true]{color:var(--text);border-color:var(--teal);font-weight:600}
output{display:block;padding:25px 0 0;color:var(--text);font:14px/1.6 var(--mono);letter-spacing:-.025em}
.graph{height:clamp(154px,24vw,228px);position:relative;margin:6px 0 36px 50px}
.axis{position:absolute;left:-50px;top:12%;bottom:6%;width:41px;display:flex;flex-direction:column;justify-content:space-between;text-align:right;font:11px/0 var(--mono);color:var(--muted)}
svg{height:100%;width:100%;display:block;overflow:visible}
path{vector-effect:non-scaling-stroke;fill:none;stroke:var(--line)}
.line{stroke:var(--teal);stroke-width:2.4;stroke-linejoin:round}
.area{stroke:none;fill:var(--teal);fill-opacity:.055}
.point,.tick{transform:translate(-50%,-50%);position:absolute}
.point{width:min(38px,9%);height:38px;display:grid;place-items:center}
.point::before{content:"";width:8px;height:8px;border-radius:50%;border:2px solid var(--teal);background:var(--bg)}
.point[aria-pressed=true]::before{background:var(--teal);box-shadow:0 0 0 6px #5eead41a}
.tick{top:calc(94% + 24px);color:var(--muted);font:12px var(--mono);white-space:nowrap}
.explain,section>p,footer,details p{font-size:14px}
h2{font-size:29px;margin-bottom:9px}
table{width:100%;border-collapse:collapse;margin:18px 0 28px;text-align:right;color:var(--text)}
th,td{border-bottom:1px solid var(--line);padding:15px 0 15px 8px;vertical-align:top}
th{font-weight:550} th:first-child{padding-left:0;text-align:left}
thead th{font-weight:400;font-size:14px;color:var(--muted)}
td{font:16px/1.55 var(--mono);letter-spacing:-.03em}
td time{font-size:12px;white-space:nowrap}
summary{cursor:pointer;color:var(--text);font-weight:550}details p{margin:14px 0;max-width:74ch}
footer{margin:40px 0 55px;border-top:1px solid var(--line);padding-top:24px}footer p{max-width:76ch}nav{margin-top:20px}nav a{color:var(--teal)}
@media(max-width:695px){
header{padding-top:23px;font-size:14px}.home{font-size:15px;gap:8px}.home img{width:30px}
.kicker{margin:48px 0 9px;font-size:11px}
dl{grid-template-columns:1fr 1fr;margin-top:29px;padding:24px 0;gap:22px 10px}dt,.tabs button{font-size:14px}dd{font-size:36px;margin:3px 0}
small{font-size:12px}.tabs{gap:21px}output{font-size:12px;min-height:52px;padding-top:18px}
.timeline{margin:15px 0 36px}.explain,section>p,footer,details p{font-size:13px}
.graph{margin-left:42px}.axis{left:-42px;width:36px;font-size:10px}.tick{font-size:10px}table{font-size:14px}td{font-size:14px}td time,th small{white-space:normal;font-size:10px}thead th{font-size:12px}
th,td{padding:13px 0 13px 4px}th:first-child{width:30%}nav{gap:20px}
}
@media(max-width:365px){main{width:92%}header{gap:8px}.home{font-size:14px}.tabs{gap:16px}h1{font-size:34px}.tick{font-size:9px}}
`;
