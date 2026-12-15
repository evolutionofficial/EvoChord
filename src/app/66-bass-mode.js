/* ===== EvoChord: Bass mode (file 66) =====
   A switch in the Key panel (song screen) shows only the note a bass player plays for every chord:
   C/E -> E (the note after the slash), Am7 -> A (no slash: the root). Display only, like the transpose and the
   Nashville numbers: the saved chords do not change. Transpose still works (the bass note moves with the key), and with
   Nashville on the bass note is shown as its number. Remembered on this device ('evo.bass'). */

function bassOn(){try{return localStorage.getItem('evo.bass')==='1'}catch(e){return false}}

/* the bass note goes through the same chain as a chord (transpose, Nashville): a single note is a valid chord name */
chordName=(function(orig){return function(n){if(bassOn())n=EvoCore.chord.bassNote(String(n||''));return orig.call(this,n)}})(chordName);

(function(){const f=document.querySelector('#tpp .tpf');if(!f||$('#tpbass'))return;
  const row=E('div','tpf tpmodes'),nash=$('#tpn'),tb=$('#tpb');
  const b=E('button','tpbtn tpbass',L('Bass','Bass'));b.id='tpbass';b.type='button';
  const paint=()=>{const on=bassOn();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');
    b.setAttribute('aria-label',L('Bass mode','Mode bass'));b.title=on?L('Show full chords','Tampilkan chord lengkap'):L('Show only the bass note','Tampilkan nada bass saja');
    if(tb)tb.classList.toggle('bassmode',on)};
  b.onclick=()=>{try{localStorage.setItem('evo.bass',bassOn()?'0':'1')}catch(e){}paint();
    if(cur&&$('#play').classList.contains('on')){const ly=$('#lyr'),top=ly.scrollTop;render();ly.scrollTop=top}
    if(typeof tpBump==='function')tpBump()};
  paint();if(nash)row.append(nash);row.append(b);f.parentNode.insertBefore(row,f)})();
