/* Tuner page: Guitar, Bass and Chord from EvoTune (tune.js + tune.css, both built from EvoTune: string tuner with reference tones, chord
   detector with key and chord chart). The microphone is on ONLY while this page is open: show() calls tunerSync on every page change, so
   the song, Home and editor pages never listen. tune.js builds the screen once and never touches the rest of the app. Guitar and Bass
   play their reference tones from sounds/ (gtr_acoustic, gtr_electric, bass). */
function tunerOpen(){show('tune')}
function tunerSync(v){if(!window.EvoTuneEmbed)return;
  if(v==='tune'){EvoTuneEmbed.mount({modes:['guitar','bass','chord'],title:L('Tuner','Tuner'),onBack:()=>show('list')});EvoTuneEmbed.start()}
  else EvoTuneEmbed.stop()}
addEventListener('pagehide',()=>{if(window.EvoTuneEmbed)EvoTuneEmbed.stop()});
