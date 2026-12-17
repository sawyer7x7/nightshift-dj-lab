// Each visit is one short exchange. The next opener can nod to the last
// answer, but should also make sense if the player hasn't been here in weeks.
const beat=(prompt,...replies)=>({prompt,replies})
const say=(answer,response,ask,aside)=>({answer,response,ask,aside})
const finish=(title,reply,after)=>({title,reply,after})

const introductions={
  zig:['vinyl','Bea works at Second Spin. We trade music all the time.'],
  vinyl:['nate','Nate does sound over on Factory Row. You’d get along.'],
  nate:['ren','You know Ren? We’ve done a few gigs together.'],
  ren:['mila','Mila did my last flyer. I think you’d like her stuff.'],
  mila:['ellis','Ellis works the door down here. Friend of mine.'],
  ellis:['ara','Ara does the lights over at the station.'],
  ara:['solis','Solis knows all the little venues around here.'],
  solis:['zig','Zig takes photos at a lot of the local shows.']
}
export function introduction(people){
  for(const from of people){
    if(!Object.hasOwn(introductions,from))continue
    const [to,line]=introductions[from]
    if(!people.includes(to))return {from,to,line}
  }
  return null
}
export const neighbors={
  zig:{
    role:'Photographer',color:'#ff98cf',gesture:'wave',move:'disco',
    invites:[
      ['Got a print of those two singing. You’d like it.','The shot of the decks came out great.'],
      ['You got any room left on that wall?','Found a little photo zine at the shop.']
    ],
    text:'Good seeing you. I’ll send you a few shots.',
    back:['Hey, I’m still sorting photos.','I’m taking a break. Come hang.','Hey, there you are.'],
    scenes:[
      beat('Hey, I’m going through last night’s photos.',
        say('Any good crowd shots?','Yeah, two friends singing at the top of their lungs.',
          'What were those two singing?','An old disco song. They knew every word.'),
        say('Get any shots of the booth?','One good close-up of the DJ cueing a record.',
          'Do you shoot on film?','Sometimes. I save it for nights with decent light.')),
      beat(['I printed that shot of the two friends singing.','I got that shot of the decks printed.'],
        say('I’d hang that on my wall.','Mine’s almost full. I’ve started on the fridge.',
          'What’s your favorite photo?','My first gig. It’s blurry, but all my friends are in it.'),
        say('I keep all my photos on my phone.','Me too. I only print a few for my zine.',
          'What’s in your photo zine?','Mostly shots from shows around here.')),
      beat(['I’d put up a photo of myself, but I hate posing.','I need a photo of myself for the zine. I hate posing.'],
        say('I never know how to stand.','Me neither. I always end up crossing my arms.',
          'Who takes pictures of you?','Usually Bea. Half the time I don’t even notice.'),
        say('How about a shot on the bus?','I like that. The light’s good by the window.',
          'Ever try a self-portrait?','Once. You can see me running back to beat the timer.'))
    ],
    ends:[finish('Camera Shy','Want to play a few tracks outside? I’ll grab my camera.','Hey, I left the camera at home tonight.'),
      finish('Window Seat','Want to play a few tracks together on East Line?','Hey, I actually got a seat on the bus today.')]
  },
  vinyl:{
    role:'Record buyer',color:'#c4a4ff',gesture:'snap',move:'strut',
    invites:[
      ['Got some house records in today.','I’m out front if you feel like browsing.'],
      ['Found a vocal you might like.','Got a couple of instrumentals you’d like.']
    ],
    text:'Good meeting you. It’s Bea from Second Spin.',
    back:['Hey, take your time.','Still sorting that crate.','Hey, June just called me.'],
    scenes:[
      beat('Hey, looking for anything in particular?',
        say('Got any house records?','Yeah, mostly older stuff. Lots of piano.',
          'Any deep house?','A few Chicago records came in this morning.'),
        say('Just browsing.','That’s what I say before I buy five records.',
          'Do you DJ too?','A little. Mostly Sunday afternoons at the shop.')),
      beat(['I’m sorting some house records. You into vocals?','I’m going through a new crate. You into vocals?'],
        say('Yeah, I like a good hook.','Me too. I’ve been singing the same line all morning.',
          'What’s been on repeat?','An old soul record my sister gave me.'),
        say('I prefer instrumentals.','Makes sense. Leaves you room to mix.',
          'How often do you get new stuff?','Fridays. My sister June helps me sort it all.')),
      beat(['My sister June wants vocals for her Sunday set. Any ideas?','My sister June wants instrumentals for Sunday. Any ideas?'],
        say('A little disco.','June’s got a whole shelf of disco. She’d love that.',
          'Do you two ever play together?','Sometimes. We take turns picking records while we open up.'),
        say('Something mellow.','Yeah, a slow B-side and a cup of coffee.',
          'Where does June play?','Right in the shop. We move the crates out of the way.'))
    ],
    ends:[finish('For June','Want to play a few records outside the shop?','Hey, June just dropped off some more disco.'),
      finish('Side B Sundays','You’re welcome to play a few B-sides with me.','Hey, I’m on my second coffee already.')]
  },
  nate:{
    role:'Sound tech',color:'#70e4ff',gesture:'salute',move:'bassDip',
    invites:[
      ['Found a spot up front with a little more room.','I’m taking a break from the sound booth.'],
      ['Off work early. I’m by the canal.','You still out? I just finished work.']
    ],
    text:'It’s Nate. Good talking to you by the canal.',
    back:['Hey, good seeing you.','I’m on a break. Good timing.','Hey, you’re back.'],
    scenes:[
      beat('I do sound here. Where do you usually stand at shows?',
        say('Right up front.','You’d get along with my brother. He’s always at the rail.',
          'Where does it sound best?','I like the middle of the room, a little way back.'),
        say('Near the sound booth.','Come say hi next time. I’m usually back there.',
          'How’d you get into sound?','My brother had a band. I was the one with a mixer.')),
      beat(['My brother stays up front till closing. You stay late too?','I’m in the booth till closing. You staying late?'],
        say('I try to catch the last train.','I’ve missed it a few times packing up the gear.',
          'How do you get home so late?','One of the crew usually gives me a ride.'),
        say('I stay for the last track.','I like seeing who’s still dancing at the end.',
          'How late do you work?','Depends how fast we can get the gear packed up.')),
      beat(['Do you listen to music on the train home?','Still feel like listening to music after a show?'],
        say('Yeah, headphones on.','I do that on the train. Usually something quiet.',
          'What’s your go-to music for the ride?','Old soul records. My dad got me into them.'),
        say('I like a little quiet.','I get that. I’m usually done talking by then too.',
          'What do you do on nights off?','Cook something at home. It’s nice to eat sitting down.'))
    ],
    ends:[finish('Last Car','Got time for a quick set by the canal?','Hey, made the last train with a minute to spare.'),
      finish('One Word Each','If you want to play by the canal, I’ve got speakers.','Hey, I’ve got the night off. Feels good.')]
  },
  ren:{
    role:'Rival DJ',color:'#ff975c',gesture:'point',move:'upRock',
    invites:[
      ['I’ve got a pre-show ritual now.','A couple of my friends are coming tonight.'],
      ['I think I’ve picked my opener.','Got a minute to talk music?']
    ],
    text:'It’s Ren. Good to talk shop for a minute.',
    back:['Hey, just getting a little air.','I’m still picking out tunes.','Hey. Good timing.'],
    scenes:[
      beat('I’m on at midnight. You ever get nervous before a set?',
        say('Every time.','Yeah. I’m fine once I get through the first mix.',
          'What helps before you go on?','A walk around the block. That’s what I’m doing now.'),
        say('Only when my friends are there.','Mine stand right in front of me. Doesn’t help.',
          'Are your friends coming tonight?','Probably. They always say they’re staying in.')),
      beat(['I feel better with an opener picked out. Do you plan yours?','My friends keep guessing my opener. Do you plan yours?'],
        say('I always know my first track.','I do too. Then I change my mind on the way over.',
          'What’s your go-to opener?','Something with a long intro. Buys me a minute.'),
        say('I wait to hear the room.','Smart. The DJ before me played my opener once.',
          'Do you keep a backup opener?','Always. I like a record with two good sides.')),
      beat(['Got my opener picked for the radio. You listen to late shows?','I miss seeing the crowd when I do radio. You ever tune in?'],
        say('Yeah, on the way home.','That’s my favorite time to listen too. Empty roads, good tunes.',
          'Do you take requests?','Yeah. Someone asked for my own track once. Made my week.'),
        say('I usually catch the replay.','I skip right over the parts where I’m talking.',
          'You still get mic nerves?','A little. I picture one friend listening. That helps.'))
    ],
    ends:[finish('Midnight Forecast','Want to trade a few tracks on Factory Row?','Hey, I’ve got a new opener I’m excited about.'),
      finish('Open Channel','I’m up for a street set whenever you are.','Hey, I’ve been catching up on old mixes.')]
  },
  mila:{
    role:'Flyer artist',color:'#ffd975',gesture:'trace',move:'liquid',
    invites:[
      ['I saved you a copy of my latest flyer.','I’ve got a photo of the new design.'],
      ['I’m drawing down by the water.','I’m taking a break from the laptop.']
    ],
    text:'Hey, it’s Mila. Glad we got to talk.',
    back:['Hey, good to see you.','I’m just sketching.','I’ve got a few minutes before my bus.'],
    scenes:[
      beat('I make flyers. Do you still pick them up at shows?',
        say('Yeah, I stick them on my wall.','Oh, nice. I always wonder where they end up.',
          'How long does a flyer take?','A couple hours. Longer if I have to fit twelve names on it.'),
        say('I just take a picture.','Good call. The ones in my bag always get crushed.',
          'Do you save your own designs?','Yeah, I keep one of each in a shoebox.')),
      beat(['Do you like hand-drawn flyers for your wall?','When you take a photo of a flyer, is it for the art?'],
        say('Yeah, I love a good sketch.','I do most of mine down here by the water.',
          'What are you working on now?','A poster for a show at the beach. Still picking colors.'),
        say('I’m more into the lettering.','I can spend an hour getting one letter right.',
          'Do you draw the letters too?','Sometimes. Depends on how soon they need it.')),
      beat(['I was sketching on the bus and missed my stop. You ride much?','I draw letters on the bus home. You take the bus too?'],
        say('Yeah, I like the ride along the coast.','That’s my route. I always sit on the ocean side.',
          'Do you draw the view?','All the time. I’ve got a whole page of sunsets.'),
        say('Only when it’s too far to walk.','I get off a stop early sometimes. I like the walk.',
          'Where do you get off?','By the radio station. There’s a path down to the beach.'))
    ],
    ends:[finish('Scenic Route','Want to play something by the beach? I made a flyer.','Hey, the water looked amazing on the ride over.'),
      finish('One More Stop','I made a flyer in case you feel like playing here.','Hey, I walked the whole way here today.')]
  },
  ellis:{
    role:'Door host',color:'#ff9c81',gesture:'salute',move:'skate',
    invites:[
      ['I’ve got a minute if you want company.','I’m out front if you’re around.'],
      ['It’s still pretty quiet out here.','The dance floor’s starting to fill up.']
    ],
    text:'Ellis here. Say hi next time you’re by the door.',
    back:['Hey, good seeing you again.','It’s nice to get off my feet for a bit.','I’m getting hungry just talking about food.'],
    scenes:[
      beat('Hey, you meeting anyone tonight?',
        say('Just me tonight.','Nice. I go out solo a lot when I’m off work.',
          'Do you run into friends a lot?','These days, yeah. I’ve met a lot of people working the door.'),
        say('A couple of friends.','You can wait here with me if you want.',
          'You work the door here?','Most weekends. I know half the neighborhood by now.')),
      beat(['When you go out solo, do you get there early?','Do you and your friends get to shows early?'],
        say('Yeah, I like hearing the opener.','Me too. I’ve found some great DJs that way.',
          'Can you hear much from the door?','Mostly bass. I sneak inside when I get a break.'),
        say('Nah, I like a full dance floor.','It’s easier to start dancing when everyone’s already moving.',
          'Do you get to dance much?','Sometimes. I keep a spare shirt behind the door.')),
      beat(['I worked the early shift tonight. You ever get food after a gig?','It’s still packed in there. You ever get food after a gig?'],
        say('Always. Usually tacos.','There’s a good stand right around the corner.',
          'What’s your usual taco order?','Two fish tacos. Extra lime.'),
        say('I go straight home.','Fair. I’ve had cereal for dinner a few times.',
          'What time do you get off?','Usually around two. Depends how many coats are left.'))
    ],
    ends:[finish('Come As You Are','If you feel like playing outside, I’ll get a few people together.','Hey, I’m off the clock for once.'),
      finish('Plus One','Got a spot outside for a quick set if you’re up for it.','Hey, my friend’s coming out tonight too.')]
  },
  ara:{
    role:'Visual artist',color:'#adbeff',gesture:'float',move:'tut',
    invites:[
      ['I’m trying out some softer lights.','Got some new colors to try.'],
      ['I’m testing a slow fade tonight.','Got the lights in time with the drums.']
    ],
    text:'Hey, it’s Ara. Good talking lights with you.',
    back:['Hey, I’m between cues.','Hey, nice to see you.','I’m still playing with colors.'],
    scenes:[
      beat('I do the lights here. You like a dark dance floor?',
        say('Yeah, I like to disappear a bit.','Same. A little blue light is plenty for me.',
          'Do you ever go completely dark?','For a beat or two, just before the bass comes back.'),
        say('I like seeing everyone’s faces.','I love when the lights come up and everyone grins.',
          'Can you see people from the booth?','Mostly the front row. I can tell who knows the song.')),
      beat(['I’m trying a dim blue light. How fast should it move?','I’m trying brighter colors. How fast should the lights move?'],
        say('Slow fades look good.','Yeah, especially over a long blend.',
          'Do you plan the whole show?','Only a few cues. I like following the DJ.'),
        say('Right with the drums.','I like flashing the lights on the snare.',
          'Do you time the lights by hand?','Yeah. I tap along until I’ve got the rhythm.')),
      beat(['I’ve got a slow fade going. What color would you start with?','I’m picking a color for the drum hits. What would you use?'],
        say('Neon green.','That looks good against purple.',
          'What color’s your room?','Plain white. I get enough color at work.'),
        say('Warm orange.','Like the bars on my dad’s old stereo. I loved those.',
          'Did your dad get you into lights?','Kind of. I used to watch the lights on his stereo for hours.'))
    ],
    ends:[finish('Green Rabbit','Want to play a set at the station? I can do lights.','Hey, I’m giving the green lights a rest tonight.'),
      finish('Six Bars','I’ve got lights set up if you feel like playing.','Hey, I’ve been using that orange a lot lately.')]
  },
  solis:{
    role:'Local guide',color:'#b1f586',gesture:'wave',move:'heelToe',
    invites:[
      ['I’m by the station if you’re passing through.','Nice night for another walk.'],
      ['I’ve got a new mix for the ride home.','Taking a quiet break by the station.']
    ],
    text:'Hey, it’s Solis. See you around the station.',
    back:['Oh hey, you’re still around.','Hey, nice night for a walk.','Hey, still got a few minutes.'],
    scenes:[
      beat('You waiting for the train too?',
        say('Yeah. Did I just miss it?','Just barely. Another one’s coming in a few minutes.',
          'You live around here?','A couple stops away. I come here for the little clubs.'),
        say('No, just out for a walk.','It’s nice out. I took the long way here.',
          'Any good walks nearby?','I like the path that runs along the tracks.')),
      beat(['Do you listen to music on the train?','Do you listen to music when you walk?'],
        say('Usually a long mix.','Same. I save a few for the trip home.',
          'What’s on your playlist?','A lot of live sets. I like hearing the crowd.'),
        say('I like a little quiet.','Especially after a long night out. I get that.',
          'You get tired of music too?','Sometimes. I leave the headphones at home on Sundays.')),
      beat(['I put on a mix and missed my stop. How long’s your ride home?','Left my headphones at home today. How long’s your ride?'],
        say('Just a few minutes.','Same. Seven minutes if I catch the express.',
          'Where do you get off?','East Line. I like the noodle place by the station.'),
        say('A while. I take the scenic route.','I like going past the clubs. Great people watching.',
          'Any favorite spots?','There’s a tiny bar down on East Line with a great sound system.'))
    ],
    ends:[finish('Seven Minutes','We’ve got time for a quick set by the station if you want.','Hey, the express is running on time for once.'),
      finish('Triangle Club','Want to play by the station? I know a good spot.','Hey, I took the long way here again.')]
  }
}

// Once you know someone, a quick question is still available. These
// exchanges rotate with the night and never create tasks or save entries.
const regularChats={
  zig:[
    [null,'What’s up tonight?','Just came out to dance for once.'],
    ['Finally got my film back.','Any good shots?','A few. There’s a nice one of Bea laughing.'],
    ['I’m trying out an old lens.','Where’d you get it?','Yard sale. It came in a sock.']
  ],
  vinyl:[
    [null,'Busy at the shop?','Pretty quiet. I got through a whole crate.'],
    ['I bought the same record twice.','Keeping both?','Nah, I’ll give one to June.'],
    ['Just finished a long shift.','What’s the plan now?','Food first. Then maybe a set at Velvet Room.']
  ],
  nate:[
    [null,'How’s work been?','Good. Got to do sound for a live band last week.'],
    ['Finally got my old speakers working.','What was wrong with them?','Loose wire. Took me an hour to find it.'],
    ['I’m grabbing food in a bit.','What’s good around here?','There’s a little sandwich place by the canal.']
  ],
  ren:[
    [null,'What are you listening to lately?','A lot of garage. I love those drums.'],
    ['I’ve been digging through my old records.','Find anything good?','The first record I ever played out. Still skips.'],
    ['Got the night off.','Going out?','Maybe. It’s nice to be on the other side of the booth.']
  ],
  mila:[
    [null,'Got any new sketches?','A few. I’m getting pretty good at palm trees.'],
    ['I’m waiting for the ink to dry.','What did you draw?','The food trucks by the beach.'],
    ['I’ve got paint on my shoes again.','What are you painting?','My kitchen. I finally picked a color.']
  ],
  ellis:[
    [null,'Where do you hang out after work?','Usually the beach, if it’s still warm.'],
    ['Busy night at the door.','Anyone I’d know?','Mila stopped by with some new flyers.'],
    ['I’m breaking in some new shoes.','How’s that going?','Ask me again after six hours on my feet.']
  ],
  ara:[
    [null,'How’s the light rig?','Good. We finally replaced the flickery one.'],
    ['I’ve been learning to mix.','How’s it going?','I keep playing the same two songs. I like them together.'],
    ['Hey, I’m just getting some air.','Long shift?','A bit. We’ve been setting up since lunch.']
  ],
  solis:[
    [null,'Anywhere good to eat nearby?','I like the dumplings across from the station.'],
    ['I’ve been walking everywhere lately.','Even after a late show?','If I’ve got company, yeah.'],
    ['I found a tiny venue near here.','What do they play?','Jazz on Thursdays. I went for the drummer.']
  ]
}
export function catchUp(key,ending,nightsSince){
  const topics=regularChats[key]
  const [hello,ask,aside]=topics[(nightsSince-1)%topics.length]
  return {line:hello??ending.after,ask,aside}
}
