// English and Italian for every word the player reads outside the stories (the stories are in story.js and story.it.js).
// The choice is kept in localStorage; ?lang=it or ?lang=en in the address picks one and keeps it.
// With no choice yet, the first of the browser's languages that is English or Italian wins; otherwise English.
import {useLang} from './story.js';
const KEY='cirigliano.lang', OK=['en','it'];
const UI={
 en:{
  'doc.title':'A walk through Cirigliano',
  canvas:'3D walk through Cirigliano. Every story is also in the Story in words panel.',
  'lang.group':'Language / Lingua',
  tag:'A stroll through time and the history of Cirigliano, a hill village in southern Italy. Set out from a Roman valley at dawn and reach today’s piazza at dusk.',
  'start.wait':'Preparing the hill','start.go':'Begin the walk',
  words:'Story in words',
  load0:'Gathering stone, oak and light',load:'Gathering stone, oak and light, {p}%','load.done':'Raising the village',
  nogl:'This device could not start 3D graphics. The whole story is still here in words.',
  fail:'Something did not load. Reload the page to try again, or read the story in words.',
  'how.look':'Look','how.look.pc':'Drag with the mouse','how.walk':'Walk','how.walk.pc':'W A S D, or click the ground',
  'how.look.ph':'Drag with your right thumb','how.walk.ph':'Left thumb on the circle, or tap the ground',
  'how.relax':'Relax','how.relax.x':'Press Stroll on to be led along',
  'how.note':'Nine eras, twenty sights and nine hidden stone cats. Best with sound on. Take your time.',
  skip:'Skip',read:'Read',less:'Less','close.story':'Close this story',
  'snd.on':'Sound on','snd.off':'Sound off',story:'Story',controls:'Controls',
  go:'Stroll on',pause:'Pause','end.day':'End the day',places:'Places',eras:'Eras',goto:'Go to {d}: {t}',
  sight:'Sight {n} of {N}',cat:'You found a stone cat. {n} of 9','cats.all':'All nine stone cats found. They approve of you.',
  'tips.skip':'Skip tips',next:'Next','tips.start':'Start exploring',of:'{i} of {n}',
  tip1:'Look around','tip1.pc':'Hold the mouse button and drag. Q and E turn you too.','tip1.ph':'Drag anywhere on the right side of the screen.',
  tip2:'Take a few steps','tip2.pc':'Press W, or use A, S and D. You can also click a spot on the ground to walk there.','tip2.ph':'Rest your left thumb on the circle and push up. You can also tap a spot on the ground.',
  tip3:'Follow the lights','tip3.pc':'Drifting lights lead up the hill. A golden glint marks a small sight worth stepping aside for.',
  tip4:'Or let the hill lead you','tip4.pc':'Stroll on walks you to the next stop. When a title appears, press Read for its story, or close it. The timeline below shows which era you are in, and jumps to any other.',
  tally:'You found {n} of {N} sights and {c} of {C} stone cats.','tally.all':'That is everything there is to find.',
  stay:'Keep wandering',seen:'See the real village',again:'Walk it again',
  'go.to':'Go to',close:'Close',
  'k.walk':'Walk','k.walk.ph':'Left thumb on the circle','k.hurry':'Hurry','k.hurry.ph':'Push well past its edge','k.look':'Look around','k.look.ph':'Drag anywhere else',
  'k.spot':'Walk to a spot','k.spot.ph':'Tap the ground','k.led':'Be led along','k.led.ph':'Stroll on','k.era':'Change era','k.era.ph':'Places',
  'k.wasd':'W A S D','k.wasd.x':'Walk, with Shift to hurry','k.drag':'Drag, or Q and E','k.drag.x':'Look around','k.scroll':'Scroll up','k.scroll.x':'Drift forward',
  'k.click':'Click the ground','k.click.x':'Walk there','k.space':'Space','k.space.x':'Stroll on, or pause','k.r':'R','k.r.x':'Read or fold the story',
  'k.esc':'Esc','k.esc.x':'Close the story','k.num':'1 to 9, or M','k.num.x':'Go to an era','k.c':'C','k.c.x':'These controls','k.h':'H','k.h.x':'Hide everything but the view',
  news:'What’s new',settings:'Settings','set.lang':'Language / Lingua','set.look':'Look speed','set.pic':'Picture','pic.auto':'Automatic','pic.sharp':'Sharpest','pic.smooth':'Smoothest',
  'set.auto':'Open stories by themselves','set.inv':'Flip up and down',retip:'Show the tips again',full:'Full screen',
  'real.t':'The real Cirigliano',
  'real.alt':'Cirigliano seen from across the valley: a line of stone and plaster houses along the top of sandstone cliffs, the church bell tower highest on the left and the round castle tower lower on the right',
  'real.cap':'Cirigliano from the east, 2018. Photo: <a href="https://commons.wikimedia.org/wiki/File:Veduta_su_Cirigliano.jpg">Giuseppe Cillis</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, via Wikimedia Commons. Resized.',
  'real.p':'The walk borrows this outline: the church on the highest rock, the castle further along the ridge, the cliffs beneath.',
  'book.t':'The story in words','book.real':'The real village','book.sights':'Sights along the way','book.about':'About this walk','book.src':'All sources',
  'book.about.p':'The history follows the sources below. Where they disagree, the text says so. Population figures are from ISTAT, for early 2026. The shape of the village follows a photograph and elevation data: the ridge, the eastern cliffs, the church at the top and the castle beyond it. The castle follows two photographs, though its cliff side and its village side are brought together on one front. The Mother Church, the boulder chapel and the houses along the cliff edge follow photographs too, set closer together than in life; the sides no photograph shows are guesses. Distances are squeezed, and the lanes, houses and building details are imagined. The old gate and town walls, the Roman estate, the shrine, the tavern, the open-air classroom, the stone cats, the inscriptions and the carved name in the 1900s lane are inventions.',
  'book.credits':'Stone, wood, tree and object scans are from <a href="https://polyhaven.com">Poly Haven</a> (CC0). The opening flight uses satellite pictures from <a href="https://s2maps.eu">Sentinel-2 cloudless</a> by EOX (CC BY 4.0) and elevations from <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a> (SRTM, EU-DEM and others), with heights exaggerated. Sound is generated live.'
 },
 it:{
  'doc.title':'Una passeggiata a Cirigliano',
  canvas:'Passeggiata in 3D a Cirigliano. Ogni racconto si trova anche nel pannello Leggi la storia.',
  'lang.group':'Lingua / Language',
  tag:'Una passeggiata nel tempo e nella storia di Cirigliano, un borgo collinare del Sud Italia. Parti all’alba da una valle romana e arriva al tramonto nella piazza di oggi.',
  'start.wait':'Prepariamo la collina','start.go':'Inizia la passeggiata',
  words:'Leggi la storia',
  load0:'Raccogliamo pietra, quercia e luce',load:'Raccogliamo pietra, quercia e luce, {p}%','load.done':'Innalziamo il paese',
  nogl:'Questo dispositivo non è riuscito ad avviare la grafica 3D. La storia completa resta qui da leggere.',
  fail:'Qualcosa non si è caricato. Ricarica la pagina per riprovare, oppure leggi la storia.',
  'how.look':'Guarda','how.look.pc':'Trascina con il mouse','how.walk':'Cammina','how.walk.pc':'W A S D, oppure clic sul terreno',
  'how.look.ph':'Trascina con il pollice destro','how.walk.ph':'Pollice sinistro sul cerchio, oppure tocca il terreno',
  'how.relax':'Rilassati','how.relax.x':'Premi Prosegui e lasciati guidare',
  'how.note':'Nove epoche, venti scoperte e nove gatti di pietra nascosti. Meglio con l’audio acceso. Prenditi il tuo tempo.',
  skip:'Salta',read:'Leggi',less:'Mostra meno','close.story':'Chiudi questo racconto',
  'snd.on':'Audio attivo','snd.off':'Audio disattivato',story:'Storia',controls:'Comandi',
  go:'Prosegui',pause:'Pausa','end.day':'Chiudi la giornata',places:'Luoghi',eras:'Epoche',goto:'Vai a {d}: {t}',
  sight:'Scoperta {n} di {N}',cat:'Hai trovato un gatto di pietra. {n} di 9','cats.all':'Hai trovato tutti e nove i gatti di pietra. Ti approvano.',
  'tips.skip':'Salta i consigli',next:'Avanti','tips.start':'Inizia a esplorare',of:'{i} di {n}',
  tip1:'Guardati intorno','tip1.pc':'Tieni premuto il tasto del mouse e trascina. Puoi girarti anche con Q ed E.','tip1.ph':'Trascina in un punto qualsiasi della metà destra dello schermo.',
  tip2:'Fai qualche passo','tip2.pc':'Premi W, oppure usa A, S e D. Puoi anche cliccare un punto del terreno per andarci.','tip2.ph':'Appoggia il pollice sinistro sul cerchio e spingi verso l’alto. Puoi anche toccare un punto del terreno.',
  tip3:'Segui le luci','tip3.pc':'Luci fluttuanti ti guidano su per la collina. Un bagliore dorato segnala una piccola scoperta che merita una deviazione.',
  tip4:'Oppure lasciati guidare dalla collina','tip4.pc':'Prosegui ti accompagna alla tappa successiva. Quando compare un titolo, premi Leggi per il suo racconto, oppure chiudilo. La linea del tempo in basso mostra in quale epoca ti trovi e ti porta in qualsiasi altra.',
  tally:'Scoperte trovate: {n} su {N}. Gatti di pietra: {c} su {C}.','tally.all':'Non c’è nient’altro da trovare.',
  stay:'Continua a girovagare',seen:'Guarda il vero paese',again:'Rifai la passeggiata',
  'go.to':'Vai a',close:'Chiudi',
  'k.walk':'Camminare','k.walk.ph':'Pollice sinistro sul cerchio','k.hurry':'Affrettarsi','k.hurry.ph':'Spingi ben oltre il bordo','k.look':'Guardarsi intorno','k.look.ph':'Trascina in qualsiasi altro punto',
  'k.spot':'Andare in un punto','k.spot.ph':'Tocca il terreno','k.led':'Farsi guidare','k.led.ph':'Prosegui','k.era':'Cambiare epoca','k.era.ph':'Luoghi',
  'k.wasd':'W A S D','k.wasd.x':'Cammina, con Maiusc per affrettarti','k.drag':'Trascina, oppure Q ed E','k.drag.x':'Guardati intorno','k.scroll':'Rotellina verso l’alto','k.scroll.x':'Avanza piano',
  'k.click':'Clic sul terreno','k.click.x':'Vai lì','k.space':'Spazio','k.space.x':'Prosegui, o metti in pausa','k.r':'R','k.r.x':'Apri o chiudi il racconto',
  'k.esc':'Esc','k.esc.x':'Chiudi il racconto','k.num':'Da 1 a 9, oppure M','k.num.x':'Vai a un’epoca','k.c':'C','k.c.x':'Questi comandi','k.h':'H','k.h.x':'Nascondi tutto tranne il paesaggio',
  news:'Novità',settings:'Impostazioni','set.lang':'Lingua / Language','set.look':'Velocità della visuale','set.pic':'Qualità immagine','pic.auto':'Automatica','pic.sharp':'Più nitida','pic.smooth':'Più fluida',
  'set.auto':'Apri i racconti automaticamente','set.inv':'Inverti l’asse verticale',retip:'Mostra di nuovo i consigli',full:'Schermo intero',
  'real.t':'La vera Cirigliano',
  'real.alt':'Cirigliano vista dall’altro lato della valle: una fila di case in pietra e intonaco sulla cima di rupi di arenaria, il campanile della chiesa più in alto a sinistra e la torre rotonda del castello più in basso a destra',
  'real.cap':'Cirigliano da est, 2018. Foto: <a href="https://commons.wikimedia.org/wiki/File:Veduta_su_Cirigliano.jpg">Giuseppe Cillis</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, tramite Wikimedia Commons. Ridimensionata.',
  'real.p':'La passeggiata riprende questo profilo: la chiesa sulla roccia più alta, il castello più avanti lungo il crinale, le rupi sotto.',
  'book.t':'La storia da leggere','book.real':'Il vero paese','book.sights':'Scoperte lungo il cammino','book.about':'Su questa passeggiata','book.src':'Tutte le fonti',
  'book.about.p':'La storia segue le fonti elencate qui sotto. Dove non concordano, il testo lo dice. I dati sulla popolazione sono dell’ISTAT, a inizio 2026. La forma del paese segue una fotografia e i dati altimetrici: il crinale, le rupi a est, la chiesa in cima e il castello più in là. Il castello segue due fotografie, anche se il lato verso la rupe e quello verso il paese sono riuniti in un’unica facciata. Anche la Chiesa Madre, la cappella nel masso e le case sul ciglio della rupe seguono fotografie, ma sono più vicine tra loro che nella realtà; i lati che nessuna foto mostra sono ipotesi. Le distanze sono accorciate, e vicoli, case e dettagli degli edifici sono immaginati. La vecchia porta e le mura, la villa romana, l’edicola votiva, la taverna, l’aula all’aperto, i gatti di pietra, le iscrizioni e il nome inciso nel vicolo del Novecento sono inventati.',
  'book.credits':'Le scansioni di pietra, legno, alberi e oggetti provengono da <a href="https://polyhaven.com">Poly Haven</a> (CC0). Il volo iniziale usa immagini satellitari di <a href="https://s2maps.eu">Sentinel-2 cloudless</a> di EOX (CC BY 4.0) e altimetrie di <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a> (SRTM, EU-DEM e altre), con le altezze esagerate. Il suono è generato dal vivo.'
 }
};
// The opening flight: place names over the satellite pictures, and its four lines
export const FLY_IT={names:{'Italy':'Italia','Mediterranean Sea':'Mar Mediterraneo','Rome':'Roma','Naples':'Napoli','Adriatic Sea':'Mare Adriatico','Ionian Sea':'Mar Ionio','Tyrrhenian Sea':'Mar Tirreno','Heraclea, now Policoro':'Eraclea, oggi Policoro'},
 say:['Verso sud, oltre Roma e Napoli, fino al collo del piede dello Stivale.','Questa è la Basilicata. I Romani la chiamavano Lucania.','Dagli Appennini i fiumi scendono verso il Mar Ionio, e accanto a loro salivano le antiche strade.','Sopra la valle del Sauro, a 656 metri d’altezza, sorge Cirigliano.']};

const pick=()=>{const q=new URLSearchParams(location.search).get('lang');if(OK.includes(q)){save(q);return q}
 let s=null;try{s=localStorage.getItem(KEY)}catch{}if(OK.includes(s))return s;
 for(const l of navigator.languages?.length?navigator.languages:[navigator.language||'']){const b=String(l).slice(0,2).toLowerCase();if(OK.includes(b))return b}return 'en'};
const save=l=>{try{localStorage.setItem(KEY,l)}catch{}};
let L='en';
export const lang=()=>L;
export const tr=(k,v)=>{let s=UI[L][k]??UI.en[k]??k;if(v)s=s.replace(/\{(\w+)\}/g,(_,n)=>v[n]??'');return s};
// Fixed text in the page: data-t fills the text, data-th the markup (only our own strings above), data-ta the aria-label, data-talt the alt text
export const paint=(root=document)=>{
 for(const e of root.querySelectorAll('[data-t]'))e.textContent=tr(e.dataset.t);
 for(const e of root.querySelectorAll('[data-th]'))e.innerHTML=tr(e.dataset.th);
 for(const e of root.querySelectorAll('[data-ta]'))e.setAttribute('aria-label',tr(e.dataset.ta));
 for(const e of root.querySelectorAll('[data-talt]'))e.alt=tr(e.dataset.talt);
 for(const b of root.querySelectorAll('[data-lang]'))b.setAttribute('aria-pressed',b.dataset.lang===L);
 const s=document.getElementById('lng');if(s)s.value=L;
 document.documentElement.lang=L;document.title=tr('doc.title')};
export const setLang=(l,store=true)=>{if(!OK.includes(l))return;const was=L;L=l;if(store)save(l);useLang(l);paint();if(was!==l)document.dispatchEvent(new CustomEvent('langchange',{detail:l}))};
setLang(pick(),false);
