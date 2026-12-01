/* Tuner page = Guitar, Bass and Chord from EvoTune (tune.js / tune.css). Part 1 replaces the screen by a recorder to check WHEN the app
   starts and stops the microphone; part 2 mounts the real screen. */
const fake=()=>{window.__tn={mounts:[],starts:0,stops:0,running:false};
  window.EvoTuneEmbed={mount(o){window.__tn.mounts.push(o);const s=document.getElementById('tune');s.textContent='';const b=document.createElement('button');b.id='tnLib';b.textContent='‹';b.onclick=o.onBack;s.append(b)},
    start(){window.__tn.starts++;window.__tn.running=true},stop(){window.__tn.stops++;window.__tn.running=false}}};
module.exports=({test,assert,eq,open})=>{
test('Tuner: in the gear menu (ID: Tuner) and it opens the page with Guitar, Bass and Chord',async()=>{
  for(const lang of ['en','id']){
    const t=await open({lang}),p=t.page;await p.evaluate(fake);
    await p.click('#gear');const items=await p.evaluate(()=>[...document.querySelectorAll('#gmenu .mi')].map(b=>b.textContent));
    assert(items.includes('Tuner'),lang+' menu has Tuner: '+items);
    await p.click('#gmenu .mi >> nth=2');await p.waitForTimeout(200);
    eq(await p.evaluate(()=>[document.querySelector('.v.on').id,window.__tn.mounts[0].modes,window.__tn.mounts[0].title]),['tune',['guitar','bass','chord'],'Tuner'],lang+' page, three modes, titled');
    eq(t.errors,[],'no script errors');await t.close()}});
test('Tuner: the microphone starts on this page and is let go of on every other page',async()=>{
  const t=await open(),p=t.page;await p.evaluate(fake);
  eq(await p.evaluate(()=>window.__tn.starts),0,'nothing listens before the page is opened');
  await p.evaluate(()=>tunerOpen());await p.waitForTimeout(100);
  eq(await p.evaluate(()=>[window.__tn.starts,window.__tn.running]),[1,true],'listening on the tuner page');
  await p.click('#tnLib');await p.waitForTimeout(100);
  eq(await p.evaluate(()=>[document.querySelector('.v.on').id,window.__tn.running]),['list',false],'Back to Home stops it');
  for(const go of ['prefOpen()','helpOpen()']){
    await p.evaluate(()=>tunerOpen());await p.waitForTimeout(80);
    eq(await p.evaluate(()=>window.__tn.running),true,'on again');
    await p.evaluate(go);await p.waitForTimeout(150);
    eq(await p.evaluate(()=>window.__tn.running),false,'stopped when leaving for '+go)}
  eq(t.errors,[],'no script errors');await t.close()});
test('Tuner: the real screen – Guitar, Bass and Chord only, string tuner and chord screen, Back works',async()=>{
  const t=await open(),p=t.page;
  await p.evaluate(()=>tunerOpen());await p.waitForTimeout(400);
  eq(await p.evaluate(()=>({mode:$('#tune').dataset.mode,tabs:[...document.querySelectorAll('#tnModes button[data-m]')].map(b=>b.dataset.m),str:!!$('#tnStr'),chord:!!$('#tnChord'),drum:$('#tnKitPick')===null,vocal:$('#tnDo')===null,rta:$('#tnRta')===null,title:$('#tune .hd h1').textContent,back:$('#tnLib').textContent})),
    {mode:'guitar',tabs:['guitar','bass','chord'],str:true,chord:true,drum:true,vocal:true,rta:true,title:'Tuner',back:'‹'},'screen');
  await p.click('#tnModes button[data-m="bass"]');await p.waitForTimeout(200);
  eq(await p.evaluate(()=>$('#tune').dataset.mode),'bass','Bass opens');
  await p.click('#tnModes button[data-m="chord"]');await p.waitForTimeout(200);
  eq(await p.evaluate(()=>$('#tune').dataset.mode),'chord','Chord opens');
  const snd=await p.evaluate(()=>Promise.all(['gtr_acoustic','gtr_electric','bass'].map(n=>fetch('sounds/'+n+'.json').then(r=>r.ok))));
  eq(snd,[true,true,true],'the reference tones are served');
  await p.click('#tnLib');await p.waitForTimeout(200);
  eq(await p.evaluate(()=>document.querySelector('.v.on').id),'list','Back goes Home');
  await p.evaluate(()=>tunerOpen());await p.waitForTimeout(300);
  eq(await p.evaluate(()=>document.querySelectorAll('#tnStr').length),1,'opened again: still one screen');
  eq(t.errors.filter(e=>!/NotAllowed|NotFound|Permission|getUserMedia|microphone/i.test(e)),[],'no script errors');await t.close()});
test('Tuner: the screen is translated in Indonesian',async()=>{
  const t=await open({lang:'id'}),p=t.page;
  await p.evaluate(()=>tunerOpen());await p.waitForTimeout(500);
  const txt=await p.evaluate(()=>[...document.querySelectorAll('#tune *')].filter(e=>!e.children.length&&e.offsetParent&&e.textContent.trim()).map(e=>e.textContent.trim()));
  const en=txt.filter(x=>/^(Standard|Acoustic|Hold|New song|Listening|Play|Tap )/.test(x));
  eq(en,[],'English left on screen: '+txt.join(' | '));await t.close()});
};
