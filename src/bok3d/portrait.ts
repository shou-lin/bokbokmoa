import { Mesh, type V, sin, cos, PI, abs, smooth, bell, mix, mul } from './mesh';

export type Pixels=(x:number,y:number)=>V;
// The original frontal photograph supplies the face. Side and rear views provide
// the colors hidden from the frontal camera. Coordinates are in the source plates.
export function portrait(front:Pixels,atlas:Pixels){
  const m=new Mesh();
  const unit=.00251;
  function sample([x,y,z]:V):V{
    const dx=x/unit, sy=323-y/unit;
    const real=front(189+dx*.577,174+(sy-328)*.566);
    const face=atlas(316+dx*.962,sy);
    const identity=smooth((504-sy)/38)*smooth((254-abs(dx))/50)*smooth((sy-88)/28);
    const back=atlas(941-dx*.926,627+sy);
    const profile=x<0?atlas(324-z*318,627+sy):atlas(910+z*318,sy);
    const side=mix(profile,back,smooth((-z-.03)*4.3));
    const photo=mix(side,mix(face,real,identity),smooth((z-.065)*5));
    return mul(photo,1.065);
  }
  m.surface(224,148,(u,v)=>{
    const a=2*PI*u,b=(v-.5)*PI,d=sin(b),y=d*.588;
    const cheeks=bell((d+.51)*2.42);
    const x=.644*sin(a)*cos(b)*(1+.192*cheeks-.09*d+.132*bell((d+.79)*6));
    // Projecting the fur alone onto a sphere flattens a chipmunk's face.
    // Sculpt the paired cheek pouches, brow ridges, eye domes, muzzle pads and chin.
    const dx=abs(x), f=smooth(cos(a)*2.4);
    const snout=bell(x*3.6)*bell((y+.194)*5.8);
    const pads=bell((dx-.069)*15)*bell((y+.192)*14);
    const nose=bell(x*17)*bell((y+.143)*22);
    const orbit=bell((dx-.314)*6.3)*bell((y+.014)*6.8);
    const ring=Math.hypot((dx-.31)/.142,(y+.016)/.125);
    const globe=.441+Math.sqrt(Math.max(.00064,.181**2-(dx-.282)**2-(y+.016)**2));
    const brow=bell((dx-.335)*5.2)*bell((y-.132)*11);
    const jowl=bell((dx-.415)*3.4)*bell((y+.23)*5.9);
    const chin=bell(x*3.55)*bell((y+.383)*8);
    const z=.598*cos(b)*cos(a)+f*(.122*snout+.040*pads+.050*nose
      +.041*brow-.041*orbit+.115*jowl+.164*chin+.062*cheeks
      -.057*bell(x*7.5)*bell((y+.28)*14));
    // The eyelid follows the sphere around its entire rim. Recess the socket
    // inside the rim and join it smoothly to the cheek and brow outside it.
    const corner=smooth((dx-.432)/.081)*bell((y+.016)*10);
    const lid=globe+.013*(smooth((ring-.865)/.20)*2-1)-.038*(1-smooth((ring-.48)/.5))+.013*corner;
    return [x,y,z+(lid-z)*smooth(cos(a)*3)*(1-smooth((ring-1.02)/.34))];
  },sample,.012,3500,.017);
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      m.tube(t=>[s*(.121+.46*t),-.203-.016*i+(.16-.086*i)*t-.079*t*t,.724-.084*t-.248*t*t],
        t=>.0018*(1-.87*t),0xb8825e,0,18,6);
    }
    m.oval([s*.458,.432,-.072],[.182,.262,.161],([x,y,z])=>{
      const a=(abs(x)-.447)*268, b=(.454-y)*282;
      const inside=atlas(s<0?140-a:487+a,133+b);
      const outside=atlas(s<0?1119+a:772-a,756+b);
      return mix(outside,inside,smooth((z+.083)*12));
    },.008,-s*.38,56,630);
  }
  return m.finish();
}
