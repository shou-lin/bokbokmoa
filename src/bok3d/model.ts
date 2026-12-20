import { type V, Mesh, color, mix, mul, sin, cos, PI, abs, smooth, sqrt } from './mesh';
const fur=0x9c5930, gold=0xffc245, ivory=0xffebcd, red=0xbd1522;
const sides=[-1,1];
function tail(){
  const m=new Mesh();
  // Root at the sacrum, spine curves up and curls back in towards the tip.
  const spine=(t:number):V=>{
    const a=t*4.98-.86;
    const radius=.416*(1-.83*t);
    return [.372+.08*t+radius*sin(a),-.65-radius*cos(a)-.02*t,-.40-.16*sin(t*PI)+.19*cos(a)+.08*(1-t)**4];
  };
  m.tube(spine,t=>.23*(.76+.28*sin(t*PI))*sqrt(Math.max(0,(1-t**10)*Math.min(1,t*12))),
    (_,u,t)=>mix(color(0x84411e),color(0xd38a4a),.42+.16*cos(6*PI*u)+.32*t),.03,100,44,6500);
  return m.finish();
}
function body(){
  const m=new Mesh();
  // The hem flares out over the trousers. Keep the entire back continuous.
  m.surface(96,64,(u,t)=>{
    const a=2*PI*u;
    const hem=1+.008*cos(7*t*PI)+.017*sin(6*a+5*t);
    const r=(.483-.058*sin(t*PI)-.041*t-.105*t**5)*hem;
    return [r*sin(a),-1.034+.79*t+.043*sin(a)**2*(1-t)**2, r*.82*cos(a)];
  },([,y])=>mul(color(0x475334),.84+.16*smooth((1.04+y)*28)),.025);
  m.oval([0,-.99,0],[.465,.047,.378],0x343a26);
  m.oval([0,-.341,0],[.375,.098,.297],ivory);
  for(const s of sides){
    // Tangent sleeves with a turned cuff, separate from the mobile hands.
    const elbow=(t:number):V=>[s*(.322+.075*sin(PI*t)-.009*t),-.452-.186*sin(t*1.71),-.002+.48*Math.max(0,t)**1.19];
    m.tube(elbow,t=>.149+.017*sin(PI*t)+.004*sin(22*t),ivory,.022,54,40);
    m.tube(t=>elbow(.89+.114*t),t=>.153+.006*sin(t*PI),0xffe6c8,.025,14,40);
    m.oval(elbow(.012),[.142,.154,.146],ivory,.02,0,38);
    m.oval([s*.154,-.411,.309],[.049,.221,.043],ivory,.035,-s*.88);
    m.oval([s*.17,-.442,.31],[.044,.22,.035],0x344331,.04,-s*.88);
  }
  return m.finish();
}
function legs(){
  const m=new Mesh();
  for(const s of sides){
    m.surface(56,40,(u,v)=>{
      const a=2*PI*u,b=PI*(v-.5),d=sin(b);
      const r=cos(b)*(.238+.026*cos(b*2)+.011*sin(8*a+2*b)+.003*sin(11*b+4*a));
      return [s*.207+r*sin(a),-1.07+.236*d,r*1.11*cos(a)];
    },ivory,.014);
    m.oval([s*.19,-1.248,.01],[.154,.05,.173],0xf5d8af,.025,0,32);
    m.oval([s*.19,-1.31,.069],[.135,.068,.181],fur,.024,0,32,440);
    for(let i=-1;i<=1;i++)m.oval([s*.19+.068*i,-1.32,.205-.02*abs(i)],[.048,.055,.077],0xad632f,.02,0,24,140);
  }
  return m.finish();
}
function paw(s:number){
  const m=new Mesh();
  m.oval([s*.05,-.032,-.115],[.147,.143,.162],ivory,.033,-s*.25,36);
  m.oval([0,0,0],[.104,.114,.115],fur,.018,0,30,410);
  for(let i=-1;i<=1;i++)m.oval([s*.006,.069*i,.074-.009*abs(i)],[.084,.039,.046],0xb26d3a,.021,s*.09*i,24,110);
  return m.finish();
}
function pouch(){
  const m=new Mesh();
  m.surface(96,54,(u,v)=>{
    const a=2*PI*u;
    const r=(.31*sqrt(Math.max(0,1-((v-.36)/.40)**2))*(1-smooth((v-.56)*6))+.126*smooth((v-.56)*6)+.071*smooth((v-.8)*5))*(1+(.02+.056*smooth((v-.42)*2))*cos(11*a));
    return [sin(a)*r,(v-.5)*.593+.01*cos(a*11)*v**8,r*cos(a)*.86];
  },(_,u,v)=>mul(color(0xe81923),(.86+.105*cos(22*PI*u))*(.84+.16*sin(PI*v))),.14);
  m.oval([0,.273,0],[.151,.012,.134],0x720914);
  for(let i=0;i<2;i++)m.tube(t=>[.146*sin(t*PI*2),.16+i*.023+.004*sin(t*PI*28),.128*cos(t*PI*2)],.016,gold,.42,100);
  for(const s of sides){
    m.tube(t=>[s*(.01+.176*sin(PI*t)),.17+.038*sin(PI*t*2)+.034*sin(t*PI),.149+.035*t],.015,gold,.44,32);
    m.tube(t=>[s*(.03+.237*t),.165-.13*t*t,.151+.047*sin(t*PI)],.012,gold,.44);
    m.oval([s*.257,.042,.163],[.044,.045,.043],gold,.38);
    m.oval([s*.257,.042,.179],[.033,.034,.032],red,.25);
    for(let i=-3;i<=3;i++)m.tube(t=>[s*(.257+.047*t*t)+.011*i*(.47+t),.01-.222*t,.165+.022*t],.009,i%2?0xea8f1e:gold,.32,8,6);
  }
  m.oval([0,.17,.174],[.038,.032,.035],gold,.42);
  // Raised gold embroidery follows the bulge of the silk.
  const paths=[[-5,5,-4,4],[-6,2,-3,2],[-3,2,-6,-2],[-4.4,0,-4.4,-5],[-4,0,-2.7,-1.5],[-1,5,5,5],
    [-1,3,5,3],[5,3,5,.6],[5,.6,-1,.6],[-1,.6,-1,3],[-1.5,-1,5.5,-1],[5.5,-1,5.5,-5.4],[5.5,-5.4,-1.5,-5.4],[-1.5,-5.4,-1.5,-1],[2,-1,2,-5.4],[-1.5,-3.2,5.5,-3.2]];
  function stitch(x:number,y:number):V{
    const a=x*.023,b=y*.022-.047;
    return [a,b,.283-.92*a*a-1.52*(b+.086)**2];
  }
  for(const [a,b,c,d] of paths)for(let j=0;j<2;j++)m.stroke(stitch(a+(c-a)*j/2,b+(d-b)*j/2),stitch(a+(c-a)*(j+1)/2,b+(d-b)*(j+1)/2),.013,gold,.37);
  return m.finish();
}
// Globe and corneal surface are separate from the fur. The eye frame pivots
// through its optical centre, so looking sideways preserves the circular section.
function eye(){
  const m=new Mesh();
  m.oval([0,0,0],[.181,.181,.181],([x,y,z])=>{
    const radius=sqrt(x*x+y*y);
    if(z<0 || radius>.113)return color(0xffead5);
    if(radius<.073)return color(0x201213);
    return mix(color(0x301711),color(0xa25723),smooth(.42-y*6));
  },.48,0,80);
  return m.finish();
}
export function model(head:ReturnType<Mesh["finish"]>){return {tail:tail(),body:body(),legs:legs(),head,eye:eye(),left:paw(-1),right:paw(1),pouch:pouch()}}
