import {hang} from './secondary.js'
// All pieces are local to a head, chest, hip, ankle or wrist frame. Each
// appearance uses the same number of instances on every frame of motion.
const {sin,cos,PI}=Math
const tau=2*PI
const midnight=0x161426,gold=0xffc068,cream=0xfff1d6,silver=0xd5d9f6
export function wardrobe({part,line,box,stripe,globe,tube,glowTube,band,ball,hoop,tint}){
  function star(c,x,y,z,r,angle=0){
    for(let i=0;i<5;i++){
      const a=angle+i*tau/5
      part(stripe,c,x+r*.39*sin(a),y+r*.39*cos(a),z,.48*r,1.23*r,.007,-a)
    }
  }
  const tip={}
  function hairstyle(p,out,capped){
    const {look:l,hair:h,accent:t,near}=p
    const style=l.hair
    if(style===21&&!capped){
      for(let k of [-1,1]){
        const x=k*.142+out.hairSide*.054
        part(ball,h,x,.174,.045,.116,.119,.114)
        const n=near?7:4
        for(let j=0;j<n;j++){
          const a=j*tau/n
          part(globe,j%3?h:tint(h,1.32),x+.078*cos(a),.177+.08*sin(a),.04-.046*cos(3*a),.062,.071,.08)
        }
        part(globe,t,k*.115,.109,-.039,.03,.033,.047)
      }
    }
    if(style===22){
      if(!capped)for(let j=0;j<(near?14:8);j++){
        const a=tau*j/(near?14:8)
        part(globe,j%2?tint(h,1.39):h,.13*sin(a),.113+.024*cos(2*a),.009-.13*cos(a),.048,.047,.055,-a)
        if(near&&j%4===0)part(globe,gold,.157*sin(a),.113+.021*cos(2*a),.009-.173*cos(a),.014,.012,.013)
      }
      part(ball,h,.01,-.021,.133,.114,.113,.086)
      for(const k of [-1,1])part(globe,h,k*.117+out.hairSide*.04,-.019,-.035,.019,.101,.035,k*.12+out.hairSide*.34)
    }
    if(style===23){
      if(!capped)for(let j=0;j<6;j++)part(globe,j===2?t:h,-.102+.047*j,.146-.006*j*j,-.071+.013*j,.043,.112,.092,-1.07+.153*j,.26)
      part(ball,h,.128+out.hairSide*.061,-.015,.02,.05,.141,.108,out.hairSide*.42,-.16)
      if(near&&!capped)for(let j=0;j<3;j++)part(box,t,-.119,.018+.018*j,.007,.018,.007,.089,.15,.32)
    }
    if(style===24){
      for(const k of [-1,1]){
        for(let j=0;j<4;j++){
          const w=j/3,a=k*(.33+.27*w)+out.hairSide*.66*w
          part(globe,j===1?tint(h,1.27):h,k*.112+.076*w*out.hairSide,.092-.219*w,.048+.029*w,.051,.118,.098,a,-.23+out.hairDepth*.48*w)
        }
        if(!capped)for(let j=0;j<3;j++)part(globe,j===2?tint(h,1.31):h,k*(.04+.034*j),.122-j*.022,-.091+.016*j,.051,.089,.071,-k*.74,.18)
      }
      part(ball,h,.063*out.hairSide,-.041,.115,.125,.19,.084,out.hairSide*.33)
    }
    if(style===12&&!capped){
      for(let j=0;j<5;j++)part(globe,j===0?tint(h,1.22):h,-.076+.033*j,.103+.011*j,-.074,.082,.051,.094,-.52-j*.057,-.357,.12)
      for(const k of [-1,1])part(globe,h,.117*k,.039,-.016,.015,.072,.061)
    }
    if(style===13&&!capped){
      const amount=near?17:7
      for(let j=0;j<amount;j++){
        const phi=tau*j*.618,d=Math.sqrt(j/amount)*.152
        part(globe,j%4?h:tint(h,1.19),d*cos(phi),.176-.068*j/amount,.031+d*sin(phi),.061,.077,.062)
      }
    }
    if(style===14&&!capped){
      for(let j=0;j<7;j++){
        const q=PI*j/7
        part(globe,j%3?t:h,.006*sin(j),.138+.067*sin(q),-.102+j*.034,.044,.069+.036*sin(q),.039,.02,.46-.113*j)
      }
    }
    if(style===15){
      for(const k of [-1,1]){
        const n=near?9:6
        for(let j=0;j<n;j++){
          const f=j/(n-1),a=.2*sin(f*PI+out.headRoll*3)
          const X=k*(.12+.045*sin(f*3.61)+.009*cos(PI*j))+.198*f*f*out.hairSide
          const Y=.07-f*.343+.021*f*f*Math.abs(out.hairSide),Z=.056+.03*f-.15*f*a-.185*f*f*out.hairDepth
          part(globe,j===n-2?t:h,X,Y,Z,.041-f*.015,.047,.04,k*.2)
        }
        if(!capped)part(ball,h,k*.049,.137,-.049,.079,.051,.104,-k*.127)
      }
    }
    if(style===17||style===18){
      // Parted waves with a curved front fringe and an optional pair of clips.
      const longer=style===18
      for(const k of [-1,1]){
        const r=out.hairSide*(longer?.45:.24),b=out.hairDepth*(longer?.55:.23)
        part(ball,h,.111*k+r*.06,.017-(longer?.07:0),.066-b*.06,.047,longer?.199:.119,.112,r+.11*k,b)
        if(!capped){
          part(globe,h,k*.066,.111,-.064,.073,.086,.111,-k*.22)
          for(let j=0;j<3;j++)part(globe,j===1?tint(h,1.22):h,k*(.041+j*.029),.131-.022*j,-.108+j*.023,.032,.07,.048,k*.65-.22,.38)
        }
        if(longer&&near){
          const x=k*.13+r*.035
          for(const i of [-1,1])part(globe,i===1?t:0xf8dd82,x,.047+i*.016,-.051,.023,.015,.024,i*.24,k*.21)
          part(globe,0xfff7c9,x,.047,-.067,.009,.027,.012,k*.33)
        }
      }
      if(longer)part(ball,h,out.hairSide*.048,-.061,.119,.133,.188,.068,out.hairSide*.31,.28*out.hairDepth)
    }
    if(style===19&&!capped){
      for(let j=0;j<6;j++){
        const a=(j-2.5)*.39
        part(globe,j%2?tint(h,1.14):h,.11*sin(a),.099+.063*cos(a),-.007,.037,.057,.154,.65*a,-.16)
      }
      if(near)for(let j=0;j<2;j++)part(box,tint(h,1.82),-.116,.052+.015*j,-.031,.008,.005,.067,0,-.07,.45)
    }
    if(style===20){
      const n=near?9:5
      for(const k of [-1,1]){
        if(!capped){
          part(ball,h,.118*k,.188,.043,.074,.076,.072)
          if(near)part(hoop,t,.118*k,.181,.043,.077,.077,.075,k*.42,PI/2)
        }
        for(let j=0;j<n;j++){
          const a=j/(n-1),r=out.hairSide*(.2+a*.8)+k*.23
          const x=k*(.118+.06*sin(a*PI))+.192*r*a
          const y=.126-.413*a+.071*a*r*r,z=.067+(.036-.197*out.hairDepth)*a
          part(globe,j%3===1?t:h,x,y,z,.047-.019*a,near?.041:.062,.04,r)
        }
      }
    }
    if(style===16){
      part(ball,h,0,-.023,.127,.144,.208,.062,out.headRoll*.14)
      for(const k of [-1,1]){
        part(globe,h,k*.116+out.hairSide*.047,-.066,.041-.034*out.hairDepth,.061,.167,.084,k*.16+.41*out.hairSide,-.096+.4*out.hairDepth)
        if(!capped){
          for(let j=0;j<3;j++)part(globe,j===2?tint(h,1.177):h,k*(.039+.036*j),.113-j*.011,-.114+.017*j,.042,.077,.051,k*-.57)
        }
      }
    }
  }
  function millinery(p,out){
    const {look:l,shirt:c,accent:t,near}=p,hat=l.hat
    if(hat===10){
      part(ball,c,0,.106,.022,.141,.097,.149)
      part(band,t,0,.087,.005,.149,.059,.154,.079)
      part(globe,c,.129,.048,.067,.047,.04,.053)
      for(const k of [-1,1]){
        const v=.45+.29*k+out.hairSide,tilt=.16+out.hairDepth*.36
        part(globe,c,.129+.063*sin(v),.048-.081*cos(v),.062-.067*sin(tilt),.037,.107,.024,v,tilt)
      }
      if(near)for(let j=-2;j<=2;j++)part(box,cream,j*.052,.088+.004*j,-.152+.006*j*j,.018,.017,.008,.785,0,-.33*j)
    }
    if(hat===11){
      part(tube,c,0,.151,.019,.156,.103,.148)
      part(band,t,0,.126,.016,.163,.042,.159)
      part(ball,c,0,.187,.014,.133,.046,.131)
      part(box,cream,.074,.134,-.134,.061,.039,.015,0,0,-.372)
      if(near)part(stripe,midnight,.072,.131,-.146,.036,.007,.009,0,0,-.372)
    }
    if(hat===12){
      const wobble=.112*sin(out.headRoll*3.8)
      part(hoop,t,0,.327,.016,.217,.217,.035,wobble,PI*.54)
      part(hoop,cream,0,.344,.016,.172,.172,.019,wobble,PI*.54)
      if(near)for(const k of [-1,1]){
        const a=k*.81+out.headYaw*1.12
        part(globe,t,.218*sin(a),.33+.016*k,.016-.212*cos(a),.023,.02,.023)
      }
    }
    if(hat===5){
      part(ball,c,0,.121,.021,.152,.092,.18)
      part(box,t,0,.081,.15,.224,.021,.172,0,-.051)
      part(box,midnight,0,.104,-.127,.129,.036,.036)
      if(near)part(box,gold,0,.102,-.144,.091,.013,.014)
      part(globe,t,0,.209,.015,.018,.017,.023)
    }
    if(hat===6){
      part(tube,c,0,.089,.009,.154,.042,.171)
      part(ball,t,0,.076,-.132,.152,.012,.121,0,-.137)
      part(stripe,cream,0,.096,-.145,.097,.007,.018)
    }
    if(hat===7){
      part(ball,c,-.041,.158,.029,.186,.073,.171,-.25)
      part(tube,midnight,0,.117,.014,.157,.042,.163,-.068)
      part(globe,t,-.038,.233,.027,.016,.026,.016)
      part(globe,gold,.064,.149,-.126,.022,.022,.014)
    }
    if(hat===8){
      part(hoop,t,0,.054,0,.154,.155,.049,0,PI*.5)
      for(const k of [-1,1]){
        const a=k*.307+.31*out.headRoll
        part(tube,midnight,k*.112,.206,.047,.007,.193,.007,-a)
        if(near)star(t,k*.112+.084*sin(a),.296,.044,.047,a)
        else part(globe,t,k*.141,.296,.044,.042,.048,.043)
      }
    }
    if(hat===9){
      part(tube,c,0,.132,.029,.154,.133,.166)
      part(tube,t,0,.112,.028,.16,.035,.17)
      part(globe,c,0,.089,.022,.26,.018,.257,-.062,.031)
      part(hoop,t,0,.082,.022,.239,.239,.044,0,PI*.48)
    }
  }
  function eyewear(p,k,z,side){
    const {look:l,accent:t,near}=p,n=l.accessory
    const x=.058*k
    if(n===8){
      for(const i of [-1,1])part(globe,0xec426b,x+.017*i,.009,z-.024,.033,.051,.019,-i*.49,0,side)
      if(near)part(stripe,cream,x-.021,.026,z-.041,.018,.006,.008,.19)
    }else if(n===9){
      part(hoop,t,x,.006,z-.019,.048,.034,.026,.28*k,0,side)
      part(box,t,k*.105,.027,z-.011,.048,.014,.022,k*.446,0,side)
    }else if(n===10){
      part(ball,midnight,x,.004,z-.014,.066,.048,.021,.061*k,0,side)
      part(box,t,k*.065,.042,z-.021,.123,.017,.025,.12*k,0,side)
      if(near)part(stripe,0x92f8ff,x,.019,z-.039,.054,.008,.004,.21*k,0,side)
    }else if(n===5){
      if(near)star(t,x,.008,z-.021,.056,.09*k)
      else part(globe,t,x,.004,z-.013,.05,.05,.018)
      part(ball,0x411f56,x,.008,z-.027,.03,.03,.011,0,0,side)
    }else if(n===6){
      part(box,midnight,x,.008,z-.009,.124,.069,.028,.118*k,0,side)
      part(stripe,t,x,.021,z-.026,.098,.019,.005,.118*k,0,side)
      if(near)part(box,midnight,k*.113,.002,-.085,.029,.061,.077,.06*k,0,.213*k)
    }else if(n===7&&k===1){
      part(hoop,gold,.053,.004,z-.026,.049,.05,.019,0,0,-.19)
      if(near)for(let j=0;j<5;j++)part(globe,gold,.088+.012*sin(.46*j),-.036-.017*j,z-.008+.009*j,.004,.011,.005)
    }
  }
  function earrings(p,k,out){
    const {ears:n}=p.look,t=p.accent
    if(n===5){
      const r=k*.128+out.hairSide*1.186,pitch=out.hairDepth*1.26
      hang(tip,k*.135,-.023,-.009,.089,r,pitch)
      part(tube,gold,(k*.135+tip.x)/2,(tip.y-.023)/2,(tip.z-.009)/2,.005,.09,.005,r,pitch)
      part(globe,t,tip.x,tip.y,tip.z,.026,.036,.019,r,pitch)
      part(stripe,cream,tip.x-.007,tip.y+.011,tip.z-.019,.008,.011,.004,r)
    }else if(n===7)part(ball,cream,k*.134,-.048,-.018,.02,.025,.02)
  }
  function faceArt(p){
    const {look:l,skin,accent}=p
    const ink=tint(skin,.42),highlight=tint(skin,1.34)
    const glitter=[0xff6da3,0xffef74,0x7ffff9,0x867bff]
    const cheek=(k,x,y)=>-.128+x*.287+(x>.062?(x-.062)*.27:0)-.006
    for(const k of [-1,1]){
      if(l.detail===1)for(const [x,y] of [[.043,-.029],[.056,-.036],[.072,-.033],[.064,-.021],[.082,-.026]]){
        part(globe,ink,k*x,y,cheek(k,x,y),.004,.003,.004)
      }
      if(l.detail===2&&k===1)part(globe,ink,k*.052,-.057,-.118,.006,.006,.006)
      if(l.detail===3){
        part(globe,ink,k*.049,-.071,-.115,.005,.005,.004,k*-.27)
        part(globe,highlight,k*.05,-.068,-.119,.003,.002,.002,k*-.27)
      }

      const a=l.art
      if(a===1)for(let j=0;j<2;j++){
        const x=.063+j*.018
        part(stripe,j?cream:accent,k*x,-.033+j*.004,cheek(k,x)-.004,.009,.024,.006,-k*.36,0,-k*.36)
      }
      if(a===2)for(let j=0;j<4;j++){
        const x=.039+j*.013
        part(stripe,glitter[j],k*x,-.036+(.003*j),cheek(k,x)-.004,.016,.015,.006,.22*k,0,-k*.379)
      }
      if(a===3){
        const x=k>0?.053:.07
        star(k>0?0xffdf63:0x9afcff,x*k,-.035,cheek(k,x)-.009,.016,k*.35)
        star(0xff97cc,.036*k,-.028,-.131,.007)
      }
      if(a===4){
        if(k===1){
          part(globe,accent,.052,-.038,-.129,.014,.014,.008)
          part(stripe,cream,.074,-.032,-.118,.048,.006,.006,.32,0,-.54)
          part(stripe,0xff9ec4,.072,-.041,-.118,.029,.006,.006,.16,0,-.51)
        }else star(0xffef8c,-.062,-.034,-.125,.013)
      }
      if(a===5)for(let i=0;i<3;i++){
        const x=.053+i*.014
        part(stripe,i===1?cream:0x96e4ff,k*x,-.037+i*.004,cheek(k,x)-.005,.008,.024-.006*i,.007,k*.18,0,-k*.374)
      }
      if(a===6){
        part(stripe,accent,k*.064,.019,-.132,.053,.008,.006,k*.24,0,-k*.32)
        part(stripe,0xff92ad,k*.083,.025,-.121,.032,.006,.006,k*.66,0,-k*.45)
      }
    }
    const j=l.piercing
    if(j===1)part(globe,silver,-.018,-.032,-.15,.008,.007,.008)
    if(j===2)part(hoop,gold,.019,-.042,-.151,.011,.013,.01,.12,0,-.56)
    if(j===3)part(hoop,silver,0,-.049,-.154,.013,.013,.014)
    if(j===4){
      part(box,silver,.061,.041,-.14,.006,.032,.008,-.24)
      for(const k of [-1,1])part(globe,silver,.061+.004*k,.041+k*.015,-.142,.006,.007,.006)
    }
    if(j===5)for(const k of [-1,1])part(hoop,silver,k*.018,-.093,-.125,.007,.009,.009,0,0,k*.84)
  }
  function torso(p,y,w,z){
    const {look:l,accent:t,shirt:c,near}=p,type=l.outfit
    const dark=tint(c,.59)
    if(type===13){
      part(band,dark,0,.035,0,w*1.029,.056,-z)
      part(band,t,0,y-.003,.009,.136,.092,.127)
      for(let j=0;j<3;j++){
        const v=.116+.091*j
        part(band,j===2?t:dark,0,v,-.011,w*(1.089+.04*j),.019,-z*(1.021+j*.043))
      }
      part(box,midnight,0,y*.562,z-.036,.029,y*.855,.024,0,-.049)
      if(near){
        part(box,cream,0,y-.064,z-.061,.017,.043,.014)
        for(const k of [-1,1])part(box,t,k*w*.618,.106,z+.005,.094,.021,.021,-k*.5,.24)
      }
    }else if(type===14){
      for(const k of [-1,1]){
        part(box,k===1?t:cream,k*w*.253,y*.727+k*.057,z-.013,w*1.219,.048,.02,.559,0,k*-.119)
      }
      part(tube,t,0,.112,-.009,w*.994,.038,-z*1.03)
      part(globe,t,-w*.852,.121,z*.51,.039,.036,.04)
      if(near)for(const k of [-1,1])part(globe,k===1?cream:t,-w*.866+.025*k,.055,z*.5,.024,.087,.019,k*.3)
    }else if(type===15){
      for(const k of [-1,1]){
        part(box,t,k*.059,y-.035,z-.008,.033,.166,.019,-k*.766)
        part(box,t,k*(w*.869),y*.644,-.023,.032,y*.674,.097,-k*.147,.022)
        if(near){
          part(box,cream,.048*k,y*.527,-z*.969,.051,.143,.016,-.105)
          part(box,cream,k*w*.761,y*.365,z*.582,.017,y*.477,.018,k*.035)
        }
      }
      part(band,t,0,.062,-.005,w*.944,.029,-z)
    }else if(type===16){
      part(box,midnight,0,y*.68,-z*.868,w*1.766,.207,.057,0,-.157)
      for(const k of [-1,1]){
        part(box,t,k*w*.38,y*.796,z-.023,w*.476,.224,.036,-k*.833)
        part(box,cream,k*w*.33,y*.788,z-.043,.019,.228,.012,-k*.833)
        part(box,cream,k*w*.574,y*.69,-z-.003,.017,.163,.013)
        if(near)part(globe,t,k*.033,y*.506,z-.031,.034,.088,.016,k*.371)
      }
      part(globe,gold,0,y*.642,z-.057,.036,.033,.015)
    }else if(type===8){
      part(box,midnight,0,.189,z-.014,.018,y*.874,.014,0,-.084)
      if(near){
        for(const k of [-1,1]){
          part(box,dark,k*w*.42,y-.118,z-.018,w*.562,.089,.018)
          part(box,t,k*w*.42,y-.08,z-.029,w*.562,.019,.011)
          part(box,cream,k*w*.45,.088,z-.012,.069,.023,.019,k*.28)
        }
      }
    }else if(type===9){
      for(let i=0;i<4;i++){
        const v=.128+.056*i
        part(band,[t,cream,dark,t][i],0,v,-.012,w*(.871+i*.033),.034+i*.002,-z*(1.017+.024*i))
      }
      if(near)part(tube,t,0,y+.038,-.006,.106,.084,.09)
    }else if(type===10){
      part(tube,t,0,.046,-.01,w*.932,.052,-z*.956)
      if(near)part(hoop,t,0,y*.604,z-.014,.071,.071,.036)
    }else if(type===11){
      part(box,dark,0,y*.51,z-.016,w*1.48,y*.718,.026,0,-.032)
      for(const k of [-1,1]){
        part(box,t,k*w*.524,y*.711,z-.04,.039,y*.545,.021,-.21*k)
        part(box,midnight,k*w*.398,y*.381,z-.048,w*.634,.114,.052)
        if(near){
          part(box,c,k*w*.398,y*.454,z-.068,w*.604,.031,.03)
          part(box,silver,k*w*.398,y*.38,z-.075,.019,.036,.012)
        }
      }
    }else if(type===12){
      part(box,cream,0,y*.578,z-.004,w*1.61,y*.54,.022)
      for(const k of [-1,1])part(box,t,k*w*.526,y*.768,z-.039,.087,y*.476,.034,-k*.347)
    }
    if(!near)return
    if(l.ears===6){
      for(const k of [-1,1])for(let j=0;j<6;j++)part(hoop,silver,k*(.079-.014*j),y+.007-j*.023,z-.049,.014,.021,.009,k*-.687)
    }else if(l.ears===7)for(let j=-5;j<=5;j++){
      part(globe,cream,j*.016,y-.066+.063*(j/5)**2,z-.036+.027*(j/5)**2,.012,.012,.01)
    }
    const name=l.logo,a=.08,Y=y*.537,Z=z-(type===11?.086:type===13||type===16?.071:.037)
    if(!name||type<=7)return // fitted patches for these cuts are part of the cloth shader
    const badge=t===c?cream:t
    if(name===1)for(const k of [-1,1])part(box,badge,a*k*.242,Y,Z,.021,.086,.01,-.354)
    if(name===2)star(badge,0,Y,Z,.065)
    if(name===3)for(const k of [-1,1])part(box,badge,a*k*.101,Y+.022*k,Z,.024,.082,.012,-.62)
    if(name===4){
      part(box,midnight,0,Y,Z,.162,.051,.016);part(box,badge,0,Y,Z-.01,.135,.008,.008)
      part(box,cream,.03,Y,Z-.019,.036,.039,.014)
    }
    if(name===5)for(const k of [-1,1])part(globe,badge,k*.018,Y,Z,.035,.056,.013,-k*.62)
  }
  function wristwear(p,k,elbow,wrist,rad){
    const n=p.look.wrist
    if(!n)return
    if(n===2&&k>0)return
    line(n===4?glowTube:tube,n===1?p.shoes:n===2?midnight:n===4?p.accent:silver,elbow,wrist,rad*1.077,.14,.963,.004)
    if(n===2&&p.near)part(globe,gold,wrist.x-.018,wrist.y+.039,wrist.z-.029,.034,.043,.03)
    if(n===3&&p.near)line(tube,midnight,elbow,wrist,rad*1.1,.059,.91,.003)
  }
  return {faceArt,hairstyle,millinery,eyewear,earrings,torso,wristwear}
}
