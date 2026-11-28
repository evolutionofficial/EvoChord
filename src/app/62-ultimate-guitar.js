/* ===== EvoChord: Ultimate Guitar next to Chordtela (file 62) =====
   A copied/pasted/shared link of either site is fetched by the EvoChord server (/api/chordtela or /api/ug) and opens
   the same way (temporary song, or "Get chords" into the song in the editor). Pasted UG text with [ch]…[/ch] tags is
   read too. The search card gets a second button that searches Ultimate Guitar on Google.
   Replaces chordUrlIn / chordIn (53) and chordFetch (58). */

function chordSite(text){text=String(text||'');
  const ug=EvoCore.ug.findUgUrl(text);if(ug)return{url:ug,api:'/api/ug',name:'Ultimate Guitar',src:'ug'};
  const m=CHORD_URL_RE.exec(text);if(!m)return null;let u=m[0];if(!/^https?:\/\//i.test(u))u='https://'+u;
  const c=EvoCore.sheet.normalizeChordtelaUrl(u);return c?{url:c,api:'/api/chordtela',name:'Chordtela',src:'chordtela'}:null}

function chordUrlIn(text){const s=chordSite(text);return s?s.url:null}

/* Fetch the page of a copied link. Resolves the server's answer, or null after showing what went wrong. */
async function chordGet(site){
  note(L('Getting chords…','Mengambil chord…'));
  let res;
  try{res=await fetch(site.api+'?url='+encodeURIComponent(site.url),{cache:'no-cache'})} /* the server keeps its own copy */
  catch(e){note(L('You are offline. Chords need an internet connection.','Kamu sedang offline. Ambil chord butuh internet.'),true);return null}
  const r=await res.json().catch(()=>({error:'upstream'}));
  const why=r.error||(!res.ok||!r.lyrics?'upstream':'');
  if(!why)return r;
  const n=site.name;
  note(why==='bad_url'||why==='not_found'?L(`That page was not found on ${n}.`,`Halaman itu tidak ditemukan di ${n}.`)
    :why==='no_chords'?L('No chords could be read on that page. Copy the chords as text instead.','Chord di halaman itu belum bisa dibaca. Salin teks chord-nya saja.')
    :why==='blocked'?L(`${n} refused the request. Copy the chords as text and paste them instead.`,`${n} menolak permintaan. Salin teks chord-nya, lalu tempel di sini.`)
    :L(`${n} cannot be reached right now.`,`${n} sedang tidak bisa dibuka.`),true);
  return null}

/* Pasted text: UG markup becomes a plain chord sheet first. */
function chordSheetOf(text){text=String(text||'');if(/\[ch\]/i.test(text))text=EvoCore.ug.ugMarkupToText(text);return EvoCore.sheet.parseChordSheet(text)}

/* what was copied or pasted: a Chordtela / Ultimate Guitar link (fetched), a chord sheet (opened as is), or plain lyrics. Resolves true when a song opened. */
async function chordIn(text,fallbackTitle){
  text=String(text||'');
  if(chordInto&&$('#edit').classList.contains('on')&&chs)return chordImport(text); /* 58: the chords go onto the song in the editor */
  const site=chordSite(text);
  if(site){
    const r=await chordGet(site);if(!r)return false;
    ctxClose();clearTimeout(noteT);$('#note').classList.remove('on');
    openTemp({title:r.title||fallbackTitle,artist:r.artist,lyrics:r.lyrics,chords:r.chords,key:r.key,capo:r.capo,src:site.src,srcId:r.main|0,
      vers:(r.versions||[]).map((v,i)=>({...v,id:i,title:r.title,artist:r.artist})),srcUrl:(r.source&&r.source.url)||site.url});
    return true}
  const s=chordSheetOf(text);
  if(s.chords.length>=2){ctxClose();openTemp({title:s.title||fallbackTitle,artist:s.artist,lyrics:s.lyrics,chords:s.chords,key:s.key,capo:s.capo,src:'paste'});return true}
  const l=wlLyr(text);
  if(!l){note(L('No lyrics copied yet. Copy the lyrics first, then try again.','Belum ada lirik yang disalin. Salin liriknya dulu, lalu coba lagi.'),true);return false}
  ctxClose();openTemp({title:fallbackTitle,lyrics:l,src:'google'});return true}

/* 58: "Get chords" into the song in the editor – the chords of the page (its original version) or of the pasted sheet. */
async function chordFetch(text){
  text=String(text||'');
  const site=chordSite(text);
  if(site){const r=await chordGet(site);if(!r)return null;const v=(r.versions&&r.versions[r.main|0])||r;return{lyrics:v.lyrics,chords:v.chords||[]}}
  const s=chordSheetOf(text);
  if(s.chords.length>=2)return{lyrics:s.lyrics,chords:s.chords};
  note(L('No chords found in that text. Copy the chords first, then try again.','Tidak ada chord di teks itu. Salin chord-nya dulu, lalu coba lagi.'),true);
  return null}

/* Search: Chordtela by default; the second button of the search card searches Ultimate Guitar. */
let wlSite='chordtela';
function webSearch(q){const site=wlSite==='ug'?' chords site:tabs.ultimate-guitar.com':' chord site:chordtela.com';
  const a=document.createElement('a');a.href='https://www.google.com/search?q='+encodeURIComponent(q+site);a.target='_blank';a.rel='noopener noreferrer';a.style.display='none';document.body.append(a);a.click();setTimeout(()=>a.remove(),0)}
webCard=(function(orig){return function(box,q,go){const b=orig.apply(this,arguments);b.onclick=()=>{wlSite='chordtela';go(b)};
  const u=E('button','ewb ewug');u.type='button';u.innerHTML='<b>Ultimate Guitar</b>';u.setAttribute('aria-label',L('Search Ultimate Guitar','Cari di Ultimate Guitar'));
  u.onclick=()=>{wlSite='ug';go(u)};b.after(u);return b}})(webCard);
