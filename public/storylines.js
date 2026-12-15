// Each room has two paid return dates. The first answer changes the setup
// for the finale. The closing answer determines the personal keepsake.
const stat=(stat,target)=>({stat,target})
const move=key=>({key})
const route=(short,say,goal,reply)=>({short,say,goal,reply})
export const chapters=[
  {
    person:'mila',title:'The empty chair',thing:'A folded place card',
    opening:'My sister always saves me a chair in the back. We both want to dance, but neither of us wants to go first. Can we try something when you’re back?',
    scene:['Just one table','Two left feet'],
    choices:[
      [
        route('Table for two','I’ll let the rhythm settle. Come in when you’re ready.',stat(2,68),'I made it halfway through my drink before I noticed we were dancing. She left her bag on that chair.'),
        route('Start a circle','Bring your friends. I’ll keep half the room dancing for 16 beats.',move('lift'),'All those people moving at once and somehow there was a little circle just for us. We didn’t sit down once.')
      ],[
        route('The last slow dance','I’ll play the last one for her. Let’s earn another date.',stat('pass'),'She’s coming back next week. This time she’s saving two spots by the speakers.'),
        route('A step to teach','Show us her step in the break. We’ll all try it when the bass comes back.',move('release'),'She taught the whole bar her ridiculous little heel turn. Even Jo did it on the way to the register.')
      ]
    ],
    turn:'She says she’ll bring our cousins next time if I don’t spoil the surprise. What’s the plan?',
    close:['I’m keeping that first chair empty.','We’re calling it the Velvet Circle now.'],
    sign:['Saved you a spot','Heel turn club'],color:'#ff9bae'
  },
  {
    person:'zig',title:'One minute of sky',thing:'A strip of negatives',
    opening:'Bought a camera at the flea market. The battery lasts a minute. I get one shot of you against that skyline. What am I waiting for?',
    scene:['Before the sun goes','The rooftop screening'],
    choices:[
      [
        route('Follow the horizon','Start wide. I’ll build toward the last orange strip of sky.',stat(0,71),'Got it. The sky went pink while the floor filled in. The camera died as soon as I hit stop.'),
        route('Shoot the singer','Find the person singing along. I’ll layer a second part under that voice.',move('layered'),'You can see one person recognize the hook, then everyone around them. I could watch it a hundred times.')
      ],[
        route('Single take','Let the film run while I keep one continuous groove.',stat(1,73),'We ran it on a bedsheet between two antennas. People were singing on both sides.'),
        route('Two songs, one cut','Cut the film when the new deck takes over. I’ll give you a long lead-in.',move('handoff'),'The last picture landed right as the first record disappeared. We had to run it twice.')
      ]
    ],
    turn:'Lux wants us to show it up here next time. I can borrow a projector if we figure out the edit.',
    close:['That strip of pink made the whole print.','We gave the singer a credit.'],
    sign:['One unbroken take','Cut on the change'],color:'#f48cda'
  },
  {
    person:'nate',title:'The blue cabinet',thing:'A torn speaker label',
    opening:'My brother built the first blue bass cabinet in this room. He’s coming back to hear the new rig. Help me pick something to show him?',
    scene:['Middle of the floor','His favorite test'],
    choices:[
      [
        route('Find the pocket','I’ll play something steady. Walk the room together.',stat(2,73),'We took one lap. He stopped dead in the middle and started doing that old two-step.'),
        route('Trade the weight','I’ll leave the kick up and trade the bass lines inside a blend.',move('bass'),'He felt that swap and turned around to see which cabinet it came from. You should have seen him grin.')
      ],[
        route('Follow his hands','I’ll keep the mix flowing. Watch him count the bars.',stat(1,76),'For the first time in years I saw his hands keeping time instead of reaching for a knob.'),
        route('Let the room answer','Give him a moment with the low end gone. Then I’ll bring it back.',move('release'),'He knew the exact beat it would come back. Jumped high enough to lose his hat.')
      ]
    ],
    turn:'He kept the old maker’s label. Says you can have it if we do one last listening test.',
    close:['Meet us in the middle next time.','He calls you the third cabinet.'],
    sign:['Counted by hand','Signed in bass'],color:'#5ef1e6'
  },
  {
    person:'vinyl',title:'Salt on side B',thing:'An old record sleeve',
    opening:'Found a sleeve full of sand behind the counter. The notes say “play the quiet side first.” I know who wrote it. Want to give this beach an old tradition back?',
    scene:['The quiet side','A needle at sunset'],
    choices:[
      [
        route('Start at the water','Let’s build slowly. I’ll leave the first part light.',stat(0,72),'There used to be a line of people dancing right along the water. Tonight I saw it again.'),
        route('An open window','I’ll leave room to hear the waves before the beat comes back.',move('release'),'In that little gap I heard somebody call out the old DJ’s name. Thought I was the only one who remembered.')
      ],[
        route('Give it a label','Put the shop’s name on it. I’ll make sure Sol wants us back.',stat('pass'),'I found the original stamp. It’s crooked on every copy, just like it used to be.'),
        route('Pass it down','Invite the new diggers. I’ll let them hear one record become the next.',move('handoff'),'A kid at the rail asked how you got from one tune to the other. I put both sleeves in their hands.')
      ]
    ],
    turn:'I’ve got room for a shelf of local records. We can open it with a beach night. What’s our first move?',
    close:['The waterline is our dance floor.','I wrote the old DJ’s name on the back.'],
    sign:['First pressing','From hand to hand'],color:'#ffca78'
  },
  {
    person:'ren',title:'No finish line',thing:'A ribbon from the park',
    opening:'The runners finish at noon. Half the crowd wants a fast beat, half just wants to sway. I bet we can get them moving to the same record.',
    scene:['After the race','Pick a side'],
    choices:[
      [
        route('Two ways to count','I’ll hold the pulse. You show them how to move at half time.',stat(2,75),'I got a whole row stepping on every other kick while the runners bounced on all four. Same tune, two dances.'),
        route('Start a relay','Pick a side of the lawn. I’ll get half the floor moving for 16 beats.',move('lift'),'I looked over at the finish line. Even the people holding the tape were dancing.')
      ],[
        route('Leave the score out','I’ll shape the energy. You teach me that slow step.',stat(0,77),'I’m keeping the running shoes at home next week. You’re actually pretty good at the slow stuff.'),
        route('Change lanes','I’ll change the low end inside the blend. Switch the dancers when it lands.',move('bass'),'We swapped the whole front row on that bass change. You win this round.')
      ]
    ],
    turn:'They invited us back with a ribbon for the winner. Didn’t tell us what the contest was. We could make one up.',
    close:['Two counts, one park.','That finish tape is staying up.'],
    sign:['Shared first place','Won by a beat'],color:'#a6ed7a'
  },
  {
    person:'solis',title:'The last train',thing:'A punched ticket',
    opening:'The night shift gets here just before the last train. Some of us only get two records before we have to run. Will you make them count?',
    scene:['Clocking out','End of the line'],
    choices:[
      [
        route('Straight to the drums','I’ll keep the percussion changing. Come through the side door.',stat(3,71),'One of the crew still had his work gloves on when he started dancing. I’ve never seen him get here so fast.'),
        route('Carry the beat','I’ll switch records inside a long blend. You won’t miss a step.',move('handoff'),'I knew the first record and the last. For a while it felt like something entirely different was playing.')
      ],[
        route('A smooth ride','Let the last stretch run clean. We’ll catch the train together.',stat(1,79),'Made the train with two minutes to spare. The whole carriage was tapping the rhythm on the windows.'),
        route('Platform chorus','I’ll stack a hook over the drums. Give them something to sing on the train.',move('layered'),'We sang it all the way home. A stranger asked what station the song was on.')
      ]
    ],
    turn:'Kit is keeping the doors open a little later for us. We promised to leave together this time. What should we take home?',
    close:['The gloves are hanging by the door.','I’m still looking for that third record.'],
    sign:['Two minutes early','The night shift choir'],color:'#ff9859'
  },
  {
    person:'ara',title:'Light in the canyon',thing:'A transparent color study',
    opening:'I painted a strip of stars for the Bowl. It only works if the crowd looks up together. I’m saving the switch for you.',
    scene:['The first star','A sky of our own'],
    choices:[
      [
        route('A slow reveal','Let the stars come out a few at a time. I’ll shape the climb.',stat(0,77),'The first light went on and a pair of hands went up. By the end it looked like the sky was holding us.'),
        route('Make a constellation','Light one star for the voice and the rest when I layer in another stem.',move('layered'),'That second part came in and I finally got to turn the whole strip on. Someone drew the shape of it in the air.')
      ],[
        route('Leave it glowing','I’ll keep the groove steady and give everyone time to see it.',stat(2,81),'After the last track a couple stayed under the stars to take a picture. I left the lights up for them.'),
        route('Hide the moon','Take the lights down in the break. Let’s light the canyon on the return.',move('release'),'For a second all I could see was the real sky. Then the whole canyon came back in color.')
      ]
    ],
    turn:'Nico said we can leave the stars up for one more show. I want to sign the last panel with both our names.',
    close:['I kept the very first star for you.','I put the hand-drawn constellation in the corner.'],
    sign:['Stay for the light','New moon'],color:'#a598ff'
  },
  {
    person:'ellis',title:'After the headliner',thing:'A backstage pass',
    opening:'I’ve worked the gate for seven summers. I’ve never been inside when the last song starts. They gave me one night off. Tell me where I should stand.',
    scene:['Through the gate','The names on the back'],
    choices:[
      [
        route('The front rail','Right up front. I’ll save a real finish for you.',stat(0,81),'From up there I could see the whole crowd turn when the song changed. I forgot what time it was.'),
        route('In the thick of it','Come to the middle. I’ll leave a break big enough to hear everyone.',move('release'),'I heard people counting it back in from every direction. I was one of them.')
      ],[
        route('One more summer','Read out the crew’s names. I’ll earn us an invite for next year.',stat('score',85),'We ran out of paper for the names. I put the last few on the back of my pass. Keep it.'),
        route('Hand over the night','Invite the opening DJ back. I’ll trade the low end to give them the last word.',move('bass'),'The opener was still shaking when we came off. Said nobody ever let them finish a festival before.')
      ]
    ],
    turn:'Rae wants an encore. Everyone gets thanked except the people who open the gates and play the first record. Can we do something about that?',
    close:['See you at the rail.','Save me a place in the middle.'],
    sign:['Crew list','First name on the bill'],color:'#f4ec57'
  }
]
