// Each reply advances the story. The next conversation picks up the thread
// the player chose. Optional questions are personal and never gate a gig.
const beat=(prompt,a,b,ask,aside)=>({prompt,replies:[a,b],ask,aside})
const finish=(title,reply,after)=>({title,reply,after})
// One introduction on the phone at a time. Walk the loop from any starting
// contact and skip anyone the player has already met through other routes.
const introductions={
  zig:['vinyl','Bea found something in an old record sleeve. Go ask her.'],
  vinyl:['nate','Nate fixes our speakers for store credit. Take him a coffee.'],
  nate:['ren','Ren’s got the midnight slot. Tell him I fixed that red light.'],
  ren:['mila','Mila draws all my covers on the bus. You two should talk.'],
  mila:['ellis','Ellis saved me a spot at my first gig. Best door in town.'],
  ellis:['ara','See the lights over the station? That’s Ara up there.'],
  ara:['solis','Solis knows a band that plays between trains. Catch them.'],
  solis:['zig','Zig still has the photo from our first gig. Ask to see it.']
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
      ['I’ve got that father and son print. Come see.','Your photo’s back from the lab. Got a minute?'],
      ['Bring that silver pen. We’ve got one space left.','Guess how many copies of our zine are left.']
    ],
    text:'It’s Zig. When I send you a picture at 4 AM, you can absolutely wait till morning to answer.',
    scenes:[
      beat('One shot left on this roll. You at the decks, or the kid in the back dancing with his dad?',
        ['Get the two of them.','His dad just tried the same spin. I got both of them laughing.'],
        ['Catch my good side.','You mean the side with the headphones? Hold still. Actually, don’t.'],
        'Why do you still shoot film?','My grandma gave me this camera. She used to take exactly one photo at every birthday. Nobody had time to pose.'),
      beat(['The dad came by for a print. He asked if we could do a little show of dance floor photos.','That blurry shot of you came out great. The record shop wants a whole wall like it.'],
        ['Let people write on the prints.','I’ve got a silver pen. I’ll ask everyone what song was playing.'],
        ['Make a little photo zine.','Folded, stapled, smells like the copy shop. I can do that.'],
        'Will you put yourself in it?','I hate being in front of the camera. Could you take one while I’m busy with something else?'),
      beat(['We filled the wall. Someone even wrote “Dad’s first proper night out since 1998.” Who gets the last frame?','I printed fifty little books. They’re gone. One picture still needs a home. Who do we put on the flyer?'],
        ['You, behind the camera.','Okay. But I get to use the one where I’m laughing.'],
        ['Us, on the night bus home.','That window reflection with both our faces in it. That’s the one.'],
        'What’s on the next roll?','Every person who sets up before doors. The person who tapes down the cables deserves a cover.')
    ],
    ends:[finish('Camera Shy','You got me into my own show. Look for my print by the shop.','I saw my face on that wall again today. I’m starting to like it.'),finish('Window Seat','Our bus photo’s up. Want to trade records at a B2B?','We missed the last bus getting that photo. Still worth the walk.')]
  },
  vinyl:{
    role:'Record buyer',color:'#c4a4ff',gesture:'snap',move:'strut',
    invites:[
      ['Someone recognized those horns. Fancy a coffee?','I tried humming it at the café. You were right.'],
      ['June’s at the shop with a crate. Come dig.','We found the whole dozen. Can you open with me?']
    ],
    text:'Bea from Second Spin. I’m putting your finds under the counter so nobody grabs them.',
    scenes:[
      beat('There’s a train ticket inside this sleeve. “For June” on the back. Want to hear what somebody sent her?',
        ['Start with the A-side.','That brass intro! Whoever June was, somebody wanted her on her feet.'],
        ['Flip it. The B-side knows.','Hear that humming before the piano? Sounds like somebody recorded it at home.'],
        'Do you keep the things you find?','I’ve got a biscuit tin full of lists and receipts. If I find the owner, I put it all back.'),
      beat(['I played those horns in the shop. The woman who runs the café came running. She’s June.','I hummed that tune at the café. June finished it. She works right next door.'],
        ['Hand her the record.','She put it in her bag, then came straight back. She wants to play it for everyone.'],
        ['Ask her to tell the story.','Her sister sent her a song every month when she moved away. She wants us to play them.'],
        'Does her sister still send music?','They live upstairs from each other now. Every Sunday morning the ceiling starts shaking.'),
      beat(['June’s bringing a crate to the shop. She wants us to pick the first dance.','June found all twelve records. We’ve got an hour on the shop decks. How do we open?'],
        ['Start with those horns.','The second it hits, June will pull half the shop onto the floor.'],
        ['Let the room hear the humming.','I’ll keep my hands off the fader until the piano comes in.'],
        'Can I read the ticket?','She gave it to me. On the other side, in tiny writing, it says “You can always come home.”')
    ],
    ends:[finish('For June','June picked the name. We’ve got a window poster and a pair of decks.','June’s got a whole dance for those horns now. You should see it.'),finish('Side B Sundays','I made us a Sunday show poster. Come play the second half with me.','I caught the café humming along. Even the espresso machine was in key.')]
  },
  nate:{
    role:'Sound tech',color:'#70e4ff',gesture:'salute',move:'bassDip',
    invites:[
      ['Those coins came in handy. Ready for a soundcheck?','I called the band on that set list. They picked up.'],
      ['Still hearing that echo from the bridge? Me too.','Grab a cushion. The steps are filling up again.']
    ],
    text:'Nate here. If you pass the canal and hear a kick drum, come say hi. That’s my bench.',
    scenes:[
      beat('Found this little speaker at the flea market. Something rattles every time the bass hits. Any bets?',
        ['There’s a coin in there.','Two coins. I owe you half a coffee.'],
        ['Someone hid a message.','Look at that. A folded set list behind the grille.'],
        'Who taught you to fix things?','My brother. He’d give me a box of parts and say “We need a radio by dinner.” We ate late a lot.'),
      beat(['The coins paid for a new cable. The little speaker works. Want to try it somewhere?','I tracked down the band on the set list. They want to hear the old speaker again. Where do we set up?'],
        ['Under the railway bridge.','We can leave a gap for the train and let it play the fill.'],
        ['By the canal steps.','Perfect. You can sit on the warm stone and feel the kick in your shoes.'],
        'Why one tiny speaker?','Every club in town has a fancy rig. I like a party that fits in a backpack.'),
      beat(['The whole bridge sang back at us. The train driver even waved. We need one sound to close on.','People brought cushions to the steps. Nobody wants to go home. Pick the last sound.'],
        ['Record the passing train.','My brother used to take that train. I can tell which car has the bad wheel.'],
        ['Pass the mic around.','Everyone gets one word. I’ll cut it into a little chant.'],
        'Who got the best seat?','My brother showed up early and sat right by the speaker. Didn’t touch a single cable.')
    ],
    ends:[finish('Last Car','That train got us a poster at Moonwax. I can help with sound at your next gig.','I still count the wheels coming over the bridge. You got me doing that.'),finish('One Word Each','I put everybody’s words on a flyer. Mine was “again.”','Someone asked me for a copy of that chant. I gave them the whole recording.')]
  },
  ren:{
    role:'Rival DJ',color:'#ff975c',gesture:'point',move:'upRock',
    invites:[
      ['That trick with the red light worked. Got a mic?','You were right about the quiet intro. Free at midnight?'],
      ['Where did you even find that record? Call me.','Our request line lit up. You’ll love who called.']
    ],
    text:'Ren. If you hear a dodgy blend on the radio tonight, I was never there.',
    scenes:[
      beat('I’ve got a live radio slot at midnight. I can play for a thousand people. That little red light gets me every time.',
        ['Pretend it’s just us here.','All right. Pass me that record and tell me when to stop talking.'],
        ['Open with the one that scares you.','The one with no drums for a minute? You really do want my slot.'],
        'What happened last time?','I read the weather off a takeaway menu. “A chance of dumplings after midnight.” They still play the clip.'),
      beat(['I pictured you leaning on the mixer. Forgot about the light for the whole hour. Now they want a second voice.','Nobody talked over that quiet intro. The station wants another show, this time with a cohost.'],
        ['We could trade tracks blind.','No peeking at the sleeves. I can already hear you laughing at my picks.'],
        ['Let listeners send the first track.','You’re putting my fate in the hands of a night bus driver. I like it.'],
        'When did you start doing radio?','My mum worked nights. When I was sixteen I’d take the graveyard shift so she could hear me on the way home.'),
      beat(['Your mystery pick was my mum’s favorite song. I almost forgot to bring in the next one. We need a sign-off.','A night bus driver actually called in. He’s listening with six passengers. How do we sign off?'],
        ['Give them a weather report.','Clear skies, light percussion, a chance of dumplings.'],
        ['Leave the decks running for them.','Hand me the sleeve. I’ll write down exactly where you come in.'],
        'Did your mum hear us?','She texted “less talking” and then asked for a recording. That’s a rave review.')
    ],
    ends:[finish('Midnight Forecast','The station put our names on the bill. Take the next handoff with me?','A listener dropped off dumplings. I saved you the last two.'),finish('Open Channel','No sign-off, just two names on a poster. Let’s play a B2B.','The bus driver took the long way round to hear the last track.')]
  },
  mila:{
    role:'Flyer artist',color:'#ffd975',gesture:'trace',move:'liquid',
    invites:[
      ['That pink streak? The bus driver knew exactly where it was.','The guy with the flowers found me. Come see.'],
      ['Those little tickets got people on the bus. Ride with me?','Our wall’s up. Want to sign it with me?']
    ],
    text:'It’s Mila. If you find a blue pen by the bus stop it’s probably mine. I lose one every week.',
    scenes:[
      beat('I drew the whole ride home on the back of a flyer. There’s a blank bit at the bottom. What would you put there?',
        ['The view out the window.','All those little shop signs smeared into one pink line. I can do that.'],
        ['The people asleep in the back.','One guy has a bouquet in his lap. I’ll give every flower a face.'],
        'Why sketch on the bus?','It’s the only half hour of the day when nobody can ask me to make a logo bigger.'),
      beat(['The driver recognized every shop in my drawing, even the ones I turned into pink streaks.','The guy with the flowers found my sketch. He gave me a daisy.'],
        ['Print it on a bus ticket.','Tiny enough to slip into a pocket. I’ll put the time of your set on the back.'],
        ['Go big. Cover a whole wall.','I know a spot by the radio station where the sun hits just right.'],
        'Did you draw me in there?','Look by the exit. Little pair of headphones. You were tapping your foot in your sleep.'),
      beat(['We handed out the little tickets. People came down here just to see the route. What should I call it?','I finished the wall. Kids are tracing the bus route with their fingers. It needs a name.'],
        ['The Scenic Route.','I’ll put a tiny arrow pointing to the long way home.'],
        ['One More Stop.','Like when a track’s too good to get off the bus.'],
        'Are you keeping the original?','You can have it. There’s a shopping list on the back, so now you know what I eat for breakfast.')
    ],
    ends:[finish('Scenic Route','That sketch is up by Swell FM. I’d love to draw for your next show.','I’ve started sketching the ride in the other direction. It looks like a different city.'),finish('One More Stop','Your name looks good on a flyer. Let me do the next one too.','I missed my stop last night. Had your set in my headphones.')]
  },
  ellis:{
    role:'Door host',color:'#ff9c81',gesture:'salute',move:'skate',
    invites:[
      ['Our new friend’s got a job here. Come say hi.','People are asking about that dance outside. You in?'],
      ['Two names on one request slip. Come see who.','I owe you one dance. And possibly a shoelace.']
    ],
    text:'Ellis here. If you’re coming by alone, find me at the door. I’ll introduce you around.',
    scenes:[
      beat('See that person pretending to check their phone? Third time they’ve walked past the door. I did that my first night.',
        ['Walk in with them.','We made it as far as the coat check. They already know the person working there.'],
        ['Get a little dance going out here.','That did it. They taught me a step I absolutely cannot do.'],
        'Who brought you in?','Nobody. The door guy just held out half a sandwich and asked if I could watch his bag. I never really left.'),
      beat(['Our new friend works the coat check now. We’re thinking of starting something for people who turn up alone.','That little dance outside turned into a whole thing. We’re planning another one for people who come alone.'],
        ['Give everyone a song to request.','I’ll bring a stubby pencil and a stack of those little drink mats.'],
        ['Pair people up to teach each other a move.','Good. Maybe someone can finally explain that sideways shuffle.'],
        'Do you ever get a night off?','Tuesday. I go to the place next door and let somebody else remember all the names.'),
      beat(['Forty song requests, and two strangers picked the same track. They want to make this a regular night.','I learned the shuffle. Lost a shoelace and made two friends. What should we call the night?'],
        ['Come As You Are.','I’ll write it on the door in the biggest letters I can find.'],
        ['Plus One. Everyone gets one.','I’ll stand outside. First person through the door gets me.'],
        'What if I show up alone?','You’ve already got me. And I know exactly who wants to trade records with you.')
    ],
    ends:[finish('Come As You Are','Your name’s on the door with mine. I’ll work the line at your next gig.','Three people brought their parents. The parents are still dancing.'),finish('Plus One','We’ve got a poster. I left space for everyone to sign it on the way in.','I had to get a second pen for the poster. You started something.')]
  },
  ara:{
    role:'Visual artist',color:'#adbeff',gesture:'float',move:'tut',
    invites:[
      ['I need another pair of hands for that rabbit.','Bring a towel. They want the underwater trick again.'],
      ['We’ve got a sky full of stars. Pick one with me?','Can you meet me where we made the sun come up?']
    ],
    text:'Ara here. Send me a color when you’re stuck on a mix. I’ll send a shape back.',
    scenes:[
      beat('The projector’s stuck on one frame. I’ve got ten minutes to make it look intentional.',
        ['Put your hands in the beam.','Shadow puppets. I can do a rabbit and a very convincing crab.'],
        ['Shine it through my water bottle.','Look at the ceiling. We just flooded the whole station.'],
        'Is this your first projector?','Third. The first one only showed green. I told people it was a forest piece.'),
      beat(['People keep asking about the giant rabbit. I’ve been invited back to do a whole shadow show.','The station wants that underwater ceiling back. I’ve got six bottles and a very wet bag.'],
        ['Let the crowd control it.','I can point a camera at the wall. Every hand that goes up adds a star.'],
        ['Give it a slow sunrise.','I’ll save the warm colors until the last train pulls in.'],
        'Do you see colors when you listen?','Mostly I see my dad’s old car stereo. Those six orange bars are still my favorite light show.'),
      beat(['We ran out of sky for all those stars. I want to turn one of them into a little sign for us.','The sun came up over the platform just as the train doors opened. Let’s make a sign for the next show.'],
        ['Draw a tiny green rabbit.','Same green as my first projector. Those ears will look great on the platform.'],
        ['Use six orange bars.','Just like Dad’s old stereo. Give me a second. I want to get the shade right.'],
        'Can I help set up next time?','Absolutely. Take the end of this sheet and walk backwards until you run out of room.')
    ],
    ends:[finish('Green Rabbit','Our green rabbit is up. Give me a shout if you need lights at your gig.','Somebody put a little paper carrot under our sign.'),finish('Six Bars','The sign looks just like the dashboard. I can bring those colors to your next show.','Dad saw the lights on his way home. He sent a photo from inside the car.')]
  },
  solis:{
    role:'Local guide',color:'#b1f586',gesture:'wave',move:'heelToe',
    invites:[
      ['You won’t believe what happened to the spoon.','The sisters brought bigger bells. Come down here.'],
      ['The band wants that same downbeat again. Free tonight?','That last hit you caught? The drummer wants a word.']
    ],
    text:'Solis. I know a shortcut from every venue to the station. A few of them are even shorter.',
    scenes:[
      beat('Seven minutes between trains. Enough time for one song from a band you’ve never heard of. Want in?',
        ['Take me to the loud one.','Follow the snare. The drummer plays with one stick and a wooden spoon.'],
        ['Who’s playing the quiet room?','Two sisters, one bass and a suitcase full of tiny bells.'],
        'How do you find these places?','My first job was delivering noodles. Whenever a door opened onto a rehearsal I’d ask when the show was.'),
      beat(['The drummer snapped the spoon. We’ve got a benefit show to buy the band some cutlery.','The sisters with the bells want to play somewhere bigger. I told them I know a DJ.'],
        ['I’ll play before the band.','Give them a steady groove and I’ll bring them in through the crowd.'],
        ['I’ll take the last tune.','Listen for the little double hit. That’s the last bar, then it’s yours.'],
        'Did you ever play in a band?','I played triangle for two weeks. I still keep it by the door in case they call.'),
      beat(['The band walked in right on your downbeat. They want us back. We need a name for the night.','You caught the last hit. Even the drummer turned around to see who did it. Name our next show?'],
        ['Seven Minutes.','A whole show in the time it takes to change trains.'],
        ['Bring Your Own Triangle.','Finally. I’m going to need a new shirt.'],
        'Do we still have time for the train?','It left a minute ago. Good news is we’ve got time for another song.')
    ],
    ends:[finish('Seven Minutes','The platform has our show poster. I’ll bring the neighborhood to your next gig.','They’re playing our set between trains. We came in six seconds early.'),finish('Triangle Club','Our little triangle is on the flyer. Want me to round up a crowd for you?','The band called. I’m back on triangle. Two notes and a solo.')]
  }
}
