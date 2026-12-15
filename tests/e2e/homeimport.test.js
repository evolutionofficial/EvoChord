/* Home like EvoBeat: only songs in EvoChord (chords or made/imported here); import from EvoLyric; edited / not edited mark. */
module.exports=({test,eq,open})=>{
test('Home: songs only from EvoLyric stay out of Home; Import from EvoLyric brings them in; rows show edited / not edited',async()=>{
  const t=await open({seed:{songs:[
    {id:'s1',title:'Ada Chord',artist:'A',lyrics:'[Verse]\nsatu dua',chords:[{l:1,c:0,n:'C'}],speed:5,font:30,cr:1,md:1},
    {id:'s2',title:'Baru Dibuat',artist:'B',lyrics:'[Verse]\ntiga empat',ec:1,speed:5,font:30,cr:2,md:2},
    {id:'s3',title:'Dari EvoLyric',artist:'C',lyrics:'[Verse]\nlima enam',speed:5,font:30,cr:3,md:3}]}}),p=t.page;
  const rows=()=>p.evaluate(()=>[...document.querySelectorAll('#items .it')].map(b=>b.querySelector('b span').textContent+'|'+b.querySelector('.ecb').textContent));
  await p.evaluate(()=>{show('list');lib.v='all';refresh()});await p.waitForTimeout(300);
  eq(await rows(),['Ada Chord|✓ Edited','Baru Dibuat|Not edited'],'EvoLyric-only song hidden; edited mark follows the chords');
  await p.click('#fab');await p.waitForTimeout(250);await p.click('#ipl');await p.waitForTimeout(300);
  eq(await p.evaluate(()=>[...document.querySelectorAll('#aItems .arow')].map(b=>b.textContent.trim().slice(0,1)==='✓'?'':b.textContent)),['Dari EvoLyricC'],'import list holds only the hidden song');
  await p.click('#aItems .arow');await p.waitForTimeout(150);
  eq(await p.evaluate(()=>$('#aOK').textContent),'Import (1)','button says Import');
  await p.click('#aOK');await p.waitForTimeout(300);
  eq(await rows(),['Ada Chord|✓ Edited','Baru Dibuat|Not edited','Dari EvoLyric|Not edited'],'imported song is on Home, not edited yet');
  eq(await p.evaluate(()=>songs.find(s=>s.id==='s3').ec),1,'flag saved on the song');
  eq(t.errors,[],'no page errors');await t.close()});
};
