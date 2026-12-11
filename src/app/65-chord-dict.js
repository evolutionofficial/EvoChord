/* ===== EvoChord: Chord dictionary (file 65) =====
   Home gear menu → Chord dictionary. Pick a root and a chord type, or type any chord (C#m7b5, Bb13, F7#9, G7alt, D/F# …).
   Shows the notes, the formula, the piano keys and guitar fingerings. Nothing is looked up from a table of shapes:
   the chord is worked out from its symbol, and the guitar shapes are searched on the fly (standard tuning), so unusual and
   altered chords work too. Display only: nothing is saved and no song is touched. */

const CD_TONE={'1':[0,1],'2':[2,2],'b3':[3,3],'3':[4,3],'4':[5,4],'b5':[6,5],'5':[7,5],'#5':[8,5],'6':[9,6],'bb7':[9,7],'b7':[10,7],'7':[11,7],
  'b9':[13,2],'9':[14,2],'#9':[15,3],'11':[17,4],'#11':[18,4],'b13':[20,6],'13':[21,6]}; /* name -> [semitones above the root, degree] */
const CD_LET=['C','D','E','F','G','A','B'],CD_NAT=[0,2,4,5,7,9,11];
const CD_STR=[40,45,50,55,59,64]; /* E2 A2 D3 G3 B3 E4 */
let cdRoot='C',cdQ='',cdTxt='C',cdInit=0;

function cdPc(n){const m=/^([A-G])([#b]*)$/.exec(n);if(!m)return -1;let p=CD_NAT[CD_LET.indexOf(m[1])];for(const c of m[2])p+=c==='#'?1:-1;return (p%12+12)%12}
function cdSpell(rootN,tone){const r=/^([A-G])/.exec(rootN)[1],ri=CD_LET.indexOf(r),d=CD_TONE[tone][1],li=(ri+d-1)%7,want=(cdPc(rootN)+CD_TONE[tone][0])%12;
  let acc=((want-CD_NAT[li])%12+12)%12;if(acc>6)acc-=12;return CD_LET[li]+(acc>0?'#'.repeat(acc):acc<0?'b'.repeat(-acc):'')}

/* symbol -> {root,bass,tones[],optional[],alt,name} or null */
function cdParse(txt){
  txt=String(txt||'').trim().replace(/\s+/g,'').replace(/♯/g,'#').replace(/♭/g,'b').replace(/[(),]/g,'');
  const m=/^([A-Ga-g])([#b]?)(.*?)(?:\/([A-Ga-g][#b]?))?$/.exec(txt);if(!m)return null;
  const root=m[1].toUpperCase()+m[2];let s=m[3],bass=m[4]?m[4][0].toUpperCase()+m[4].slice(1):'';
  if(bass&&cdPc(bass)<0)return null;
  let third='3',fifth='5',sev=null,maj7=false,minor=false,dim=false,alt=false,six=false;const add=new Set(),drop=new Set();let ext=0,sus=null;
  if(/alt/i.test(s)){alt=true;s=s.replace(/alt/i,'7')}
  let r;
  if(r=/^(m|min|-)(maj|Maj|M(?=\d)|Δ|△)/.exec(s)){minor=true;maj7=true;s=s.slice(r[0].length);if(!/^\d/.test(s))s='7'+s}
  else if(r=/^(maj|Δ|△|M(?=\d))/.exec(s)){maj7=true;s=s.slice(r[0].length);if(!/^\d/.test(s)&&!/^(sus|add|no|b|#)/.test(s)){/* "maj" alone = plain major */maj7=false}else if(!/^\d/.test(s)){s='7'+s}}
  else if(r=/^(dim|°|o(?=\d|$))/.exec(s)){dim=true;s=s.slice(r[0].length)}
  else if(r=/^(ø)/.exec(s)){minor=true;fifth='b5';s='7'+s.slice(1)}
  else if(r=/^(aug|\+)/.exec(s)){fifth='#5';s=s.slice(r[0].length)}
  else if(r=/^(min|m|-)/.exec(s)){minor=true;s=s.slice(r[0].length)}
  if(dim){third='b3';fifth='b5'} if(minor)third='b3';
  while(s){let t;
    if(t=/^sus([24])?/.exec(s)){sus=t[1]==='2'?'2':'4'}
    else if(t=/^add(b|#)?(\d+)/.exec(s)){const k=(t[1]||'')+({'2':'9','4':'11','6':'13'}[t[2]]||t[2]);if(!CD_TONE[k])return null;add.add(k)}
    else if(t=/^no(\d+)/.exec(s)){drop.add(t[1]==='3'?'3':t[1]==='5'?'5':t[1])}
    else if(t=/^6\/?9/.exec(s)){six=true;add.add('9')}
    else if(t=/^(b|#)(\d+)/.exec(s)){const k=t[1]+t[2];
      if(k==='b5')fifth='b5';else if(k==='#5')fifth='#5';else if(k==='b6')add.add('b13');
      else if(k==='b9'||k==='#9'||k==='#11'||k==='b13')add.add(k);else return null}
    else if(t=/^(13|11|9|7|6|5)/.exec(s)){const n=+t[1];
      if(n===5){ext=-5}else if(n===6)six=true;else if(n===7)sev=maj7?'7':(dim?'bb7':'b7');else{ext=n;sev=maj7?'7':(dim&&n!==0?'bb7':'b7')}}
    else return null;
    s=s.slice(t[0].length)}
  const tones=['1'];
  if(sus)tones.push(sus==='2'?'2':'4');else if(!drop.has('3'))tones.push(third);
  if(!drop.has('5'))tones.push(fifth);
  if(ext===-5&&!sus){const i=tones.indexOf(third);if(i>-1)tones.splice(i,1)} /* power chord: root and fifth only */
  if(six)tones.push('6');
  if(sev)tones.push(sev);
  const opt=new Set();
  if(ext>=9){if(!add.has('b9')&&!add.has('#9'))tones.push('9');if(ext>=11){if((ext===11||minor||sus)&&!add.has('#11'))tones.push('11');if(ext>=13&&!add.has('b13'))tones.push('13')}}
  add.forEach(a=>{if(!tones.includes(a))tones.push(a)});
  if(alt){['b9','#9','b13'].forEach(a=>{if(!tones.includes(a))tones.push(a)});if(!tones.includes('b5')&&!tones.includes('#5')&&fifth==='5'){const i=tones.indexOf('5');if(i>-1)tones.splice(i,1);tones.push('b5')}}
  /* guitar may leave these out: a plain fifth in a chord of four or more notes; lower extensions under a higher one */
  if(fifth==='5'&&tones.length>=4&&tones.includes('5'))opt.add('5');
  if(ext>=11&&tones.includes('9')&&!add.has('9'))opt.add('9');
  if(ext>=13&&tones.includes('11'))opt.add('11');
  if(ext===11&&!minor&&!sus&&tones.includes('3'))opt.add('3');
  tones.sort((a,b)=>CD_TONE[a][0]-CD_TONE[b][0]);
  return {root,bass:bass&&cdPc(bass)!==cdPc(root)?bass:'',tones,opt:[...opt],alt,sym:root+m[3]+(m[4]?'/'+bass:'')}}

/* ---- guitar: search every shape inside a 4-fret window, keep the playable ones ---- */
function cdShapes(ch){
  const rp=cdPc(ch.root),bp=ch.bass?cdPc(ch.bass):rp,pc={};ch.tones.forEach(t=>pc[(rp+CD_TONE[t][0])%12]=t);
  const all=new Set(Object.keys(pc).map(Number));if(ch.bass)all.add(bp);
  const need=new Set();ch.tones.forEach(t=>{if(!ch.opt.includes(t)&&!(ch.alt&&['b9','#9','b5','#5','b13'].includes(t)))need.add((rp+CD_TONE[t][0])%12)});need.add(bp);
  const altPcs=ch.alt?['b9','#9','b5','b13'].map(t=>(rp+CD_TONE[t][0])%12):[];
  const out=new Map();
  const run=(strict)=>{
    for(let lo=1;lo<=12;lo++){const opts=[-1,0];for(let f=lo;f<lo+4&&f<=15;f++)opts.push(f);
      const fr=[0,0,0,0,0,0];
      const rec=i=>{if(i===6)return test(fr.slice());
        for(const f of opts){fr[i]=f;
          if(f>=0&&!all.has((CD_STR[i]+f)%12))continue;
          rec(i+1)}};
      rec(0)}
    function test(fr){
      const idx=fr.map((f,i)=>f>=0?i:-1).filter(i=>i>=0);if(idx.length<(ch.tones.length<=2?3:4))return;
      for(let k=idx[0];k<=idx[idx.length-1];k++)if(fr[k]<0)return; /* no muted string between sounded ones */
      const pcs=idx.map(i=>(CD_STR[i]+fr[i])%12),have=new Set(pcs);
      for(const n of need)if(!have.has(n))return;
      if(strict&&pcs[0]!==bp)return;
      if(ch.alt&&altPcs.filter(p=>have.has(p)).length<2)return;
      const fretted=idx.filter(i=>fr[i]>0);if(!fretted.length)return;
      const mn=Math.min(...fretted.map(i=>fr[i])),mx=Math.max(...fretted.map(i=>fr[i]));if(mx-mn>3)return;
      const atMin=fretted.filter(i=>fr[i]===mn);let barre=null;
      if(atMin.length>=2&&mn>0){const a=atMin[0],b=atMin[atMin.length-1];let ok=true;for(let k=a;k<=b;k++)if(fr[k]<mn)ok=false;if(ok)barre={f:mn,a,b}}
      const fingers=fretted.length-(barre?atMin.length-1:0);if(fingers>4)return;
      const key=fr.join(',');if(out.has(key))return;
      const opens=idx.filter(i=>fr[i]===0).length;
      const sc=mn*.55+fingers*.9+(6-idx.length)*.8-opens*.5+(have.has((rp+7)%12)?-.3:0)+(barre?.6:0)+(pcs[0]!==bp?3:0);
      out.set(key,{fr,mn:mx<=4?0:mn,mx,barre,sc,root:rp})}};
  run(true);if(out.size<2)run(false);
  const all2=[...out.values()].sort((a,b)=>a.sc-b.sc),pick=[];
  for(const s of all2){if(pick.every(p=>Math.abs(p.mn-s.mn)>=2)){pick.push(s);if(pick.length===4)break}}
  for(const s of all2){if(pick.length>=3)break;if(!pick.includes(s))pick.push(s)}
  return pick}

/* ---- drawing ---- */
const CD_NS='http://www.w3.org/2000/svg';
function cdSvg(w,h,inner){const s=document.createElementNS(CD_NS,'svg');s.setAttribute('viewBox','0 0 '+w+' '+h);s.innerHTML=inner;return s}
function cdGuitarSvg(sh){
  const base=sh.mx<=4?1:sh.mn,X0=24,DX=15,Y0=26,DY=18,rows=5;let g='';
  for(let i=0;i<6;i++)g+='<line x1="'+(X0+i*DX)+'" y1="'+Y0+'" x2="'+(X0+i*DX)+'" y2="'+(Y0+rows*DY)+'" class="cdl"/>';
  for(let j=0;j<=rows;j++)g+='<line x1="'+X0+'" y1="'+(Y0+j*DY)+'" x2="'+(X0+5*DX)+'" y2="'+(Y0+j*DY)+'" class="'+(j===0&&base===1?'cdn':'cdl')+'"/>';
  if(base>1)g+='<text x="'+(X0-8)+'" y="'+(Y0+DY*.5+4)+'" class="cdt" text-anchor="end">'+base+'</text>';
  if(sh.barre){const b=sh.barre,y=Y0+(b.f-base+.5)*DY;g+='<rect x="'+(X0+b.a*DX-6)+'" y="'+(y-6)+'" width="'+((b.b-b.a)*DX+12)+'" height="12" rx="6" class="cdb"/>'}
  sh.fr.forEach((f,i)=>{const x=X0+i*DX;
    if(f<0)g+='<text x="'+x+'" y="'+(Y0-8)+'" class="cdt" text-anchor="middle">×</text>';
    else if(f===0)g+='<circle cx="'+x+'" cy="'+(Y0-10)+'" r="4" class="cdo"/>';
    else{const y=Y0+(f-base+.5)*DY,isR=(CD_STR[i]+f)%12===sh.root;g+='<circle cx="'+x+'" cy="'+y+'" r="6" class="'+(isR?'cdr':'cdd')+'"/>'}});
  return cdSvg(X0*2+5*DX,Y0+rows*DY+8,g)}
function cdPianoSvg(ch){
  const rp=cdPc(ch.root),x0=rp+12,notes=new Map();
  ch.tones.forEach(t=>notes.set(x0+CD_TONE[t][0],cdSpell(ch.root,t)));
  if(ch.bass){const bp=cdPc(ch.bass);let x=x0-((rp-bp+12)%12||12);notes.set(x,ch.bass)}
  const W=[0,2,4,5,7,9,11],isW=x=>W.includes(x%12);
  let lo=Math.min(...notes.keys()),hi=Math.max(...notes.keys());while(!isW(lo))lo--;while(!isW(hi))hi++;
  while(hi-lo<24)hi++;while(!isW(hi))hi++;
  const KW=22,KH=84;let wi=0,whites='',blacks='';const pos={};
  for(let x=lo;x<=hi;x++)if(isW(x)){pos[x]=wi*KW;wi++}
  for(let x=lo;x<=hi;x++){
    if(isW(x)){const on=notes.has(x),isR=ch.bass?false:x===x0;whites+='<rect x="'+pos[x]+'" y="1" width="'+KW+'" height="'+KH+'" class="cdw'+(on?(x===x0?' r':' on'):'')+'"/>';
      if(on)whites+='<text x="'+(pos[x]+KW/2)+'" y="'+(KH-8)+'" class="cdk" text-anchor="middle">'+notes.get(x)+'</text>'}
    else{const px=pos[x-1]+KW-7,on=notes.has(x);blacks+='<rect x="'+px+'" y="1" width="14" height="52" rx="2" class="cdbk'+(on?(x===x0?' r':' on'):'')+'"/>';
      if(on)blacks+='<text x="'+(px+7)+'" y="44" class="cdk b" text-anchor="middle">'+notes.get(x)+'</text>'}}
  return cdSvg(wi*KW+2,KH+3,whites+blacks)}

/* ---- the page ---- */
const CD_ROOTS=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
function cdGroups(){return[
 [L('Basic','Dasar'),[['',L('Major','Mayor')],['m','Minor'],['dim','Diminished'],['aug','Augmented'],['sus2','Sus2'],['sus4','Sus4'],['5',L('Power chord','Power chord')],['6','6'],['m6','m6'],['69','6/9'],['add9','add9'],['madd9','m(add9)']]],
 [L('Sevenths','Septim'),[['7',L('Dominant 7','Dominan 7')],['maj7','Major 7'],['m7','m7'],['m7b5',L('Half-diminished','Half-diminished')],['dim7','dim7'],['mMaj7','m(maj7)'],['7sus4','7sus4']]],
 [L('Extended','Perluasan'),[['9','9'],['maj9','maj9'],['m9','m9'],['11','11'],['m11','m11'],['13','13'],['maj13','maj13'],['m13','m13']]],
 [L('Altered','Altered'),[['7b5','7b5'],['7#5','7#5'],['7b9','7b9'],['7#9','7#9'],['7#11','7#11'],['7b13','7b13'],['7b9#9','7b9#9'],['9b5','9b5'],['9#5','9#5'],['13b9','13b9'],['7alt','7alt']]]]}
function cdOpen(){show('cdict');if(!cdInit){cdInit=1;cdBuild()}cdRender()}
function cdBuild(){const sec=$('#cdict');sec.innerHTML='';
  const hd=E('div','hd'),x=E('button','ic','‹');x.id='cdX';x.setAttribute('aria-label','Back');x.onclick=()=>show('list');
  const h=E('h1','','');h.style.fontSize='24px';h.id='cdH';hd.append(x,h);sec.append(hd);
  const b=E('div','sbody');b.id='cdbody';sec.append(b);
  /* the same chord keyboard as the editor (CH_ROWS, chCan): only what a chord name can contain, no QWERTY */
  const k=E('div','cdkb');k.id='cdkb';k.append(E('div','cdcur'));
  CH_ROWS.forEach(r=>{const d=E('div','kr');r.forEach(t=>{const x=E('button','',t);x.type='button';x.dataset.k=t;d.append(x)});k.append(d)});
  const d=E('div','kr');[['bs','⌫',''],['clr',L('Clear','Hapus'),'wide']].forEach(([a,t,c])=>{const x=E('button',c,t);x.type='button';x.dataset.a=a;x.setAttribute('aria-label',a==='bs'?'Backspace':t);d.append(x)});k.append(d);
  k.onclick=e=>{const x=e.target.closest('button');if(!x||x.disabled)return;
    if(x.dataset.k)cdType(chAdd(cdTxt,x.dataset.k));else if(x.dataset.a==='bs')cdType(cdTxt.replace(CD_TOK,''));else if(x.dataset.a==='clr')cdType('')};
  sec.append(k);
  let pend=false; /* a real keyboard (PC) is held to the same keys: 1 then 1 or 3 makes 11 or 13 */
  addEventListener('keydown',e=>{if(!sec.classList.contains('on')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Backspace'){e.preventDefault();pend=false;cdType(cdTxt.replace(CD_TOK,''));return}
    let t=e.key;if(t.length!==1)return;
    if(t==='1'){e.preventDefault();pend=true;return}
    if(pend&&(t==='1'||t==='3')){t='1'+t}else if(t==='b'&&/[A-G]$/.test(cdTxt)){}else if(/^[a-g]$/i.test(t))t=t.toUpperCase();else if(t==='M')t='maj7';
    pend=false;if(!['#','b','m','7','/','2','4','5','6','9','11','13','maj7'].includes(t)&&!/^[A-G]$/.test(t))return;
    e.preventDefault();if(chCan(cdTxt,t))cdType(chAdd(cdTxt,t))})}
const CD_TOK=/(maj7|sus|dim|aug|add|alt|11|13|[A-G]|[#b]|m|\/|\d)$/;
function cdType(t){cdTxt=t;const p=cdParse(t);if(p)cdRoot=/^[A-G][#b]?/.exec(p.root)[0];cdRender()}
function cdSet(txt,fromChip){cdTxt=txt;const p=cdParse(txt);if(p){const m=/^[A-G][#b]?/.exec(p.root);cdRoot=m[0]}cdRender(fromChip)}
function cdRender(keepField){
  $('#cdH').textContent=L('Chord dictionary','Kamus chord');
  const b=$('#cdbody');const st=b.scrollTop;b.textContent='';
  const inp=E('div','cdin'+(cdTxt?'':' ph'),cdTxt||L('Tap the keys to write a chord','Ketuk tombol untuk menulis chord'));inp.id='cdq';inp.setAttribute('role','status');
  b.append(inp);
  const rr=E('div','cdroots');CD_ROOTS.forEach(r=>{const c=E('button','cdchip'+(cdPc(r)===cdPc(cdRoot)?' on':''),r);c.type='button';c.onclick=()=>{const p=cdParse(cdTxt);const suf=p?p.sym.slice(p.root.length):'';cdSet(r+suf,1)};rr.append(c)});b.append(rr);
  const res=E('div','cdres');res.id='cdres';b.append(res);
  cdGroups().forEach(([t,items])=>{b.append(E('div','cdgh',t));const row=E('div','cdq');
    items.forEach(([suf,lab])=>{const c=E('button','cdchip q',cdRoot+suf);c.type='button';c.title=lab;c.onclick=()=>cdSet(cdRoot+suf,1);row.append(c)});b.append(row)});
  cdDraw();b.scrollTop=st}
function cdDraw(bad){const box=$('#cdres');if(!box)return;box.textContent='';
  const kb=$('#cdkb');if(kb){kb.querySelector('.cdcur').textContent=cdTxt||'–';kb.querySelectorAll('[data-k]').forEach(x=>{x.disabled=!chCan(cdTxt,x.dataset.k)})}
  const ch=cdParse(cdTxt);
  if(!cdTxt){box.append(E('p','cdmsg',L('Pick a note and a type below, or use the keys.','Pilih nada dan jenis chord, atau pakai tombol di bawah.')));return}
  if(!ch||bad){box.append(E('p','cdmsg',L('Not a chord I know yet. Try a root and a type, like Am7, Fmaj9 or E7#9.','Belum dikenali. Coba akar dan jenis chord, seperti Am7, Fmaj9 atau E7#9.')));return}
  const head=E('div','cdhead'),nm=E('h2','',ch.sym);head.append(nm);box.append(head);
  const notes=ch.tones.map(t=>cdSpell(ch.root,t));
  const f=E('div','cdf');f.append(E('b','',L('Notes','Not')+': '),notes.join('  '));if(ch.bass)f.append('  /'+ch.bass);box.append(f);
  const fm=E('div','cdf');fm.append(E('b','',L('Formula','Rumus')+': '),ch.tones.join(' '));box.append(fm);
  if(ch.alt)box.append(E('p','cdnote',L('Altered dominant: the root, 3 and b7, plus two or more of b9, #9, b5, b13. Any of those colours works; the shapes below pick some of them.','Dominan altered: root, 3, dan b7, ditambah dua atau lebih dari b9, #9, b5, b13. Salah satunya sudah cukup; bentuk di bawah memilih sebagian.')));
  else if(ch.opt.length)box.append(E('p','cdnote',L('On guitar the '+ch.opt.map(t=>cdSpell(ch.root,t)).join(', ')+' can be left out.','Di gitar, nada '+ch.opt.map(t=>cdSpell(ch.root,t)).join(', ')+' boleh dilewatkan.')));
  box.append(E('div','cdgh',L('Piano','Piano')));const pw=E('div','cdpiano');pw.append(cdPianoSvg(ch));box.append(pw);
  box.append(E('div','cdgh',L('Guitar','Gitar')));
  let sh=[];try{sh=cdShapes(ch)}catch(e){}
  if(!sh.length)box.append(E('p','cdnote',L('No easy shape found for this chord. The piano keys above show every note.','Tidak ditemukan bentuk yang mudah untuk chord ini. Tuts piano di atas menunjukkan semua notnya.')));
  else{const row=E('div','cdgt');sh.forEach(s=>{const c=E('div','cdshape');c.append(cdGuitarSvg(s));const lab=E('div','cdsl',s.fr.map(v=>v<0?'x':v).join(' '));c.append(lab);row.append(c)});box.append(row);
    box.append(E('p','cdnote',L('Strings low to high (E A D G B E). x = do not play, ring = open string, orange dot = the root.','Senar dari rendah ke tinggi (E A D G B E). x = jangan dimainkan, lingkaran = senar kosong, titik oranye = root.')))}}
