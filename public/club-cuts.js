import {drums} from './drum-bank.js'

// Two bars of sixteenth notes. 0 is the downbeat, 4, 8 and c are the other
// quarters. A slash introduces an answer. With one pattern both bars match.
function grid(pattern){
  const [a,b=a]=pattern.split('/')
  return [a,b].map(bar=>[...bar].map(c=>parseInt(c,16)))
}
function rhythm(kick,snare,hat,tops,hand,hands,count,back='4c'){
  // The lighter count-in, then first bar for the full kick, snare and hats.
  const [pulse,enter,backIn,hatIn]=count
  return {kick:drums[kick],snare,hat,tops:grid(tops),hand,hands:grid(hands),back:grid(back),
    pulse:grid(pulse),enter,backIn,hatIn}
}
function phrase(type,name,pattern,notes,level,length){
  // Degrees are relative to the current chord. Chord changes and the
  // original melody still come from the record. No random notes on replay.
  const steps=grid(pattern)
  return {type,name,steps,notes,level,length}
}
function cut(label,bass,comp,voice,band,feature){
  const type=feature.type
  const bassIn=type==='bass'?0:type==='drums'?4:type==='air'?5:type==='voice'?3:2
  const editIntro=3|(type==='bass'?4:type==='voice'?40:type==='drums'?0:8)
  return {label,bass,comp,voice,band,feature,bassIn,editIntro}
}

export const arrangements={
  // Beat tapes. The gaps are part of the playing.
  A01:cut('Felt piano · brushes','upright','felt','sung',
    rhythm('felt','brush','hiHat','26a/36be','stick','b/39f',['08/0a',2,1,2]),
    phrase('chord','felt','06/0b',[0,2,1,0],.124,2.34)),
  A02:cut('Balafon · congas','picked','nylon','vowel2',
    rhythm('live','snap','grain','36ae/26b','congaHit','036b/259ae',['0a/069',2,2,1]),
    phrase('line','balafon','036b/269e',[7,9,11,9,7,6,4,6],.28,.92)),
  A03:cut('Tenor sax · sticks','upright','ep','whisper',
    rhythm('felt','stick','ride','26ae/26be','grain','57d/3579f',['0/8',2,2,0]),
    phrase('line','sax','03a/69',[4,6,2,0,2],.202,1.16)),
  A04:cut('Vocal cuts · break kit','bend','organ','phoneVox',
    rhythm('break','kitSnare','chick','02368be/02678ace','darbuka','3b/039d',['08',1,0,1],'48c/4c'),
    phrase('voice','phoneVox','0367c/2ae',[0,0,4,4,2,6,4,2],.234,.61)),
  A05:cut('Walked bass · harmonica','picked','clav','vowel2',
    rhythm('live','crowdClap','hiHat','0269e/236ae','block','5ad/397',['069/03b',1,1,2]),
    phrase('bass','harmonica','7b/269',[2,4,6,4,2],.232,1.17)),

  // Roller rink. Bass pickups sit in the rests between chops.
  B01:cut('Wah guitar · handclaps','picked','wah','phoneVox',
    rhythm('live','crowdClap','handTamb','26ae/269be','bongoHit','379/37adf',['048c',0,1,2]),
    phrase('chord','wah','025ae/367be',[1,1,2,0,2,1,2,0,2,1],.136,.43)),
  B02:cut('Sung pickup · piano','round','felt','sung',
    rhythm('club','snap','hiHat','26ae/036ae','handTamb','4c/4be',['08/04c',2,2,1]),
    phrase('voice','sung','0a/38',[4,2,6,4],.229,1.74)),
  B03:cut('Clavinet · conga shuffle','upright','clav','vowel3',
    rhythm('live','kitSnare','ride','26be/26ae','congaHit','036ae/259bf',['0/048',2,1,3]),
    phrase('line','clav','03679c/257be',[0,7,4,6,7,2,4,7,9,11,7],.211,.58)),
  B04:cut('String swells · guiro','picked','guitar','whisper',
    rhythm('dub','brush','hiHat','0268ae/026aef','guiro','2a/6e',['0/',3,3,2]),
    phrase('air','strings','0b/06',[0,1,2,1],.137,2.43)),
  B05:cut('Live kit · sax stabs','fmBass','ep','vowel0',
    rhythm('live','kitSnare','handTamb','26ae/26ace','cowbell','03a/37d',['048c',0,0,0]),
    phrase('drums','sax','369/bc',[0,2,6,4,2],.195,.64)),

  // Solar tide. C03/C04 are the first handoff, both with a full kick from beat one.
  C01:cut('Air choir · kalimba','sub','choir','choir',
    rhythm('felt','snap','grain','26ae/26bde','congaHit','6d/39b',['0/',4,4,2]),
    phrase('air','choir','0/08',[0,1,0],.157,4.28)),
  C02:cut('Harp · hand drums','round','tape','whisper',
    rhythm('deep','brush','hiHat','26ae/26aef','darbuka','37b/39e',['08',1,3,2]),
    phrase('line','harp','0269e/36ac',[7,4,2,0,4,7,9,11,9],.175,1.44)),
  C03:cut('Marimba · deep kick','round','pad','chop',
    rhythm('club','crowdClap','chick','26ae/236ae','bongoHit','3b/379',['048c',0,2,0]),
    phrase('line','marimba','03a/269e',[4,7,6,4,9,7,4],.234,1.21)),
  C04:cut('Glass keys · ride','fmBass','ep','reverseVox',
    rhythm('deep','stick','ride','26ae/26ace','handTamb','6e/3b',['048c',0,0,2]),
    phrase('chord','vibes','08/6',[0,2,1],.103,2.24)),
  C05:cut('Bowed synth · zither','square','pulse','vowel4',
    rhythm('hard','gated','chick','236ae/267abe','drop','b/37',['0/08',2,2,0]),
    phrase('air','halo','0/0',[0,1],.139,4.12)),

  // After hours. Leave long stretches for an incoming bass line.
  D01:cut('Darbuka · sub','sub','dub','whisper',
    rhythm('deep','stick','chick','26ae/126ae','darbuka','036a/0257acf',['048c',0,3,2]),
    phrase('drums','dub','26a/36e',[0,4,7,2,4,6],.14,.66)),
  D02:cut('FM bass · rave stabs','fmBass','saw','vowel1',
    rhythm('hard','gated','grain','0268ae/026ae','drop','e/3a',['048c',0,1,1]),
    phrase('bass','saw','26/bde',[4,2,7,6,4],.144,.46)),
  D03:cut('Cut vocals · clipped hats','rubber','clav','chop',
    rhythm('club','snap','chick','026abe/236ae','claves','39/5bd',['08/048c',1,1,0]),
    phrase('voice','chop','026b/37ae',[2,2,0,4,6,7,4,0],.249,.42)),
  D04:cut('Metal hits · square bass','square','dub','whisper',
    rhythm('garage','whip','hiHat','26be/026ae','cowbell','027b/36ae',['048c',0,0,2]),
    phrase('drums','pulse','36be/17a',[0,7,4,2,0,6,4],.183,.56)),
  D05:cut('Acid sequence · hard kick','growl','tape','vowel0',
    rhythm('hard','gated','ride','26ae/6e','block','57b/39f',['0c/048c',2,3,1]),
    phrase('line','acid','026789be/02369adf',[0,4,7,4,2,0,7,6,0,2,4,7,9,6,4,0],.157,.51)),

  // Pirate radio. Broken kicks, loose sixteenths and delayed replies.
  E01:cut('Electric piano · swung skins','hollow','ep','sung',
    rhythm('dub','kitSnare','hiHat','236ae/1367abe','bongoHit','37e/5ad',['0/06',2,1,0]),
    phrase('chord','ep','06b/259',[1,2,1,0,1,2],.122,1.22)),
  E02:cut('Organ skips · rim clicks','square','organ','phoneVox',
    rhythm('garage','stick','chick','26ae/127abe','grain','35bd/159f',['03a',0,0,0]),
    phrase('chord','organ','267be/36ae',[0,2,0,1,1,2,1,0,1],.111,.57)),
  E03:cut('Wordless hook · shakers','bend','vibes','sung',
    rhythm('felt','crowdClap','grain','357bdf/159bde','claves','6b/39',['0/0b',2,2,0]),
    phrase('voice','reverseVox','0367c/3ab',[2,4,7,7,0,6,4,4],.236,.73)),
  E04:cut('Sub bends · sax answers','bend','wah','vowel3',
    rhythm('garage','whip','handTamb','26b/26ae','darbuka','379/36bd',['037a',0,0,2]),
    phrase('bass','sax','7be/369e',[2,6,7,0,4,6,7],.187,.72)),
  E05:cut('Broken kit · FM bells','growl','strings','reverseVox',
    rhythm('break','skin','chick','12679ae/02367abe','drop','6d/9bf',['049c',0,0,0]),
    phrase('drums','bell','039/27e',[4,7,9,11,9,7],.184,.87)),

  // Jet stream. Contrast a half-time call with a fast answer.
  F01:cut('Upright keys · air choir','sub','halo','choir',
    rhythm('felt','brush','ride','26ae/036be','grain','37bf/159d',['0/08',3,2,2]),
    phrase('chord','felt','08/0e',[2,1,0,2],.124,2.08)),
  F02:cut('Zither · live snare','reese','choir','whisper',
    rhythm('break','kitSnare','hiHat','026abe/236aef','block','39/79e',['0/0a',2,1,2]),
    phrase('line','zither','036ae/07a',[9,7,6,4,7,11,9,7],.247,1.38)),
  F03:cut('Wide saws · snapped break','growl','saw','phoneVox',
    rhythm('hard','whip','chick','0268ace/02678ae','handTamb','6e/3b',['08',2,1,2],'4c/4ce'),
    phrase('chord','saw','0b/36a',[0,1,2,1,2],.119,1.21)),
  F04:cut('Jungle break · thumb piano','reese','felt','vowel1',
    rhythm('break','kitSnare','grain','02678abe/02368abdf','bongoHit','379f/15bd',['0a',0,0,0]),
    phrase('drums','kalimba','06b/27be',[4,2,6,9,7,4,2],.211,.87)),
  F05:cut('Moving bass · siren','growl','pulse','reverseVox',
    rhythm('hard','gated','hiHat','268ae/026ace','drop','3b/6df',['0a',1,1,1]),
    phrase('bass','saw','0/e',[7,4],.144,2.64))
}
