/* Chord dictionary: gear menu → page; any chord can be typed; notes, piano and guitar shapes; altered chords work. */
module.exports=({test,assert,eq,open})=>{
test('Chord dictionary: in the gear menu (ID: Kamus chord), opens the page, back returns Home',async()=>{
  for(const [lang,want] of [['en','Chord dictionary'],['id','Kamus chord']]){
    const t=await open({lang}),p=t.page;await p.click('#gear');
    const items=await p.evaluate(()=>[...document.querySelectorAll('#gmenu .mi')].map(b=>b.textContent));assert(items.includes(want),lang+' menu: '+items);
    await p.evaluate(()=>cdOpen());await p.waitForTimeout(200);
    eq(await p.evaluate(()=>[document.querySelector('.v.on').id,$('#cdH').textContent]),['cdict',want],lang+' page');
    await p.click('#cdX');await p.waitForTimeout(100);eq(await p.evaluate(()=>document.querySelector('.v.on').id),'list','back');
    eq(t.errors,[],'no script errors');await t.close()}});
test('Chord dictionary: the parser names the notes of common and altered chords',async()=>{
  const t=await open(),p=t.page;
  const n=c=>p.evaluate(c=>{const k=cdParse(c);return k?k.tones.map(t=>cdSpell(k.root,t)).join(' '):null},c);
  for(const [c,w] of [['C','C E G'],['Cm','C Eb G'],['Cdim','C Eb Gb'],['Caug','C E G#'],['C7','C E G Bb'],['Cmaj7','C E G B'],['Cm7b5','C Eb Gb Bb'],['Cdim7','C Eb Gb Bbb'],
    ['Csus4','C F G'],['C6','C E G A'],['C9','C E G Bb D'],['C11','C E G Bb D F'],['C13','C E G Bb D A'],['E7#9','E G# B D G'],['C7b9','C E G Bb Db'],['C7#5','C E G# Bb'],
    ['C7alt','C E Gb Bb Db Eb Ab'],['CmMaj7','C Eb G B'],['Bb13','Bb D F Ab C G'],['F#m7b5','F# A C E']])eq(await n(c),w,c);
  eq(await n('Xyz'),null,'not a chord');eq(await p.evaluate(()=>cdParse('D/F#').bass),'F#','slash bass');await t.close()});
test('Chord dictionary: guitar shapes only use chord notes, include the needed ones, and altered chords get shapes too',async()=>{
  const t=await open(),p=t.page;
  const r=await p.evaluate(()=>{const o={};for(const c of ['C','Am7','G7','F#m7b5','E7#9','Bb13','C7alt','Dsus2','Cmaj9','D/F#','Bdim7']){const k=cdParse(c),sh=cdShapes(k),rp=cdPc(k.root),
      pcs=new Set(k.tones.map(t=>(rp+CD_TONE[t][0])%12));if(k.bass)pcs.add(cdPc(k.bass));
      o[c]=[sh.length>0,sh.every(s=>s.fr.every((f,i)=>f<0||pcs.has((CD_STR[i]+f)%12))),sh.every(s=>Math.max(...s.fr.filter(f=>f>0))-Math.min(...s.fr.filter(f=>f>0))<=3)]}return o});
  for(const c in r)eq(r[c],[true,true,true],c);
  eq(await p.evaluate(()=>cdShapes(cdParse('C')).map(s=>s.fr.join(',')).includes('-1,3,2,0,1,0')),true,'open C is found');await t.close()});
test('Chord dictionary: typing uses the chord keyboard only (no QWERTY); keys that make no sense are disabled',async()=>{
  const t=await open(),p=t.page;await p.evaluate(()=>{cdOpen();cdType('')});await p.waitForTimeout(150);
  eq(await p.evaluate(()=>document.activeElement&&document.activeElement.tagName!=='INPUT'&&!document.querySelector('#cdict input,#cdict textarea')),true,'no text field, so no phone keyboard');
  eq(await p.evaluate(()=>[...document.querySelectorAll('#cdkb [data-k]')].map(b=>b.dataset.k).join(' ')),'C D E F G A B # b m 7 maj7 sus / 2 4 5 6 9 11 13 dim aug add alt','same keys as the editor');
  eq(await p.evaluate(()=>[...document.querySelectorAll('#cdkb [data-k]')].filter(b=>!b.disabled).map(b=>b.dataset.k).join('')),'CDEFGAB','empty: only the seven notes');
  const k=x=>p.click('#cdkb [data-k="'+x+'"]');
  for(const x of ['F','7','#','9'])await k(x);
  eq(await p.evaluate(()=>[cdTxt,$('#cdq').textContent,$('#cdres h2').textContent,document.querySelectorAll('#cdres .cdshape').length>0,!!document.querySelector('#cdres .cdpiano svg')]),['F7#9','F7#9','F7#9',true,true],'typed F7#9');
  await p.click('#cdkb [data-a="bs"]');eq(await p.evaluate(()=>cdTxt),'F7#','backspace');
  await p.click('#cdkb [data-a="clr"]');eq(await p.evaluate(()=>cdTxt),'','clear');
  await k('C');await k('7');await k('alt');eq(await p.evaluate(()=>[cdTxt,$('#cdres h2').textContent]),['C7alt','C7alt'],'alt key');
  await p.click('#cdkb [data-a="bs"]');eq(await p.evaluate(()=>cdTxt),'C7','backspace removes the whole alt');
  await p.keyboard.press('G');await p.keyboard.press('m');await p.keyboard.press('7');await p.keyboard.press('q');await p.keyboard.press('x');
  eq(await p.evaluate(()=>cdTxt),'Gm7','a real keyboard: q and x are ignored');
  await p.evaluate(()=>cdType('C'));await p.keyboard.press('1');await p.keyboard.press('3');eq(await p.evaluate(()=>cdTxt),'C13','1 then 3 types 13');
  await p.click('.cdroots .cdchip >> text=Bb');await p.waitForTimeout(100);
  await p.click('.cdq .cdchip >> text=Bb7alt');await p.waitForTimeout(150);
  eq(await p.evaluate(()=>[cdTxt,$('#cdres h2').textContent]),['Bb7alt','Bb7alt'],'chips still work');
  eq(t.errors,[],'no script errors');await t.close()});
test('Chord dictionary: in Indonesian nothing is left untranslated',async()=>{
  const t=await open({lang:'id'}),p=t.page;await p.evaluate(()=>{cdOpen();cdSet('C7alt')});await p.waitForTimeout(200);
  const txt=await p.evaluate(()=>[...document.querySelectorAll('#cdict *')].filter(e=>!e.children.length&&e.textContent.trim()).map(e=>e.textContent.trim()));
  const bad=txt.filter(s=>/\b(Sevenths|Extended|Basic|Notes|Formula|Strings|Guitar)\b/.test(s));eq(bad,[],'English left');await t.close()});
};
