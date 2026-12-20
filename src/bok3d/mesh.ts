// Object-space geometry. +Z faces the viewer, one unit is half the stage width.
export type V = [number, number, number];
export const { sin, cos, PI, sqrt, exp, abs, hypot } = Math;
export const add = (a:V,b:V):V => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const mul = (v:V,k:number):V => [v[0]*k,v[1]*k,v[2]*k];
export const sub = (a:V,b:V):V => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mix = (a:V,b:V,t:number) => add(mul(a,1-t),mul(b,t));
export const cross = (a:V,b:V):V => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = (v:V) => mul(v,1/(hypot(...v)||1));
export const color = (hex:number):V => [(hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255];
export const limit = (n:number) => Math.min(1,Math.max(n,0));
export const smooth = (n:number) => {const t=limit(n);return t*t*(3-2*t)};
export const bell = (n:number) => exp(-n*n);
type Surface = (u:number,v:number)=>V;
type Dye = number | ((p:V,u:number,v:number)=>V);
export type Geometry = { vertices:Float32Array; indices:Uint16Array };
export class Mesh {
  private data:number[]=[];
  private idx:number[]=[];
  private seed=42;
  private random(){this.seed=Math.imul(1664525,this.seed)+1013904223|0;return (this.seed>>>0)/4294967296}
  finish():Geometry {
    if(this.data.length/10>65535)throw Error('Mesh too large');
    return {vertices:new Float32Array(this.data),indices:new Uint16Array(this.idx)};
  }
  surface(n:number,m:number,point:Surface,dye:Dye,shine=.04,hairs=0,length=.023){
    const base=this.data.length/10;
    const normal=(u:number,v:number)=>{
      const dx=sub(point(u+.0001,v),point(u-.0001,v));
      const dy=sub(point(u,v+.0001),point(u,v-.0001));
      return unit(cross(dx,dy));
    };
    const paint=typeof dye==='number'?()=>color(dye):dye;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=.00001+.99998*j/m,p=point(u,v);
      this.data.push(...p,...normal(u,v),...paint(p,u,v),shine);
      if(i<n&&j<m){const a=base+j*(n+1)+i;this.idx.push(a,a+1,a+n+1,a+n+1,a+1,a+n+2)}
    }
    // Individual short tapered guard hairs, growing out from the curved surface.
    for(let i=0;i<hairs;i++){
      const u=this.random(),v=.04+.92*this.random(),p=point(u,v),a=normal(u,v);
      const dir=unit([a[0]*1.6+.45*(this.random()-.5),a[1]-.28,a[2]*.44]);
      const side=mul(unit(cross(dir,[.3,this.random(),1])),length*.13);
      const c=mul(paint(p,u,v),.82+this.random()*.32);
      const root=add(p,mul(a,-.002)),tip=add(p,mul(dir,length*(.35+this.random())));
      const k=this.data.length/10;
      this.data.push(...sub(root,side),...a,...c,shine,...add(root,side),...a,...c,shine,...tip,...a,...mul(c,1.18),shine);
      this.idx.push(k,k+1,k+2);
    }
  }
  oval(p:V,r:V,dye:Dye,shine=.05,roll=0,n=24,hairs=0){
    this.surface(n,n/2,(u,v)=>{
      const b=(v-.5)*PI,x=r[0]*sin(2*PI*u)*cos(b),y=r[1]*sin(b);
      return add(p,[x*cos(roll)-y*sin(roll),y*cos(roll)+x*sin(roll),r[2]*cos(2*PI*u)*cos(b)]);
    },dye,shine,hairs);
  }
  tube(curve:(t:number)=>V,r:number|((t:number)=>number),dye:Dye,shine=.08,m=18,n=10,hairs=0){
    this.surface(n,m,(u,t)=>{
      const axis=unit(sub(curve(t+.0001),curve(t-.0001)));
      const a=unit(cross([0,0,1],axis)),b=cross(axis,a);
      return add(curve(t),mul(add(mul(a,cos(2*PI*u)),mul(b,sin(2*PI*u))),typeof r==='number'?r:r(t)));
    },dye,shine,hairs,.035);
  }
  stroke(a:V,b:V,r:number,dye:number,shine=.25){
    this.tube(t=>mix(a,b,t),r,dye,shine,3,9);
    this.oval(a,[r,r,r],dye,shine,0,10);this.oval(b,[r,r,r],dye,shine,0,10);
  }
}
