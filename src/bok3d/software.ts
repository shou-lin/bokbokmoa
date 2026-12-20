// Z-buffer fallback for browsers where GPU acceleration is disabled. Uses the same
// articulated meshes and lighting, with a capped pixel budget and idle frame rate.
import type { Geometry } from './mesh';
export function rasterizer(maxVertices:number) {
  const projected = new Float32Array(maxVertices*6);
  let depth = new Float32Array(0);
  let rgba:Uint8ClampedArray;
  let size=0;
  function start(width:number, data:Uint8ClampedArray) {
    size=width;
    if(depth.length!==size*size)depth=new Float32Array(size*size);
    depth.fill(-3);rgba=data;data.fill(0);
  }
  function draw(g:Geometry,m:Float32Array) {
    const p=projected,src=g.vertices,ix=g.indices;
    for(let i=0,j=0;i<src.length;i+=10,j+=6){
      const x=src[i],y=src[i+1],z=src[i+2];
      p[j]=(1+m[0]*x+m[4]*y+m[8]*z+m[12])*size*.5;
      p[j+1]=(1-m[1]*x-m[5]*y-m[9]*z-m[13])*size*.5;
      p[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
      const a=src[i+3],b=src[i+4],c=src[i+5];
      const nx=m[0]*a+m[4]*b+m[8]*c,ny=m[1]*a+m[5]*b+m[9]*c,nz=m[2]*a+m[6]*b+m[10]*c;
      const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz+.000001);
      const lit=Math.max(0,(-.42*nx+.658*ny+.624*nz)*inv*.64+.36);
      const edge=1-Math.abs(nz)*inv;
      let shine=Math.max(0,(-.234*nx+.366*ny+.901*nz)*inv);
      for(let t=0;t<5;t++)shine*=shine;
      const glow=.34*edge*edge*edge*Math.max(0,ny*inv+.22)+src[i+9]*shine;
      p[j+3]=(src[i+6]*(.68+.44*lit)+glow)*255;
      p[j+4]=(src[i+7]*(.56+.54*lit)+.88*glow)*255;
      p[j+5]=(src[i+8]*(.53+.57*lit)+.69*glow)*255;
    }
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i]*6,b=ix[i+1]*6,c=ix[i+2]*6,x=p[a],y=p[a+1];
      const bx=p[b]-x,by=p[b+1]-y,cx=p[c]-x,cy=p[c+1]-y;
      const area=bx*cy-by*cx;
      if(Math.abs(area)<.00001)continue;
      const x0=Math.max(0,Math.ceil(Math.min(x,p[b],p[c]))),x1=Math.min(size-1,Math.floor(Math.max(x,p[b],p[c])));
      const y0=Math.max(0,Math.ceil(Math.min(y,p[b+1],p[c+1]))),y1=Math.min(size-1,Math.floor(Math.max(y,p[b+1],p[c+1])));
      for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++){
        const s=((u-x)*cy-(v-y)*cx)/area;
        if(s<0)continue;
        const t=((v-y)*bx-(u-x)*by)/area;
        if(t<0||s+t>1)continue;
        const r=1-s-t,d=r*p[a+2]+s*p[b+2]+t*p[c+2],k=v*size+u;
        if(depth[k]>=d)continue;
        depth[k]=d;
        for(let l=3;l<6;l++)rgba[k*4+l-3]=r*p[a+l]+s*p[b+l]+t*p[c+l];
        rgba[k*4+3]=255;
      }
    }
  }
  return {start,draw};
}
