/* ===== EvoChord: Home like EvoBeat (file 67) =====
   Home lists only songs that are "in EvoChord": songs that have chords, or that were made or imported here (s.ec = 1).
   The rest of the shared library (songs that only exist in EvoLyric) stays out of the way; "Import from EvoLyric" in the
   + menu brings them in. Every row shows whether the song is edited yet: it has chords (edited) or not (not edited).
   s.ec is a plain song field, so it syncs with the song (app_data). Nothing is deleted or hidden in EvoLyric itself. */

/* function declarations (not const): the library is drawn during start-up, before this file's own lines run */
function ecEdited(s){return !!(s&&s.chords&&s.chords.length)}
function ecShown(s){return !!(s&&(s.ec||ecEdited(s)))}
function ecMark(s){if(s)s.ec=1;return s}
function ecPool(){return songs.filter(ecShown)}
function addPool(){return aMode==='evo'?songs.filter(s=>!ecShown(s)):ecPool()}
function ecEmpty(){return L('No songs yet. Tap + and choose “Import from EvoLyric”, or add a new one.','Belum ada lagu. Tekan + lalu pilih “Import dari EvoLyric”, atau buat lagu baru.')}

/* the status mark on every Home row */
function ecBadge(s){const ok=ecEdited(s),b=E('span','ecb '+(ok?'on':'off'),ok?L('✓ Edited','✓ Sudah diedit'):L('Not edited','Belum diedit'));return b}

/* a category pool only holds songs that are in EvoChord (the queue drawer reads it too) */
function poolFor(id){const c=id&&cats.find(x=>x.id===id),base=ecPool();if(!c)return base;const S=new Set(c.ids);return base.filter(x=>S.has(x.id))}

/* Import from EvoLyric: pick songs that are not in EvoChord yet */
function ecImportOpen(){fabOpen(false);aMode='evo';aTo=null;aSel=new Set();$('#aT').textContent=L('Import from EvoLyric','Import dari EvoLyric');$('#aq').value='';addItems();aCount();$('#addbox').classList.add('on')}
function ecImportDo(){if(!aSel.size)return;let n=0;
  aSel.forEach(id=>{const s=songs.find(x=>x.id===id);if(s&&!ecShown(s)){s.ec=1;n++}});
  save();aSel=new Set();$('#addbox').classList.remove('on');refresh();
  saveBad?note(L('Could not save changes','Gagal menyimpan'),1):note(n+' '+(n===1?L('song imported','lagu diimpor'):L('songs imported','lagu diimpor')))}

(function(){const imp=$('#imp');if(!imp||$('#ipl'))return;
  const b=E('button','','');b.id='ipl';b.type='button';b.setAttribute('role','menuitem');
  b.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6.5h9M3.5 10h6M3.5 13.5h9"/><path d="M14 8v6M11.5 11.5 14 14l2.5-2.5"/></svg>';
  b.append(L('Import from EvoLyric','Import dari EvoLyric'));
  b.onclick=ecImportOpen;imp.parentNode.insertBefore(b,imp)})();
