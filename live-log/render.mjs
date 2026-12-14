import { Marked } from 'marked';
import { escape, paper } from '../writing/paper.mjs';
import { cityOf } from './store.mjs';
const fallbackZone = 'Asia/Kolkata'; // entries written before places were recorded
// Links may only point to http(s), mailto, the site or the page: a javascript: link must never render.
export const SAFE_HREF = /^(https?:|mailto:|\/|#)/i;
export const markdown = new Marked({ breaks: true, renderer: { html: ({ text }) => escape(text), link({ href, tokens }) { const text = this.parser.parseInline(tokens); return SAFE_HREF.test(href) ? `<a href="${escape(href)}">${text}</a>` : text; } } });
const zoneOf = timeZone => { try { new Intl.DateTimeFormat('en-GB', { timeZone }); return timeZone; } catch { return fallbackZone; } };
const day = (iso, timeZone = fallbackZone) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: zoneOf(timeZone) });
const time = (iso, timeZone = fallbackZone) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: zoneOf(timeZone) });
const offset = (iso, timeZone = fallbackZone) => new Intl.DateTimeFormat('en-GB', { timeZone: zoneOf(timeZone), timeZoneName: 'shortOffset' }).formatToParts(new Date(iso)).find(part => part.type === 'timeZoneName')?.value ?? '';
const placeOf = entry => entry.place ?? (entry.timeZone && zoneOf(entry.timeZone) === entry.timeZone ? cityOf(entry.timeZone) : 'India');
// Shown after the text when an entry changed well after it was written.
const editedNote = entry => (entry.editedTimeZone || entry.editedPlace) && new Date(entry.updatedAt) - new Date(entry.createdAt) > 10 * 60 * 1000
  ? { time: time(entry.updatedAt, entry.editedTimeZone ?? entry.timeZone ?? undefined), place: entry.editedPlace ?? placeOf(entry) } : null;
const css = `.entry .text img{max-width:100%;height:auto;display:block}.intro{color:#8a8175;font-size:15px;font-style:italic;margin-bottom:var(--rule)}.day{margin:0}.day h2{font-size:15px;font-style:italic;color:#9a5a3c;margin:var(--rule) 0 0}.entry{position:relative}.entry time{position:absolute;left:calc(-1 * var(--margin));width:calc(var(--margin) - 26px);text-align:right;font-size:13px;color:#a69c8e;font-variant-numeric:tabular-nums}.entry time a{text-decoration:none}.entry .text>p.where{margin-top:calc(-1 * var(--rule));font-size:13px;font-style:italic;color:#a69c8e}.entry .text>*{margin-bottom:var(--rule)}.empty{color:#a69c8e;font-style:italic}#composer{display:none;margin-bottom:var(--rule)}.owner #composer{display:block}textarea{display:block;width:100%;min-height:calc(var(--rule)*4);border:0;padding:0;margin:0;font:inherit;line-height:var(--rule);color:inherit;resize:vertical;outline:none;background:transparent;caret-color:#9a5a3c}textarea::placeholder{color:#b8ae9f;font-style:italic}.entry textarea{margin-bottom:var(--rule)}.owner .entry .text{cursor:text}
.log-title{display:flex;align-items:center;justify-content:space-between;gap:8px}
.log-title button,.edit,.hint button,dialog button{cursor:pointer;background:none;border:0;padding:0;font:inherit;font-size:15px;color:var(--soft);text-decoration:underline;text-underline-offset:4px}
.log-title button,.edit,.entry .hint button{min-height:40px}.edit{display:none;position:absolute;right:0;top:-6px;font-size:13px}.owner .edit:not([hidden]){display:block}.owner .entry{padding-right:42px}
.hint{font-size:13px;color:var(--soft);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0 14px;line-height:var(--rule)}.hint button{font-weight:bold}.hint>span:last-child{white-space:nowrap;margin-left:auto}
.entry .hint{margin-bottom:var(--rule)}.entry .hint:has(+.status:not(:empty)){margin-bottom:0}
.status{margin:0 0 var(--rule);font-size:13px;line-height:var(--rule);color:var(--soft)}.status:empty{display:none}.error{color:var(--ink);font-style:italic}
dialog{width:min(360px,92vw);padding:24px;border:1px solid var(--line);border-radius:8px;background:var(--paper);color:var(--ink);box-shadow:0 12px 45px var(--shadow)}
dialog::backdrop{background:rgba(20,16,12,.5)}dialog h2{margin:0 0 14px}dialog label{display:block;font-size:15px;color:var(--soft)}dialog input{display:block;width:100%;font:16px system-ui;padding:10px;margin-bottom:14px;border-radius:4px;border:1px solid var(--muted);background:var(--paper);color:var(--ink)}
dialog .actions{display:flex;justify-content:space-between;align-items:center;margin-top:14px}
dialog button[type=submit]{background:var(--ink);color:var(--paper);padding:6px 18px;text-decoration:none;border-radius:4px}dialog button[type=submit]:disabled{opacity:.5;cursor:default}
#notice{color:var(--soft);font-size:15px;line-height:1.4;margin:0}#notice:empty{display:none}
@media(max-width:640px){header{flex-direction:column;align-items:flex-start}header nav{display:flex;width:100%;flex-wrap:wrap;justify-content:space-between}header nav a,header nav button.theme{margin-left:0;white-space:nowrap}.entry time{position:static;display:block;width:auto;text-align:left;font-size:12px}}`;
// Page text for each log; both use the same owner session.
export const PAGES = {
  live: { title: 'Live log', path: '/live-log', description: 'A living journal of thoughts as they happen.', intro: 'Thoughts as they happen, unedited. Each one carries the local time and place it was written.', placeholder: "What's on your mind?", about: 'Thoughts by Rohan Balkondekar as they happen, unedited.' },
  night: { title: 'Night log', path: '/night-log', description: 'Notes written before sleep.', intro: 'Written at night while winding down: how the day went and what comes next.', placeholder: 'Before you sleep…', about: 'Notes Rohan Balkondekar writes at night while winding down.', noindex: true },
};
const script = (api, owner) => `(()=>{
const d=document,api='${api}',get=id=>d.getElementById(id),hint=get('hint'),box=get('thought'),write=get('write');
const dialog=get('login'),form=get('credentials'),notice=get('notice'),submit=get('submit'),session='/live-log/session',headers={'content-type':'application/json'};
const defaultHint=hint.textContent,draftKey='log-draft:'+api,norm=s=>s.replace(/\\r\\n?/g,'\\n').trim();
let signedIn=${Boolean(owner)},editing=null,editingOriginal='',expiredTarget=null,authCtrl=null,busy=false;
const dirtyEdit=()=>Boolean(editing&&norm(editing.value)!==norm(editingOriginal));
function setStatus(message,target=hint,error=false){
  const el=target||hint;
  el.textContent=el===hint&&!message?defaultHint:message;
  el.classList.toggle('error',Boolean(error&&message));
  if(error&&message)el.scrollIntoView?.({block:'nearest'});
}
function showOwner(value){
  signedIn=value;
  d.body.classList.toggle('owner',value);
  write.textContent=value?'Sign out':'Sign in';
  if(value&&!editing&&!location.hash)box.focus();
}
function abortAuth(){if(authCtrl){authCtrl.abort();authCtrl=null;submit.disabled=false}}
function login(message=''){abortAuth();notice.textContent=message;if(!dialog.open)dialog.showModal();get('email').focus()}
function expired(target=hint){
  signedIn=false;write.textContent='Sign in';expiredTarget=target;
  setStatus('Sign in again to save your draft.',target,true);
  login('Your session expired. Sign in and save again.');
}
function clearStashedDraft(){try{sessionStorage.removeItem(draftKey)}catch{}}
function stashDraft(){if(!box.value.trim())return true;try{sessionStorage.setItem(draftKey,box.value);return true}catch{return false}}
write.onclick=async()=>{
  if(!signedIn)return login();
  if((box.value.trim()||dirtyEdit())&&!confirm('Discard your draft and sign out?'))return;
  clearStashedDraft();
  try{const r=await fetch(session,{method:'DELETE'});if(r.ok){location.reload();return}}catch{}
  setStatus('Could not sign out. Try again.',hint,true);
};
get('cancel').onclick=()=>{abortAuth();dialog.close()};
dialog.onclose=()=>{if(!dialog.open){abortAuth();notice.textContent='';form.reset()}};
async function authenticate(key){
  abortAuth();
  const ctrl=new AbortController();
  authCtrl=ctrl;submit.disabled=true;if(!key)notice.textContent='Signing in…';
  try{
    const r=await fetch(session,{method:'POST',signal:ctrl.signal,headers:key?{authorization:'Bearer '+key}:headers,
      body:key?undefined:JSON.stringify({email:get('email').value,password:get('password').value})});
    if(ctrl.signal.aborted||authCtrl!==ctrl)return;
    if(key&&(r.ok||r.status===401))try{localStorage.removeItem('live-log-token')}catch{}
    if(!r.ok){
      authCtrl=null;submit.disabled=false;
      if(key)return login('Sign in with your email and password.');
      notice.textContent=r.status===429?'Too many attempts. Try again in 15 minutes.':r.status===401?'Email or password is incorrect.':'Could not sign in. Try again.';
      get('password').select();return;
    }
    authCtrl=null;submit.disabled=false;
    if(dialog.open)dialog.close();
    form.reset();showOwner(true);
    const target=expiredTarget&&expiredTarget.isConnected?expiredTarget:null;
    expiredTarget=null;
    if(target===hint&&box.value.trim())setStatus('Signed in. Post again to save your draft.',hint);
    else if(target&&target!==hint)setStatus('Signed in. Save again.',target);
    else setStatus('',hint);
    if(editing)editing.focus();else if(!key||!location.hash)box.focus();
  }catch{
    if(ctrl.signal.aborted||authCtrl!==ctrl)return;
    authCtrl=null;submit.disabled=false;
    if(!key)notice.textContent='Could not connect. Try again.';
  }
}
form.onsubmit=e=>{e.preventDefault();if(!submit.disabled)authenticate()};
try{const saved=sessionStorage.getItem(draftKey);if(saved!=null){sessionStorage.removeItem(draftKey);if(signedIn&&!box.value)box.value=saved}}catch{}
showOwner(signedIn);
let key;
try{
  if(location.hash.startsWith('#key=')){key=decodeURIComponent(location.hash.slice(5));history.replaceState(null,'',location.pathname+location.search)}
  else if(!signedIn)key=localStorage.getItem('live-log-token');
}catch{}
if(key)authenticate(key);
async function send(method,payload,target=hint){
  if(busy)return;
  let ok=false;busy=true;setStatus('Saving…',target);
  try{
    const r=await fetch(api,{method,headers,body:JSON.stringify({...payload,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone})});
    if(r.status===401){clearStashedDraft();return expired(target)}
    const j=await r.json().catch(()=>({}));
    if(!r.ok){clearStashedDraft();setStatus(j.error||'Not saved: server error '+r.status,target,true);return}
    ok=true;location.reload();
  }catch{clearStashedDraft();setStatus('Not saved: network error. Try again.',target,true)}finally{if(!ok)busy=false}
}
async function upload(file,into){
  if(!file||!file.type.startsWith('image/')||busy)return;
  busy=true;setStatus('Uploading image…',hint);
  try{
    const data=await new Promise((ok,fail)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>fail(r.error);r.readAsDataURL(file)});
    const r=await fetch(api,{method:'PUT',headers,body:JSON.stringify({type:file.type,image:data})});
    if(r.status===401)return expired(hint);
    const j=await r.json().catch(()=>({}));
    if(!r.ok){setStatus(j.error||'Image not saved: '+r.status,hint,true);return}
    const md='![]('+j.saved.url+')';
    into.setRangeText((into.selectionStart?'\\n':'')+md+'\\n',into.selectionStart,into.selectionEnd,'end');
    into.focus();setStatus('Image added. Post to save the entry.',hint);
  }catch{setStatus('Image not saved: network error.',hint,true)}finally{busy=false}
}
function post(){
  if(busy||!box.value.trim())return;
  if(dirtyEdit()&&!confirm('Discard your unsaved entry edit and post?'))return;
  send('POST',{body:box.value},hint);
}
box.addEventListener('paste',e=>{const f=[...(e.clipboardData?.files||[])].find(f=>f.type.startsWith('image/'));if(f){e.preventDefault();upload(f,box)}});
const pick=get('pick');get('image').onclick=()=>pick.click();pick.onchange=()=>{upload(pick.files[0],box);pick.value=''};
box.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))post()});
get('post').onclick=post;
d.querySelectorAll('.entry').forEach(el=>{
  const text=el.querySelector('.text'),edit=el.querySelector('.edit');
  function start(){
    if(!d.body.classList.contains('owner'))return;
    if(editing)return editing.focus();
    if(!signedIn)return login('Your session expired. Sign in to edit.');
    const t=d.createElement('textarea'),actions=d.createElement('div'),status=d.createElement('p');
    editing=t;editingOriginal=el.dataset.body;t.value=editingOriginal;t.setAttribute('aria-label','Edit entry');
    actions.className='hint';actions.innerHTML='<button type="button">Cancel</button><button type="button">Save</button>';
    status.className='status';status.setAttribute('role','status');
    text.replaceWith(t,actions,status);edit.hidden=true;t.style.height=t.scrollHeight+'px';t.focus();
    const close=()=>{actions.remove();status.remove();t.replaceWith(text);edit.hidden=false;editing=null;editingOriginal='';if(expiredTarget===status)expiredTarget=null;edit.focus()};
    const cancel=()=>{if(busy)return;if(dirtyEdit()&&!confirm('Discard your changes to this entry?'))return;close()};
    const save=()=>{
      if(busy)return;
      const deleting=!t.value.trim();
      if(deleting){if(!confirm('Delete this entry?'))return}
      else if(!dirtyEdit())return close();
      if(!stashDraft()&&!confirm('Discard your unsaved thought and '+(deleting?'delete this entry?':'save this edit?')))return;
      send('PATCH',{id:el.dataset.id,body:t.value},status);
    };
    actions.firstChild.onclick=cancel;actions.lastChild.onclick=save;
    t.onkeydown=e=>{if(e.key==='Escape')cancel();if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))save()};
  }
  edit.onclick=start;text.ondblclick=start;
});
})()`;
export function renderPage(entries, { stale = false, log = 'live', owner = false } = {}) {
  const page = PAGES[log];
  const days = [];
  for (const entry of entries) {
    const label = day(entry.createdAt, entry.timeZone ?? undefined);
    if (days.at(-1)?.label !== label) days.push({ label, entries: [] });
    days.at(-1).entries.push(entry);
  }
  const html = days.map(group => `<section class="day"><h2>${group.label}</h2>\n${group.entries.map(entry => `<div class="entry" id="t${entry.id}" data-id="${entry.id}" data-body="${escape(entry.body)}"><time datetime="${entry.createdAt}" title="${escape(`${placeOf(entry)}, ${offset(entry.createdAt, entry.timeZone ?? undefined)}`)}"><a href="#t${entry.id}">${time(entry.createdAt, entry.timeZone ?? undefined)}</a></time><button class="edit" type="button">Edit</button><div class="text">${markdown.parse(entry.body)}<p class="where">${escape(placeOf(entry))}${(note => note ? ` · edited ${note.time}${note.place === placeOf(entry) ? '' : `, ${escape(note.place)}`}` : '')(editedNote(entry))}</p></div></div>`).join('\n')}</section>`).join('\n');
  return paper({ title: `${page.title} | Rohan Balkondekar`, description: page.description, path: page.path, markdown: `${page.path}.md`, noindex: page.noindex, extraCss: css, script: script(`${page.path}/api`, owner),
    body: `<main><div class="log-title"><h1>${page.title}</h1><button id="write" type="button">${owner ? 'Sign out' : 'Sign in'}</button></div><p class="intro">${page.intro}${stale ? ' Live data is unavailable right now.' : ''}</p>
<div id="composer"><textarea id="thought" placeholder="${escape(page.placeholder)}" aria-label="New thought"></textarea><div class="hint"><span id="hint" role="status">Posts within an hour join the last entry.</span><span><button id="image" type="button">Image</button> · <button id="post" type="button">Post ⌘↵</button></span></div><input id="pick" type="file" accept="image/*" hidden></div>
${html || '<p class="empty">Nothing yet.</p>'}</main>
<dialog id="login" aria-labelledby="login-title"><form method="post" action="/live-log/session" id="credentials">
<h2 id="login-title">Sign in to write</h2>
<label>Email<input type="email" id="email" name="email" autocomplete="username" autocapitalize="none" required></label>
<label>Password<input type="password" id="password" name="password" autocomplete="current-password" required></label>
<p id="notice" role="alert"></p>
<div class="actions"><button type="button" id="cancel">Cancel</button><button id="submit" type="submit">Sign in</button></div>
</form></dialog>` });
}
export const logMarkdown = (entries, log = 'live') => `# ${PAGES[log].title}\n\n> Site index: https://rohanbalkondekar.com/llms.txt\n\n${PAGES[log].about} Each entry shows the local time and place it was written. Newest first.\n\n${entries.map(entry => {
  const zone = entry.timeZone ?? undefined, note = editedNote(entry);
  return `## ${day(entry.createdAt, zone)}, ${time(entry.createdAt, zone)} (${placeOf(entry)}, ${offset(entry.createdAt, zone)})\n\n${entry.body.trim()}${note ? `\n\n*Edited ${note.time}, ${note.place}*` : ''}`;
}).join('\n\n') || 'Nothing yet.'}\n`;
