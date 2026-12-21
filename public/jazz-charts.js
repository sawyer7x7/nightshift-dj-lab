// Five records per room, ordered by tempo. Each has an eight-bar turnaround,
// a two-bar melody, a comping rhythm and a written answer for the soloist.
// Keep IDs after the A–F records so earlier cue points still point at them.
export const jazzCrates=[
  {name:'Blue hour',genre:'Deep jazz house',color:'#84d8ca',sign:'G',bars:80,swing:.039},
  {name:'Uptown',genre:'Funky jazz house',color:'#ffb363',sign:'H',bars:80,swing:.048},
  {name:'South ferry',genre:'Latin jazz house',color:'#f48774',sign:'I',bars:80,swing:.018}
]

// Root offset, shell and upper extensions. The bass plays the root below
// the pianist's hands. V7 has a major third that resolves up into the tonic.
const harmony={
  m:[0,3,7,10,14], n:[0,3,7,9,14], u:[0,3,10,14,17],
  i:[2,3,6,10,17], v:[7,4,10,13,20], V:[7,4,10,14,21],
  f:[3,4,7,11,14], F:[3,4,7,9,14],
  q:[5,3,7,10,14], Q:[5,4,10,14,21],
  b:[8,4,7,11,14], s:[10,4,10,14,21],
  t:[1,4,10,14,19], a:[0,4,10,13,19], w:[5,3,7,10,17]
}
function indices(s){return [...s].map(n=>parseInt(n,32))}
function rhythm(s){
  const [a,b=a]=s.split('/')
  return [indices(a),indices(b)]
}
function chart(ref,title,artist,bpm,root,energy,changes,keys,lead,pattern,line,bass,hits,
  solo,answer,answerLine,comp,start,label){
  const progression=[...changes].map(name=>harmony[name])
  return {ref,title,artist,bpm,root,energy,progression,keys,lead,steps:indices(pattern),line,
    bass,hits:rhythm(hits),solo,answer:indices(answer),answerLine:indices(answerLine),
    comp:rhythm(comp),start,label}
}
export const jazzCharts=[
  // Blue hour. Long key releases, late responses, roots and passing tones.
  chart('G01','Last Local','Sunday Dial',114,38,2,'mmqsfbiv','tines','softVibes','036bdgmp','46742720',
    'upright','069c/037a','sax','27bgm','42642','0b/69','keys','Suitcase piano · late sax'),
  chart('G02','Booth for Two','Front Window',116,31,2,'mnQQmubV','softVibes','flugel','269ehjmo','02465240',
    'upright','049d/047ac','tines','036imr','742464','06e/03a','bass','Upright · soft vibes'),
  chart('G03','Ninth Avenue Rain','Blue Stairs',118,33,3,'muqsfFiV','grand','tines','03aefilq','76420462',
    'round','026ae/036be','sax','36agjps','6424764','03b/26d','solo','Grand piano · tenor sax'),
  chart('G04','Low Ceiling','Bell Street',120,38,3,'mmQQqsiV','organ','wah','27adgjnr','24764742',
    'picked','038be/0379c','flugel','06blp','42024','26a/3ae','drums','Ride cymbal · jazz organ'),
  chart('G05','Last Table','Iona Ray',122,40,4,'muqsfbiv','tines','sax','357bginr','42746420',
    'hollow','036ae/0367ac','softVibes','28dimo','742467','06/36ae','keys','Warm keys · sax riff'),

  // Uptown. Choked guitar, short piano chords and horn answers.
  chart('H01','Tip Jar','Mirror Tax',120,38,3,'maqsfbiv','grand','sax','0269ehmr','06474262',
    'picked','037ad/036ade','brass','3ahmp','42024','036a/26be','keys','Piano stabs · brass'),
  chart('H02','Corner Pocket','Easy Orbit',122,33,4,'mnQQuQiv','wah','clav','2368bgln','42674204',
    'picked','02579ce/037abf','sax','036deko','6427642','267ae/36ade','bass','Wah guitar · sax breaks'),
  chart('H03','Green Light Special','Front Window',124,31,4,'mqqsfmiv','organ','sax','037adeio','76462427',
    'rubber','0269be/0367ad','grand','36bgnr','724642','26b/026ae','solo','Sax lead · gospel piano'),
  chart('H04','Brass Rail','Velvet Rope',126,36,4,'nQnQqsiV','clav','brass','36behkns','70247462',
    'picked','0369acf/0267ce','sax','27ejls','467642','257ad/36ace','drums','Clavinet · horn section'),
  chart('H05','Sunday Extension','Blue Stairs',128,33,5,'mqsfbiVv','grand','tines','027bfhmp','07674240',
    'fmBass','26ae/026ace','sax','036ahlor','26476742','026b/036ae','keys','Octave piano · tenor answers'),

  // South ferry. The bass anticipates the next harmony on the fourth beat.
  chart('I01','Balcony at Five','Norte Sur',116,31,2,'mqsfbiVm','nylon','flute','0369dimq','46742024',
    'upright','06c/36c','flugel','267ilq','420764','036c/48e','keys','Nylon guitar · shaker'),
  chart('I02','Orchard Street','Malecon Trio',119,38,3,'mqqsfbiv','grand','sax','036cgjnq','04764720',
    'upright','06c/067c','softVibes','3achmp','247642','06bc/38be','drums','Montuno piano · conga'),
  chart('I03','Canal Heat','Norte Sur',121,33,3,'mnQsfFiv','tines','softVibes','369cginq','64272402',
    'picked','036c/26c','flute','068dkr','427642','38c/06be','bass','Tumbao · soft vibes'),
  chart('I04','Two on Three','Velvet Rope',123,36,4,'mQmaqsiv','grand','brass','026chmop','20476742',
    'round','06c/46ac','sax','036bfjmo','74264240','48e/036c','solo','Clave · brass replies'),
  chart('I05','Rooftop Descarga','Malecon Trio',125,38,5,'mqsfbitv','nylon','grand','036cfkns','46724640',
    'picked','036ac/06c','sax','27bglor','4627642','06c/248e','drums','Hand drums · rolling piano')
]
export const jazzByRef=Object.fromEntries(jazzCharts.map(song=>[song.ref,song]))
// These roots are chromatic semitones. jazzChord supplies their exact
// intervals to the score and editor, including non-diatonic turnarounds.
export const jazzCatalog=jazzCharts.map(c=>[c.title,c.artist,c.bpm,c.root,c.energy,c.progression.map(p=>p[0]),
  c.hits[0].map(v=>v.toString(16)).join(''),c.keys,c.lead,c.line])
