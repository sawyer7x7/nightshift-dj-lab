import {rooms} from './engine.js'
import {sideStage,location as gigLocation} from './side-stages.js'
// Original screen prints for the circuit, apartment walls and saved posters.
// The same artwork is redrawn at the right resolution for each surface.
export const inks=[
  ['#1c102e','#7c2543','#ffa668','#f58fb2','#ffe198'],
  ['#272369','#d34587','#ffa15c','#6decef','#ffdf89'],
  ['#0c1134','#3a1c83','#d144bd','#7bf6e5','#f988e9'],
  ['#3362a1','#f27da2','#ffc473','#92ffda','#ffeba1'],
  ['#215155','#46a180','#f6d883','#b9ff9d','#fff4aa'],
  ['#172142','#614072','#ec775d','#ff9366','#8ff8ff'],
  ['#1e1744','#7448a0','#fa7862','#ffbb76','#ebebff'],
  ['#14134b','#5c2db2','#fe73a9','#e3ff69','#71eef6']
]
const spotInks={
  cellar:['#21121e','#82312e','#f06042','#ffc677','#fff2c7'],
  pier:['#141932','#374169','#dd7651','#8adec9','#ffbf59']
}
export function venueScene(g,w,h,id,edition){
  const location=sideStage(id,edition)
  g.save();g.scale(w/640,h/340);g.beginPath();g.rect(0,0,640,340);g.clip()
  const [deep,mid,light,tone,sun]=location?spotInks[edition]:inks[id],dark='#100f24',tau=Math.PI*2
  let seed=20311*id+167
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const spot=(c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
  const ring=(c,x,y,r,s=3)=>{g.strokeStyle=c;g.lineWidth=s;g.beginPath();g.arc(x,y,r,0,tau);g.stroke()}
  function line(c,s,...path){
    g.strokeStyle=c;g.lineWidth=s;g.beginPath();g.moveTo(...path[0])
    for(let j=1;j<path.length;j++)g.lineTo(...path[j])
    g.stroke()
  }
  function shape(c,...path){
    g.fillStyle=c;g.beginPath();g.moveTo(...path[0]);for(let k=1;k<path.length;k++)g.lineTo(...path[k])
    g.closePath();g.fill()
  }
  function rays(x,y,r,num,col,wide=.009){
    for(let k=0;k<num;k++){
      const t=tau*k/num
      const p=a=>[x+Math.cos(a)*r,y+Math.sin(a)*r]
      shape(col,[x,y],p(t-wide),p(t+wide))
    }
  }
  const sky=g.createLinearGradient(0,0,0,306)
  sky.addColorStop(0,deep);sky.addColorStop(.53,mid);sky.addColorStop(.91,light)
  rect(sky,0,0,640,340)
  for(let i=0;i<74;i++)spot('#fff6e2bb',rand()*640,rand()*205,rand()*1.7+.48)
  function shine(x,y,r,col){
    const halo=g.createRadialGradient(x,y,0,x,y,r)
    halo.addColorStop(0,col+'b5');halo.addColorStop(.4,col+'40');halo.addColorStop(1,col+'00')
    rect(halo,x-r,y-r,r*2,r*2)
  }
  function flare(x,y,r,col){
    shine(x,y,r*4,col)
    shape(col,[x,y-r*1.4],[x+r*.22,y-r*.22],[x+r,y],[x+r*.22,y+r*.22],[x,y+r*1.4],[x-r*.22,y+r*.22],[x-r,y],[x-r*.22,y-r*.22])
  }
  function sunset(x,y,r){
    shine(x,y,r*1.97,light);spot(sun,x,y,r)
    for(let j=0;j<8;j++){
      const yy=r*(.05+j*.13),w=Math.sqrt(r*r-yy*yy)
      rect(mid,x-w,y+yy,2*w,j*.75+1.1)
    }
  }
  function crowd(y){
    for(let j=0;j<2;j++)for(let i=0;i<35;i++){
      const x=rand()*700-30,h=y+rand()*47+j*24,r=8+rand()*8+j*4,col=j?dark:deep
      if(rand()>.63)line(col,7,[x,h+27],[x+18,h+1],[x+13,h-rand()*49])
      spot(col,x,h,r);spot(col,x,h+2.6*r,2.22*r)
    }
    rect(dark,0,y+85,640,120)
  }
  function tower(x,y,w,h){
    rect(dark,x,y,w,h)
    for(let k=0;k<4;k++){
      const y2=y+11+k*(h-24)/4
      rect(tone,x+7,y2,w-14,3)
      ring(mid,x+w/2,y2+(h/8),w*.26,5);spot(light,x+w/2,y2+(h/8),w*.087)
    }
  }
  if(location?.key==='cellar'){
    rect('#2f1721',0,0,640,340)
    for(let j=0;j<16;j++)for(let k=-1;k<17;k++)
      rect(rand()<.63?'#58212a':'#64272a',k*43+j%2*21,j*19,41,17)
    for(const k of [-1,1]){
      const x=320+241*k
      line(deep,26,[x,-6],[x,47],[x+34*k,81],[x+34*k,322])
      line(light,4,[x+k*3,-6],[x+k*3,47],[x+37*k,81],[x+37*k,322])
      tower(288+k*199,102,64,178)
      for(let i=0;i<5;i++){
        const edge=295+261*k,y=90+i*31
        rect(i%2?'#fb9153':'#d1a887',edge,y,40,34)
        rect(deep,edge+5,y+5,29,2);spot(deep,edge+20,y+19,9)
      }
    }
    rect(deep,151,44,338,221)
    shine(320,148,163,'#fe3719')
    for(let i=0;i<7;i++)ring(i%2?light:tone,320,148,37+14*i,2)
    for(let i=0;i<3;i++){
      rect(dark,32,8+i*12,576,7)
      rect(i===1?tone:light,42,9+i*12,556,3)
    }
    g.font='900 127px "Arial Black",sans-serif';g.textAlign='center'
    g.fillStyle=dark;g.fillText('04',325,197);g.fillStyle=sun;g.fillText('04',320,190)
    flare(251,119,11,'#ffd790');crowd(237)
  }else if(location?.key==='pier'){
    sunset(411,135,85)
    for(let x=-4;x<640;){
      const y=115+rand()*74,w=15+rand()*26
      rect('#282844',x,y,w,115)
      for(let i=x+4;i<x+w-3;i+=7)for(let j=y+4;j<208;j+=11)
        if(rand()<.36)rect(sun,i,j,3,4)
      x+=w+2
    }
    for(const x of [120,520]){
      rect(deep,x-9,65,18,150)
      for(const k of [-1,1])for(let i=1;i<=6;i++)line(tone,1.7,[x,66],[x+k*i*29,174])
    }
    rect(deep,0,172,640,11);rect('#ff975b',0,183,640,3)
    rect('#202039',0,206,640,118)
    for(let i=0;i<94;i++)rect(i%3?light:tone,rand()*640,206+rand()*62,rand()*36,2)
    for(let i=0;i<=8;i++){
      const x=80*i
      line(dark,8,[x,2],[x+44,49],[x+80,2])
      rect(dark,x-3,0,6,210)
      if(i%2===0){rect(dark,x-11,0,22,254);rect(light,x-7,70,3,121)}
    }
    rect(deep,0,42,640,15)
    for(const x of [80,240,400,560]){
      rect(dark,x-2,55,4,42);shine(x,101,44,'#ffb84f')
      shape(dark,[x,81],[x-18,103],[x+18,103]);rect(sun,x-17,103,34,4)
    }
    for(const x of [32,540])tower(x,136,68,150)
    crowd(255)
  }else if(id===0){
    for(let i=0;i<8;i++){
      const x=i*84-11
      spot(deep,x+40,145,39);rect(deep,x+1,144,78,157)
      rect(dark,x+9,148,62,136)
      for(let j=0;j<9;j++)rect(mid,x+18+j*5.7,155,2,110)
      line(sun,2,[x,60],[x+40,95],[x+83,60])
      flare(x+40,95,10,tone)
    }
    rect(dark,0,241,640,99);rect(tone,0,236,640,5)
    for(let x=0;x<640;x+=39)rect(mid,x,247,28,66)
    for(const x of [36,150,492,598]){
      line(dark,8,[x,285],[x,327]);spot(dark,x,330,19);rect(tone,x-25,274,50,12)
      rect(deep,x-25,283,50,7)
    }
    shine(320,133,155,tone);spot(dark,320,128,113)
    for(let k=0;k<12;k++)ring(mid,320,128,107-4*k,1.8)
    ring(sun,320,128,112,5);spot(tone,320,128,49);spot(sun,320,128,27);spot(dark,320,128,8)
    line(sun,8,[444,52],[448,130],[403,180])
    flare(241,52,16,sun);flare(408,188,13,tone)
  }else if(id===1){
    sunset(360,149,106)
    for(let j=0;j<2;j++){
      const fill=j?dark:'#2d1f5f'
      for(let x=-10;x<640;){
        const w=rand()*47+25,y=95+rand()*118+j*75
        rect(fill,x,y,w,340-y)
        if(rand()>.7)rect(fill,x+w*.5,y-26,4,28)
        for(let k=6;k<w-4;k+=12)for(let v=y+9;v<315;v+=16)if(rand()>.33)rect(rand()>.6?tone:sun,x+k,v,5,7)
        x+=w+3
      }
    }
    const x=126
    line(dark,9,[x-38,247],[x,35],[x+38,247]);line(tone,3,[x,38],[x+38,247])
    for(let j=0;j<6;j++)line(dark,5,[x-j*4,47+j*28],[x+(j+1)*4,74+j*28])
    for(let j=0;j<3;j++)ring(tone,x,43,14+j*16,3)
    spot(sun,x,43,7)
    line(dark,10,[0,280],[640,280]);line(tone,3,[0,273],[640,273])
    rect(dark,0,318,640,26);flare(507,38,13,sun)
  }else if(id===2){
    const cols=[tone,sun,'#8b74fc']
    for(let i=0;i<11;i++){
      const w=350-i*28,h=213-i*16
      line(cols[i%3],i%3===0?6:2,[320-w,184+h],[320-w,184-h],[320+w,184-h],[320+w,184+h])
    }
    for(const s of [-1,1])for(let j=0;j<5;j++){
      const x=320+s*(64+j*44)
      line(tone,3,[x,275],[320-s*459,52+j*24])
    }
    shine(320,151,147,sun);spot(dark,320,155,75);ring(tone,320,155,69,5)
    for(let i=0;i<15;i++)rect(cols[i%3],266+i*7.5,155-42*Math.abs(Math.sin(.63*i)),4,84*Math.abs(Math.sin(.63*i)))
    rect(dark,203,233,234,66);rect(sun,203,232,234,6)
    tower(61,145,53,170);tower(526,145,53,170);crowd(263)
  }else if(id===3){
    sunset(340,143,95);rect('#5951a3',0,212,640,138)
    for(let i=0;i<79;i++){
      const x=rand()*675-35,y=214+rand()*98
      rect(Math.abs(x-315)<66?sun:i%2?tone:light,x,y,rand()*60+10,rand()*4+.6)
    }
    shape(dark,[0,260],[213,305],[640,250],[640,340],[0,340])
    for(const [x,y,side] of [[100,65,1],[550,94,-1],[611,46,-1]]){
      line(dark,14,[x,y],[x+25*side,y+79],[x+31*side,183],[x+20*side,305])
      for(let k=0;k<9;k++){
        const t=-.57+k*.46,dx=Math.cos(t),dy=Math.sin(t)
        shape(dark,[x,y],[x+dx*62-dy*16,y+dy*50-36],[x+dx*120,y+dy*81+3],[x+dx*52+dy*11,y+dy*48-21])
      }
    }
    for(let i=0;i<4;i++)line(dark,3,[242+i*26,60+i%2*9],[249+i*26,64+i%2*9],[257+i*26,60+i%2*9])
  }else if(id===4){
    sunset(312,157,86)
    for(let j=0;j<2;j++)for(let i=0;i<27;i++){
      const x=i*26,y=205+Math.sin(i*.2)*23+j*35
      const col=j?'#12544d':'#378164'
      spot(col,x,y,38+rand()*23);rect(col,x-34,y,71,180)
    }
    for(const x of [25,125,521,610]){
      rect(dark,x-8,64,16,270)
      for(let j=0;j<8;j++)spot(dark,x+rand()*91-48,rand()*73+28,41+rand()*39)
    }
    rect('#16373a',0,296,660,45)
    rect(dark,205,174,230,137);rect(tone,223,195,194,72)
    shape(light,[174,180],[318,106],[467,180]);shape(sun,[253,180],[318,106],[368,180])
    for(let j=0;j<19;j++){
      const x=j*36,y=34+71*Math.sin(Math.PI*j/18)
      if(j)line(dark,3,[x-36,34+71*Math.sin(Math.PI*(j-1)/18)],[x,y])
      flare(x,y+5,6,j%2?sun:light)
    }
    crowd(263)
  }else if(id===5){
    for(const x of [15,530]){
      rect(dark,x,36,66,240)
      for(let j=0;j<11;j++)rect(j%2?tone:sun,x+9,56+j*16,48,7)
    }
    for(let j=0;j<4;j++){
      const y=j*28-40
      line(dark,11,[-8,30+y],[200,100+y],[391,65+y],[659,138+y])
      line(tone,2,[-8,25+y],[200,95+y],[391,60+y],[659,133+y])
    }
    for(let k=0;k<7;k++){
      const x=k*101-23
      rect(deep,x,192,96,108)
      for(let i=0;i<6;i++)rect(mid,x+7+i*15,198,8,89)
      rect(sun,x+8,287,84,4)
    }
    spot(dark,320,163,110);ring(tone,320,163,98,8);ring(sun,320,163,88,2)
    g.fillStyle=sun;g.font='italic 900 165px Arial';g.textAlign='center';g.fillText('9',314,221)
    flare(404,103,14,sun);crowd(272)
  }else if(id===6){
    shine(342,97,140,sun);spot(sun,342,97,75);spot('#6751a4',370,80,63)
    for(let j=0;j<5;j++){
      const c=['#b5566b','#793d65','#512d54','#352345',dark][j],base=137+j*38
      let x=0,poly=[[0,340]]
      for(let i=0;i<12;i++){
        const top=base-rand()*84+65*Math.sin(x/640*Math.PI)
        poly.push([x,base+70],[x+12,top],[x+45,top+rand()*12],[x+63,base+50])
        x+=46+rand()*14
      }
      shape(c,...poly,[690,340]);line(light,2,...poly.slice(1))
    }
    for(let k=0;k<5;k++){
      g.beginPath();g.ellipse(325,323,205+k*18,53+k*6,0,Math.PI,2*Math.PI)
      g.strokeStyle=k%2?tone:dark;g.lineWidth=5;g.stroke()
    }
    flare(185,56,16,sun);flare(457,89,12,tone)
  }else{
    for(const x of [90,477,560,214]){
      const y=x%2?80:55
      shine(x,y,76,sun);rays(x,y,62,15,x%2?sun:tone,.025)
      for(let i=0;i<32;i++)spot(i%2?tone:sun,x+Math.cos(i*.8)*73,y+Math.sin(i*.8)*73,2.4)
    }
    for(const side of [-1,1]){
      for(let i=0;i<7;i++)line(i%2?tone:sun,3,[320+side*110,233],[320+side*(i*50-95),0])
      tower(298+side*240,115,46,172);tower(292+side*151,88,57,207)
    }
    rect(dark,175,201,290,124)
    spot(deep,320,155,105);ring(tone,320,155,107,5)
    for(let j=0;j<13;j++){
      g.beginPath();g.ellipse(320,155,92,45,j*.244,0,tau);g.strokeStyle=j%2?sun:'#fe88bc';g.lineWidth=3;g.stroke()
    }
    spot(sun,320,155,33);flare(320,155,33,'#ffffff');crowd(256)
  }
  for(let y=0;y<340;y+=4)rect('#0b0c1912',0,y,640,1)
  g.restore()
}
export function flyer(g,W,H,id,artist,wins=1,edition){
  const room=gigLocation(rooms,id,edition),[base,mid,,tone,sun]=room.key?spotInks[room.key]:inks[id]
  g.save();g.scale(W/800,H/1100)
  g.fillStyle='#0e0e20';g.fillRect(0,0,800,1100)
  g.fillStyle=base;g.fillRect(22,22,756,1056)
  const label=(txt,x,y,n,color,align='left',max=690,f='monospace')=>{
    g.fillStyle=color;g.textAlign=align;g.font='900 '+n+'px '+f
    g.fillText(txt,x,y,max)
  }
  label('NIGHTSHIFT   /   LIVE',54,93,36,tone)
  label('0'+(id+1)+(room.key?'B':''),742,95,42,sun,'right')
  g.save();g.translate(394,242);g.transform(1,0,-.16,1,0,0)
  label(artist.toUpperCase(),0,0,146,'#fff7eb','center',674,'Arial Black,Arial,sans-serif')
  g.restore()
  g.save();g.translate(25,293);venueScene(g,750,430,id,edition);g.restore()
  g.fillStyle=mid;g.fillRect(25,723,750,118)
  label(room.name.toUpperCase(),400,810,85,'#ffffff','center',705,'Arial Black,Arial,sans-serif')
  label(room.type.toUpperCase()+'   /   '+room.city.toUpperCase(),400,912,32,tone,'center')
  g.fillStyle=tone;g.fillRect(57,949,686,3)
  label(wins>=3?'RESIDENT  ★★★':wins>1?'RETURN SHOW  ★★':'FIRST RETURN  ★',55,1025,35,sun)
  label(room.host.toUpperCase(),738,1025,32,tone,'right',177)
  g.restore()
}
