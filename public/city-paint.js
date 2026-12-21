import {fronts} from './frontages.js'
const {PI}=Math
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function disk(g,c,x,y,r){g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=c;g.fill()}
function stroke(g,c,size,...points){
  g.beginPath()
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
  g.strokeStyle=c;g.lineWidth=size;g.stroke()
}
function type(g,s,x,y,w,c,font){
  g.textAlign='center';g.textBaseline='middle'
  g.fillStyle=c;g.font=font;g.fillText(s,x,y,w)
}
function dust(g,w,h,r,count){
  for(let i=0;i<count;i++){
    rect(g,r()>.55?'#07061722':'#ffdeaa1c',w*r(),h*r(),1+r()*5,1+r()*2)
  }
}
// Encode door details in the glass itself, including reflections from the
// opposite street. Reuse the trims of the individual shops for wayfinding.
export function glassPane(g,w,h,p){
  const {trim,light}=fronts[p.id]
  const shade=g.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,'#1c1b26');shade.addColorStop(.5,trim);shade.addColorStop(1,'#131526')
  rect(g,shade,0,0,w,h)
  for(let j=0;j<6;j++){
    const y=h*(.61+.045*Math.cos(j*2))
    rect(g,'#0e122399',w*j/6,y,w/6,h-y)
    rect(g,light+'57',w*j/6+3,y+5,w/12,5)
  }
  stroke(g,'#fff7d618',26,-w*.74,h,w*.684,0)
  stroke(g,'#fff7d623',6,-w*.57,h,w*.854,0)
  if(p.id==='records'){
    rect(g,'#211323',11,60,w-22,42)
    g.strokeStyle='#ff8462';g.lineWidth=3;g.strokeRect(13,61,w-26,40)
    type(g,'OPEN',w/2,83,w-36,'#ffba72','bold 26px monospace')
    for(let j=0;j<6;j++)rect(g,sleeves[j],8+j*3,h-13-j*6,10+j%3*5,5)
  }else if(p.id==='artist'){
    type(g,'A',w*.5,h*.445,w*.607,light,'italic 900 88px Arial')
  }else if(p.id==='radio'||p.id==='press'){
    disk(g,'#161322',w/2,h*.415,w*.313)
    disk(g,light,w/2,h*.415,w*.134)
    disk(g,'#241723',w/2,h*.415,4)
  }else if(p.id==='stage'){
    for(const [i,c] of ['#fa8171','#ffdb77','#62cacc','#ba88ff'].entries())stroke(g,c,7,0,121+i*10,w,56+i*10)
  }else{
    for(let j=0;j<3;j++)rect(g,light+'92',w*.12,h*(.365+j*.062),w*(.68-j*.171),4)
    rect(g,light+'63',0,h*.723,w,4)
  }
}

// Draw the weathering once into the texture. Mortar, salt streaks and seams
// should still read at street scale without a separate mesh for every brick.
export function masonry(g,w,h,{finish,wall},r){
  rect(g,wall,0,0,w,h)
  if(finish==='metal'){
    for(let i=0;i<w;i+=17){
      rect(g,'#18162788',i,0,6,h);rect(g,'#eff5ff36',i+6,0,2,h)
      if(i%51===0)for(let j=12;j<h;j+=120)rect(g,'#191523',i+10,j,3,3)
    }
  }else{
    const [bw,bh]=({brick:[38,16],tile:[20,20],stone:[93,45],boards:[w,14]})[finish]
    for(let j=0;j<h/bh;j++){
      const stagger=finish==='brick'||finish==='stone'
      for(let i=0;i<=w/bw;i++){
        const x=(i-(stagger&&j%2?.5:0))*bw,y=j*bh
        const tint=r()>.5?'#fff2be':'#0c0e27'
        g.globalAlpha=.022+r()*.16;rect(g,tint,x,y,bw,bh);g.globalAlpha=1
        rect(g,'#100d226b',x,y,bw,2);rect(g,'#ffeac12a',x,y+2,bw,1)
        rect(g,'#18112162',x,y,2,bh)
      }
    }
  }
  dust(g,w,h,r,w*h/96)
  for(let j=0;j<60;j++)rect(g,'#140b1d19',r()*w,0,r()*9,h*r()*.36)
  const shade=g.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,'#130e2180');shade.addColorStop(.3,'#150d1a18')
  shade.addColorStop(.7,'#10092023');shade.addColorStop(1,'#1109129a')
  rect(g,shade,0,0,w,h)
}
const bold='900 74px "Arial Black",Arial,sans-serif'
const book='bold 70px Georgia,serif'
const club='italic 900 72px "Arial Black",Arial,sans-serif'
const mono='bold 72px Consolas,monospace'
// The map uses the same painted boards as the 3D fronts.
export function shopSign(g,w,h,p){
  const {ink,trim,light}=fronts[p.id]
  const name=p.name.toUpperCase()
  g.save();g.scale(w/720,h/108)
  rect(g,trim,0,0,720,108)
  switch(p.id){
    case 'records':
      rect(g,'#f4ba59',0,0,720,108)
      for(const y of [6,98])rect(g,'#9f382b',0,y,720,5)
      for(const x of [30,690])for(let j=0;j<3;j++)rect(g,'#b5422f',x-13,36+j*16,26,8)
      type(g,name,364,61,591,'#de6d39',club)
      type(g,name,360,55,591,ink,club);break
    case 'artist':
      rect(g,light,0,0,720,108)
      for(const x of [0,620])for(let j=0;j<5;j++)rect(g,ink,x+22*j,0,6+2*j,108)
      type(g,name,360,57,440,ink,'italic 900 96px "Arial Black",sans-serif');break
    case 'den':
      for(const y of [6,97])rect(g,'#c99360',12,y,696,4)
      for(const x of [32,688])disk(g,ink,x,54,6)
      type(g,p.name,360,56,594,ink,book);break
    case 'gig0':
      g.strokeStyle='#d58b50';g.lineWidth=4;g.strokeRect(7,8,706,92)
      for(const x of [49,671])type(g,'✦',x,55,45,light,book)
      type(g,p.name,360,58,534,ink,'italic bold 81px Georgia,serif');break
    case 'gig1':
    case 'radio':
      for(const side of [-1,1]){
        const x=360+side*300
        for(let j=-3;j<=3;j++)rect(g,j%2===0?light:ink,x+j*12,54-39/(1+Math.abs(j)),6,78/(1+Math.abs(j)))
      }
      type(g,name,360,57,469,ink,p.id==='radio'?club:bold);break
    case 'equipment':
      g.strokeStyle='#34546b';g.lineWidth=2
      for(let j=0;j<52;j++)rect(g,'#44768154',j*14,0,1,108)
      for(let j=0;j<8;j++)rect(g,'#44768154',0,j*14,720,1)
      stroke(g,light,7,10,57,48,57,66,20,91,89,108,57,141,57)
      type(g,name,408,56,475,ink,mono)
      for(let j=0;j<4;j++)rect(g,j===0?'#ff704a':light,668,14+j*22,31,12)
      break
    case 'press':
      for(let j=0;j<4;j++)for(let x of [0,590])rect(g,light,x,28+j*18,130,5)
      type(g,p.name,360,59,413,ink,'italic bold 88px Georgia,serif');break
    case 'stage':
      for(const [j,color] of ['#ff8b5a','#ffb989','#62ffe2','#3cbdf2','#9a8ffc','#e46ed9'].entries()){
        stroke(g,color,16,20+j*19,110,66+j*19,0)
      }
      type(g,name,437,56,528,ink,bold);break
    case 'gig2':
      rect(g,'#171619',0,0,720,108)
      disk(g,light,56,54,44);stroke(g,trim,9,36,53,56,74,76,53);rect(g,trim,52,24,8,42)
      type(g,name,402,56,522,ink,bold);break
    case 'gig5':
    case 'business':
      rect(g,light,0,0,720,108)
      for(const x of [0,630])for(let j=0;j<3;j++)stroke(g,ink,12,x+2+j*23,109,x+35+j*23,-1)
      type(g,name,360,55,467,ink,p.id==='gig5'?bold:club);break
    case 'gig3':
      disk(g,light,66,54,40)
      for(let j=0;j<4;j++)rect(g,trim,4,50+j*12,122,6)
      type(g,p.name,405,57,502,ink,'italic bold 88px Georgia,serif');break
    case 'home':
      for(const x of [50,670]){
        g.save();g.translate(x,54)
        for(let i=0;i<8;i++){g.rotate(PI/4);disk(g,light,0,20,11)}
        disk(g,'#f1aa6f',0,0,14);g.restore()
      }
      type(g,p.name,360,59,510,ink,'bold 80px Georgia,serif');break
    case 'estate':
      g.strokeStyle=ink;g.lineWidth=9;g.beginPath();g.arc(50,55,22,0,PI*2);g.stroke()
      rect(g,ink,71,50,76,10);rect(g,ink,116,54,9,21);rect(g,ink,135,54,9,21)
      type(g,name,421,59,493,ink,book);break
    case 'gig4':
      for(const x of [59,661])for(let j=0;j<3;j++)stroke(g,light,12,x-25,48+j*20,x,21+j*20,x+25,48+j*20)
      type(g,p.name,360,58,498,ink,book);break
    case 'archive':
      for(let j=0;j<6;j++)rect(g,['#ff786b','#ffba70','#ffe6b2','#8be8f7','#9980ed','#e56fff'][j],0,23+j*12,110+j*10,10)
      type(g,p.name,424,57,492,ink,'italic bold 87px Georgia,serif');break
    case 'dates':
      for(const [j,v] of [...name].entries()){
        const x=(720-name.length*75)/2+j*75
        rect(g,'#444558',x,9,69,90)
        type(g,v,x+34,58,55,ink,mono)
        rect(g,'#12142d',x,53,69,3)
      }
      break
    case 'gig6':
      for(const x of [70,650]){disk(g,light,x,54,36);disk(g,trim,x+Math.sign(360-x)*15,41,32)}
      type(g,name,360,57,471,ink,book);break
    case 'gig7':
      for(const x of [55,665])stroke(g,light,13,x+16,10,x-14,56,x+12,56,x-14,99)
      type(g,name,360,55,514,ink,club);break
  }
  for(let y=2;y<108;y+=4)rect(g,'#100d2516',0,y,720,1)
  g.restore()
}

// Keep the accessible name and keyboard navigation when the sign replaces
// a plain heading. In high contrast and tight layouts use the real text.
export function placeName(element,p){
  element.textContent=p.name
  element.classList.toggle('streetMark',!!fronts[p.id])
  if(!fronts[p.id])return
  const plain=document.createElement('span'),sign=document.createElement('canvas')
  plain.textContent=p.name
  sign.width=720;sign.height=108;sign.setAttribute('aria-hidden','true')
  shopSign(sign.getContext('2d'),sign.width,sign.height,p)
  element.replaceChildren(plain,sign)
}
const sleeves=['#eb8c62','#303659','#f8bf74','#b8dbbe','#a03c36','#8b6088','#d7d6bd','#366366']
function rack(g,w,h,r){
  const rows=4,n=Math.ceil(w/h*rows),q=w/n
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const x=i*q,y=j*(h/rows),base=Math.floor(r()*8)
    g.save();g.translate(x,y);g.scale(q/56,h/rows/56)
    rect(g,sleeves[base],2,2,52,51)
    const color=sleeves[(base+3)%8]
    switch((i+j+base)%4){
      case 0: disk(g,color,28,30,16);disk(g,sleeves[base],28,30,5);break
      case 1: for(let k=0;k<5;k++)rect(g,color,9+8*k,37-5*k,5,5*k+10);break
      case 2: stroke(g,color,9,5,43,25,18,49,43);break
      default: for(let k=0;k<3;k++)disk(g,color,16+12*k,40-k*11,7)
    }
    rect(g,'#fff8d9',7,6,17,3);rect(g,'#12071b80',0,50,56,6);g.restore()
  }
}
function listings(g,w,h,r){
  const q=w/4
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    g.save();g.translate(i*q+4,j*h/2+5);g.scale((q-8)/100,(h/2-10)/86)
    rect(g,'#fce9c4',0,0,100,86)
    rect(g,['#986d66','#82a6ab','#6f6c99','#b18d65'][i],7,6,86,52)
    const heights=[25,17,30,32]
    for(let k=0;k<6;k++){
      const tall=heights[(i+k+j)%4]*r()+10
      rect(g,'#293545',7+k*14,58-tall,14,tall)
      for(let x=0;x<2;x++)for(let y=0;y<tall/9;y++)if(r()>.4)rect(g,'#ffcf7e',10+k*14+x*6,51-y*8,3,4)
    }
    rect(g,'#48322b',8,65,57,5);rect(g,'#a97a53',8,74,33,3);g.restore()
  }
}
export function displayArt(g,w,h,p,r,side){
  const {light}=fronts[p.id]
  const gradient=g.createLinearGradient(0,0,0,h)
  gradient.addColorStop(0,'#100f1b');gradient.addColorStop(.62,light);gradient.addColorStop(1,'#361a28')
  rect(g,gradient,0,0,w,h)
  rect(g,'#09051e77',0,0,w,h)
  if(p.id==='records'||p.id==='archive'&&side===-1)rack(g,w,h,r)
  else if(p.id==='estate')listings(g,w,h,r)
  else if(p.id==='gig0'){
    rect(g,'#5f1c27',0,0,w,h)
    for(let k=0;k<12;k++){
      const v=g.createLinearGradient(w*k/12,0,w*(k+1)/12,0)
      v.addColorStop(0,'#330817');v.addColorStop(.65,'#98323f');v.addColorStop(1,'#430b1d')
      rect(g,v,w*k/12,0,w/12+1,h)
    }
    if(side===1)for(let i=0;i<3;i++){
      const y=h*(.36+.24*i)
      rect(g,'#211822',0,y,w,11);rect(g,'#ffdaa2',0,y,w,3)
      for(let j=0;j<12;j++){
        const x=(j+.4)*w/12,col=['#41352a','#164036','#d1803f'][j%3],t=13+17*r()
        rect(g,col,x,y-t,13,t);rect(g,col,x+4,y-t-11,5,12);rect(g,'#fedd96',x+2,y-11,9,7)
      }
    }
  }else if(p.id==='artist'){
    rect(g,'#bcb19f',0,0,w,h)
    for(let k=0;k<=w;k+=16){
      rect(g,'#867e72',k,0,5,h);rect(g,'#d6bfa6',k+5,0,2,h)
    }
    type(g,'A',w*.39,h*.6,w*.56,'#4d403958','italic 900 '+h+'px "Arial Black",sans-serif')
  }else if(p.id==='home'||p.id==='gig3'){
    for(let i=0;i<18;i++)rect(g,'#3018274a',0,h*i/18,w,3)
    if(p.id==='home'){
      rect(g,'#613637',w*.34,h*.11,w*.3,h*.61);rect(g,'#f7d7a6',w*.35,h*.13,w*.28,h*.57)
      disk(g,'#db6539',w*.49,h*.36,h*.143)
      for(let i=0;i<8;i++)rect(g,i%2?'#a45646':'#d9ae74',w*.35,h*(.36+.04*i),w*.28,h*.04)
    }else{
      disk(g,'#ffce84',w*.45,h*.45,h*.23)
      for(let i=0;i<5;i++)rect(g,i%2?'#496d72':'#e68162',0,h*(.52+.08*i),w,h*.08)
    }
  }else if(p.id==='stage'||p.id==='gig2'||p.id==='gig5'||p.id==='gig7'||p.id==='gig6'){
    rect(g,'#0c091bbb',0,0,w,h)
    for(let i=0;i<9;i++){
      const c=i%2?light:'#fff0bb'
      stroke(g,c+'91',7,w*i/8,0,w*(.5+.43*Math.sin(i*3.9)),h*.84)
      disk(g,c,w*i/8,h*.02,6)
    }
    for(let j=0;j<37;j++){
      const x=r()*w,y=h*(.57+.35*r())
      disk(g,'#110f18',x,y,10);rect(g,'#110f18',x-13,y+9,26,h)
    }
  }else if(p.id==='equipment'||p.id==='business'||p.id==='dates'){
    rect(g,'#121625',0,0,w,h)
    for(let j=0;j<6;j++){
      for(let i=0;i<17;i++){
        const x=w*i/17,y=h*j/6
        rect(g,j%2?'#2d2a34':'#343544',x+1,y+1,w/17-2,h/6-2)
        if(p.id==='dates'){
          type(g,(i===7||i===12)?'·':String(Math.floor(r()*10)),x+w/34,y+h/12,w/20,i<7?light:'#eee1b8','bold '+h*.096+'px monospace')
        }else if(p.id==='equipment'){
          const c=i<14?light:'#ee7858'
          for(let k=0;k<5*r();k++)rect(g,c,x+6,y+h*.127-k*h*.025,w*.037,h*.012)
        }else{
          rect(g,i%2?light:'#aea895',x+4,y+6,w/17-8,h/65)
          if(i%4===0)rect(g,'#070714',x+3,y+h/10,w/17-5,h/25)
        }
      }
    }
  }else{
    for(let j=0;j<12;j++){
      const x=j*w/12,y=h*r()*.58
      rect(g,'#2b2035',x,y,w/12,h)
      for(let u=0;u<30;u++)if(r()>.48)rect(g,u%5===0?light:'#ffbd89',x+4+6*(u%3),y+4+Math.floor(u/3)*10,3,5)
    }
  }
  dust(g,w,h,r,410)
  rect(g,'#0e0b1d3a',0,0,w,h)
  for(let i=0;i<3;i++){
    const x=r()*w
    stroke(g,'#fff5d816',r()*52+10,x,0,x-h*.41,h)
  }
}
