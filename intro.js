export const INTRO_DURATION=5.8;
const clamp=value=>Math.max(0,Math.min(1,value));
export function introFrame(age,reduced=false){
  const progress=clamp((age-.18)/(reduced?.55:4.85));
  const tailFade=1-clamp((age-5.03)/.77);
  return {progress,reveal:clamp(progress+.025),beamAlpha:reduced?0:tailFade,complete:age>=(reduced?.8:INTRO_DURATION),landed:progress>=1};
}
export function beamPoint(progress){
  const p=clamp(progress),angle=p*Math.PI*2*5.25+.4,radius=3.98*Math.pow(1-p,.93)+.045;
  return {x:Math.cos(angle)*radius,y:.12+8.73*p,z:Math.sin(angle)*radius};
}
