// The version number and the list of changes, newest first. This is the only place to edit:
// the start screen, the Controls panel and the case study page all read it.
// For a new version, copy the first block to the top, then change v, date and the lines in both languages.
export const CHANGES=[
 {v:'1.2',date:'2027-01-01',
  en:['Every story can now be played aloud, in English or Italian. Press Play on its card.',
      'The opening flight is narrated too, and keeps pace with the voice.',
      'The river has clear shallows, softer ripples and reflections.',
      'Trees no longer pop in and out as you look around or walk.',
      'Fixed a gap in the church wall, and jars that poked through the farmhouse.'],
  it:['Ora ogni storia si può ascoltare, in italiano o in inglese. Premi Ascolta sulla scheda.',
      'Anche il volo iniziale è narrato e segue il ritmo della voce.',
      'Il fiume ha acque basse trasparenti, increspature più morbide e riflessi.',
      'Gli alberi non appaiono e scompaiono più mentre ti guardi intorno o cammini.',
      'Corrette una fessura nel muro della chiesa e le giare che attraversavano la casa colonica.']},
 {v:'1.1',date:'2027-01-01',
  en:['The whole walk is now in Italian as well. Switch language on the start screen or under Controls.'],
  it:['Tutta la passeggiata è ora anche in italiano. Puoi cambiare lingua nella schermata iniziale o in Comandi.']},
 {v:'1.0',date:'2026-12-31',
  en:['The first version: nine eras, twenty sights and nine hidden stone cats.'],
  it:['La prima versione: nove epoche, venti scoperte e nove gatti di pietra nascosti.']}
];
export const VERSION=CHANGES[0].v;
const day=(d,l)=>new Intl.DateTimeFormat(l==='it'?'it-IT':'en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(d));
export const changesHTML=(l='en',h='h3')=>CHANGES.map(c=>`<${h}>v${c.v} <small>${day(c.date,l)}</small></${h}><ul>${c[l].map(t=>`<li>${t}</li>`).join('')}</ul>`).join('');
