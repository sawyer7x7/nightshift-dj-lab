// Instrument, display name, trim and preferred register for the eight
// playable notes. Saved projects still use the short instrument IDs.
export const families={
  'Keys and strings':[
    ['grand','Grand piano',.205,true],['tines','Suitcase piano',.146,true],
    ['ep','Electric piano',.149],['felt','Felt piano',.151,true],['organ','Garage organ',.158],
    ['guitar','Palm mute',.203],['nylon','Nylon guitar',.197,true],['wah','Wah guitar',.164,true],
    ['clav','Clavinet',.171,true],['strings','Strings',.128],['zither','Đàn tranh',.26]
  ],
  'Voices and winds':[
    ['velvetVox','Soft harmony',.148,true],['flugel','Flugelhorn',.146,true],
    ['chop','Vocal cuts',.218,true],['sung','Sung vowel',.22,true],['choir','Air choir',.162,true],
    ['reverseVox','Reverse vocal',.212,true],['phoneVox','Phone vocal',.198,true],
    ['voice','Vowel synth',.144,true],['sax','Tenor sax',.204,true],['harmonica','Harmonica',.237,true],
    ['brass','Pocket brass',.147],['reed','Reed',.142,true],['flute','Air flute',.159]
  ],
  'Mallets and plucks':[
    ['softVibes','Soft mallets',.16],
    ['marimba','Marimba',.215],['balafon','Balafon',.279],['vibes','Vibraphone',.145],
    ['kalimba','Thumb piano',.196],['harp','Harp',.182],['bell','Night bell',.181]
  ],
  'Club synths':[
    ['pluck','Glass pluck',.183],['prism','Prism',.148],['acid','Acid',.137,true],['pulse','Pulse',.182],
    ['saw','Rave saw',.131,true],['dub','Dub stab',.165,true],['halo','Halo',.176],['tape','Tape keys',.169]
  ]
}
export const instruments=Object.fromEntries(Object.values(families).flat().map(([id,label,gain,low])=>[id,{label,gain,low}]))
export const voices=Object.fromEntries(Object.entries(instruments).map(([id,{label}])=>[id,label]))
export const drumSounds=['Room','Punch','Dust','Brushes','Live','Deep','Club','Breaks','Dub','Garage','Hard']
export const bassSounds={round:'Round',sub:'Sub',rubber:'Rubber',reese:'Reese',hollow:'Hollow',
  upright:'Upright',picked:'Picked',fmBass:'FM',square:'Square',growl:'Growl',bend:'Pitch dive'}
