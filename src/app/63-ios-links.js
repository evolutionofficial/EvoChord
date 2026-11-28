/* ===== EvoChord: links from iPhone (Safari) and any copied form (file 63) =====
   On iPhone the app opens Google in Safari's window inside the app; coming back is not always reported, and reading
   the clipboard needs an extra "Paste" tap people miss. So:
   - the "Copied the link?" sheet opens right away on iPhone (it is there when Safari's window is closed) and always has a
     box to paste into (long press → Paste), with the clipboard button as a shortcut where it works;
   - a link is found in any copied form: with a title, Google redirect/AMP links, encoded links (EvoCore.links), and
     short links (share.google, bit.ly …) are followed by the server (/api/resolve);
   - a link pasted into the search box opens it instead of searching for it.
   Replaces chordSite (62), wlBack / wlPaste (53); wraps chordGet (62). */

function isIOS(){return /iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}

function chordSite(text){const f=EvoCore.links.findChordLink(String(text||''));if(!f)return null;if(f.short)return{short:f.short,name:L('the link','link itu')};
  return f.site==='ug'?{url:f.url,api:'/api/ug',name:'Ultimate Guitar',src:'ug'}:{url:f.url,api:'/api/chordtela',name:'Chordtela',src:'chordtela'}}

/* short links first (the server follows them), then the page fetch of 62 */
chordGet=(function(orig){return async function(site){
  if(site.short){
    note(L('Opening the link…','Membuka link…'));let r=null;
    try{r=await fetch('/api/resolve?url='+encodeURIComponent(site.short)).then(x=>x.json())}catch(e){note(L('You are offline. Chords need an internet connection.','Kamu sedang offline. Ambil chord butuh internet.'),true);return null}
    const s=r&&r.url&&chordSite(r.url);
    if(!s||s.short){note(L('That short link does not lead to a Chordtela or Ultimate Guitar page. Open the page, then copy its link.','Link pendek itu tidak menuju halaman Chordtela atau Ultimate Guitar. Buka halamannya, lalu salin link-nya.'),true);return null}
    delete site.short;Object.assign(site,s)}
  return orig(site)}})(chordGet);

/* The sheet after the search: a paste box (works everywhere) + the clipboard shortcut (where the browser allows it). */
function wlBack(q){wlRet=null;const c=csh();c.classList.add('wl');
  c.append(E('h3','',L('Copied the link?','Sudah salin link-nya?')));
  c.append(E('p','mut wlp',isIOS()
    ?L('In Safari tap Share → Copy (or press and hold the address → Copy), come back, then press and hold the box below → Paste.','Di Safari ketuk Bagikan → Salin (atau tekan lama alamatnya → Salin), kembali ke sini, lalu tekan lama kotak di bawah → Tempel.')
    :L('Copy the Chordtela or Ultimate Guitar page link (or the chords), then tap Get chords.','Salin link halaman Chordtela atau Ultimate Guitar (atau teks chord-nya), lalu tekan Ambil chord.')));
  const t=document.createElement('textarea');t.className='wlta';t.rows=3;t.placeholder=L('Paste the link or the chords here','Tempel link atau chord di sini');c.append(t);
  const ok=E('button','wlok',L('Get chords','Ambil chord'));ok.type='button';
  ok.onclick=()=>{const v=t.value.trim();if(v)return chordIn(v,q);
    if(!isIOS()&&navigator.clipboard&&navigator.clipboard.readText)return navigator.clipboard.readText().then(x=>chordIn(x,q)).catch(()=>{t.focus();note(L('Paste the link into the box first.','Tempel link-nya di kotak dulu.'),true)});
    t.focus();note(L('Paste the link into the box first.','Tempel link-nya di kotak dulu.'),true)};
  const x=E('button','',L('Back','Kembali'));x.type='button';x.onclick=()=>{chordInto=false;ctxClose()};
  c.append(ok,x);$('#ctx').classList.add('on')}
function wlPaste(q){wlBack(q);setTimeout(()=>{const t=document.querySelector('#csheet .wlta');t&&t.focus()},60)}

/* iPhone: open the sheet now – it waits under Safari's window. */
wlGoogle=(function(orig){return function(q,inTap){orig.apply(this,arguments);if(isIOS())setTimeout(()=>wlBack(q),500)}})(wlGoogle);

/* A link pasted or typed into the search box opens it. */
(function(){const q=$('#q');if(!q)return;let busy=false;
  const go=()=>{const v=q.value||'';if(busy||!/(https?:|chordtela|ultimate-guitar|share\.google|%2F)/i.test(v))return;
    if(!EvoCore.links.findChordLink(v))return;busy=true;q.value='';q.dispatchEvent(new Event('input'));q.blur();
    Promise.resolve(chordIn(v,'')).finally(()=>{busy=false})};
  q.addEventListener('paste',()=>setTimeout(go,0));q.addEventListener('input',go)})();
