const {sin,cos,PI,min,max}=Math
const ease=v=>{const x=min(1,max(0,v));return x*x*(3-2*x)}
const follow=(s,x,y,z,weight)=>{
  s.x+=weight*(x-s.x);s.y+=weight*(y-s.y);s.z+=weight*(z-s.z)
}

// Familiar resting shapes describe personality during the quieter parts of a
// set. Their reach recedes as steps, pair contacts and musical cues take over.
export function characterMotion(p,out,body,beat,t){
  const f=p.pocket
  if(!f)return
  const lead=p.hand,main=out.wrist[lead===1?1:0],other=out.wrist[lead===1?0:1]
  const amount=p.a,track=p.tracking
  const u=PI*(beat-p.timing)*(p.half?.5:1)
  const bar=u*.5+p.phase,slow=sin(bar*.5+p.phase),swing=cos(bar+.9)
  const shift=.5+.5*sin(t*.71*p.rate+p.phase+sin(bar*.125))
  const mood=1-ease((amount-.27)/.49)
  const duo=p.echo?ease((beat-p.echo.start)*2.4)*ease((p.echo.to-beat)*2.4):0
  const alone=(1-ease(p.reaction*1.8))*(1-.73*duo)
  const level=alone*mood,reach=body.shoulder
  const hand=lead*(reach+.106)
  const wrist=f.manner
  const quiet=1-track,listen=.61+.29*shift+.07*quiet
  const sway=track*sin(u-.52+p.phase*.43)
  const lean=level*(wrist%2?1:-1)*lead*(.68+.32*slow)
  out.x+=.041*lean;out.hipRoll+=.068*lean;out.roll-=.038*lean
  out.twist+=.079*lean+.019*level*sin(t*1.6+p.phase)
  out.headRoll+=.085*level*slow
  out.headPitch+=.043*level*cos(t*1.47+p.phase)
  p.openPalm=0;p.snapHand=0
  if(wrist===0){
    // Crossed forearms, hands separated in both height and depth.
    const fold=level*ease((shift+.64)/.93)
    follow(main,-lead*.111,-.151+.014*sway,-.303,fold)
    follow(other,lead*.104,-.24,-.228,fold)
    out.headYaw-=.16*lead*fold
  }else if(wrist===1){
    // One hand in a pocket. The free hand keeps time by the shoulder.
    follow(other,-lead*(body.hip*.86+.034),-.421,-.118,level)
    follow(main,hand+.052*slow,-.068+.082*sway+.129*track*shift,-.295+.075*swing,level*listen)
    p.snapHand=level*track*(.5+.5*cos(u*2))
  }else if(wrist===2){
    // A relaxed reach to one side, opposite wrist at the collar.
    follow(main,lead*(reach+.197+.149*slow),-.249+.086*swing,-.222-.126*shift,level)
    follow(other,-lead*.09,-.052-.071*shift,-.241,level*listen)
    p.openPalm=.74*level
  }else if(wrist===3){
    // An ear-cupping gesture rises slowly, well clear of the hair.
    const cup=level*ease(shift*1.82)
    follow(main,lead*.221,.158+.016*sway,-.105,cup)
    follow(other,-hand,-.521+.083*shift,-.084,level)
    out.headRoll-=.13*lead*cup
    p.openPalm=.69*cup
  }else if(wrist===4){
    // Two light air drums, each at its own height.
    const pad=level*(.42+.54*track)
    follow(main,lead*.227,-.232+.075*cos(2*u-.28)*track,-.394,pad)
    follow(other,-lead*.109,-.166-.056*sway,-.331,pad)
    p.openPalm=.89*pad
  }else if(wrist===5){
    const draw=level*listen
    follow(main,lead*(.236+.144*swing),.017+.318*track*(.5+.5*slow),-.274,draw)
    follow(other,-lead*(.291-.103*swing),-.035+.153*sway,-.296,draw)
    p.openPalm=.92*draw
  }else if(wrist===6){
    // Reaching back keeps a loose wrist outside the hip.
    follow(main,lead*(reach+.075+.034*swing),-.474-.087*shift,.073+.087*slow,level)
    follow(other,-lead*(reach+.034),-.514+.052*slow,-.129,level)
    out.pitch+=level*.077
  }else{
    follow(main,lead*.058,-.22+.05*swing,-.263,level)
    follow(other,-lead*.115,-.322+.035*sway,-.287,level)
    out.headPitch-=.087*level
  }
  // Give some dancers a longer phrase of their own on top of a strong
  // groove. Neighbors exchange their own greetings using the normal system.
  const personal=f.solo*alone*ease((amount-.31)/.49)*ease((shift-.12)/.48)
  if(personal>.001){
    if(f.manner%3===0){
      follow(main,lead*(.198+.219*swing),.427+.094*slow,-.196-.071*sway,personal)
      out.roll-=lead*.094*personal
    }else if(f.manner%3===1){
      follow(main,lead*(.467+.095*swing),.138+.311*slow,-.266+.047*sway,personal)
      follow(other,-lead*(.463-.045*swing),.095-.285*slow,-.239-.074*sway,personal*.87)
      out.headYaw-=.195*lead*personal*slow
    }else{
      follow(main,.091*lead+.19*swing,.28+.151*slow,-.316,personal)
      follow(other,-.106*lead+.13*swing,.04-.095*slow,-.321,personal)
      out.twist+=.131*personal*swing
    }
    p.openPalm=max(p.openPalm,.88*personal)
  }
}
