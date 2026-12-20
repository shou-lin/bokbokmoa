import { type Geometry, type V, add, sin, cos, mul, mix } from './mesh';
import { rasterizer } from './software';
import { model } from './model';
import { portrait, type Pixels } from './portrait';
import front from '../assets/bokjji/original.png';
import pouch from '../assets/bokjji/pouch.png';
import views from '../assets/bokjji/views.png';

import turnaround from '../assets/bokjji/turnaround.png';

type Part = keyof ReturnType<typeof model>;
type Transform = [V,V,V,V];
function transform(center:V, yaw=0,pitch=0,roll=0,scale:V=[1,1,1]):Transform{
  const x=cos(pitch),u=sin(pitch),y=cos(yaw),v=sin(yaw),z=cos(roll),w=sin(roll);
  return [mul([y*z,y*w,-v],scale[0]),mul([u*v*z-x*w,u*v*w+x*z,u*y],scale[1]),mul([x*v*z+u*w,x*v*w-u*z,x*y],scale[2]),center];
}
export type Pose={lookX?:number;lookY?:number;surprise?:number;blink:number;x:number;y:number;reach:number;bagX:number;bagY:number;bounce:number;time:number;hug:number};
export function pose(m:Pose,draw:(part:Part,matrix:Transform)=>void){
  const {x,y,reach:r,bagX,bagY,bounce,time:t,hug}=m;
  const breath=.009*sin(t*2.36)+bounce*.035;
  const torso:V=[0,breath,0];
  draw('tail',transform([.005,breath,0],.085*sin(t*1.75),0,.057*sin(t*1.46)));
  draw('legs',transform([0,0,0]));
  draw('body',transform(torso));
  // Ear envelope is contained in the stage even during a nod or a pat.
  const yaw=.33*x,pitch=(y>0?.116:.165)*y+.025*hug+.033*bounce;
  const head=transform([.026*x,.189+breath+.019*r+.024*Math.max(0,y)-.018*Math.abs(x),.035],yaw,pitch,-.027*x+.063*hug,[.942,.938,.942]);
  draw('head',head);
  for(const side of [-1,1]){
    const center=add(head[3],add(mul(head[0],side*.282),add(mul(head[1],-.016),mul(head[2],.441))));
    // The spherical eyeball never scales on gaze or blink.
    draw('eye',transform(center,yaw,pitch,-.027*x+.063*hug,[.942,.938,.942]));
  }
  // Compensate perspective at the grip so that the knot stays under the pointer.
  const depth=.581+.62*r;
  const factor=(1-.111*depth)/.97;
  const size=(1-.275*r)*factor;
  const bag:V=[bagX*factor,bagY*factor+breath*(1-r)+.02*hug,depth];
  draw('pouch',transform(bag,-.34*bagX,-.025,-.14*bagX,[size,size,size]));
  for(const s of [-1,1]){
    const hand=mix([s*(.282-.034*hug),-.624+breath+.031*hug,.635+.068*hug],
      [s*.305+bagX*.235,-.423+bagY*.11+breath,.616+.071*Math.abs(bagX)],r);
    draw(s===1?'right':'left',transform(hand,-s*.22,-.32*r,s*(.12+.49*r)+bagX*r*.28));
  }
}

const vertex=`
attribute vec3 position,normal,paint;
attribute float sheen;
uniform mat4 matrix;
uniform highp int part;
// startle, cheek lift, ear flick, breath
uniform vec4 expression;
varying vec3 rgb;
varying vec3 local;
varying vec3 direction;
varying vec3 world;
varying float baseRed;
void main(){
  baseRed=paint.r;
  local=position;

  vec3 q=position;
  if(part==1){
    // Local expression weights deform the muzzle, jawline and brows in 3D.
    // Keep the corners of each eye anchored to the spherical socket.
    float sx=abs(q.x);
    float front=smoothstep(.20,.44,q.z);
    float jaw=(1.-smoothstep(.07,.28,sx))*smoothstep(.183,.3,-q.y)*front;
    float cheek=smoothstep(.14,.30,sx)*smoothstep(.12,.28,-q.y)*front;
    float brow=smoothstep(.096,.22,q.y)*(1.-smoothstep(.31,.43,q.y))*front;
    float ear=smoothstep(.345,.627,q.y)*smoothstep(.25,.435,sx);
    q.x-=jaw*q.x*.31*expression.x;
    q.y+=jaw*(.042*expression.y-.026*expression.x);
    q.z+=jaw*(.021*expression.x-.014*expression.y);
    q.y+=brow*(.025+(.36-sx)*.25)*expression.x;
    q.z+=brow*.017*expression.x;
    q.y+=cheek*(.024*expression.y-.012*expression.x);
    q.z+=cheek*.017*expression.y;
    q.x+=ear*sign(q.x)*(.061*expression.x+.037*expression.z);
    q.y-=ear*(.043*expression.x+.026*expression.z);
    q.z+=ear*(.047*expression.z-.061*expression.x);
  }
  if(part==2)q.z+=.012*expression.w*smoothstep(.10,.31,q.z);
  vec3 p=(matrix*vec4(q,1.)).xyz;
  vec3 n=normalize(mat3(matrix)*normal);
  direction=n; world=p;
  vec3 light=normalize(vec3(-.5,.78,.74));
  float lit=max(0.,dot(n,light)*.64+.36);
  float rim=pow(1.-abs(n.z),3.)*max(0.,n.y+.22);
  float shine=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),32.);
  vec3 ambient=vec3(.68,.56,.53)+vec3(.44,.54,.57)*lit;
  rgb=paint*ambient+vec3(1.,.88,.69)*(.34*rim+sheen*shine);
  // A short portrait lens gives the muzzle and reaching paws parallax.
  gl_Position=vec4(.97*p.x,.97*p.y,-p.z*.42,1.-.111*p.z);
}`;
// Project the source photographs per fragment. The original eyes, fur, fabric and
// embroidery are sampled directly at full resolution, independent of mesh density.
const fragment=`
precision highp float;
varying vec3 rgb;
varying vec3 local;
varying vec3 direction;
varying vec3 world;
varying float baseRed;
uniform mat4 matrix;
uniform sampler2D original;
uniform sampler2D silk;
uniform sampler2D plates;
uniform sampler2D furMap;
vec3 fabric(vec2 uv){return texture2D(plates,uv/1254.).rgb;}
uniform highp int part;
uniform vec4 expression;
uniform vec3 chin;
uniform vec3 gaze;
uniform float side;
uniform float freeBag;

float gaussian(vec2 d){return exp(-dot(d,d));}
void main(){
  vec3 col=rgb;
  vec3 n=normalize(direction);
  vec3 light=normalize(vec3(-.55,.89,.84));
  vec3 view=normalize(vec3(0.,0.,9.)-world);
  vec3 halfway=normalize(view+light);
  float incidence=clamp(dot(n,light),-1.,1.);
  float facing=abs(dot(n,view));
  float grazing=pow(1.-min(1.,facing),3.);
  float spec=max(0.,dot(n,halfway));
  float neckShadow=gaussian((world.xy-chin.xy-vec2(.045,-.30))*vec2(1.53,2.7));
  float headShadow=neckShadow*(1.-smoothstep(.22,.63,world.z-chin.z));
  if(part==6){
    // Recess the iris behind the tear film. Keep highlights in view space.
    // The iris sits behind the cornea. Approximate refraction for grazing views.
    float lens=smoothstep(.48,.98,side*dot(view,normalize(mat3(matrix)[0])));
    vec3 axis=normalize(vec3(gaze.xy+vec2((.072+.37*lens)*side,-.021),1.));
    vec3 here=normalize(local);
    vec3 tangent=here-axis*dot(here,axis);
    float r=length(tangent)*(1.53-.085*lens+.076*expression.x);
    float angle=atan(tangent.y,tangent.x);
    float fiber=.072*sin(61.*angle+3.*r)+.044*cos(119.*angle-6.*r);
    float bright=clamp(.46-here.y*1.11+.11*here.x+fiber,.0,1.);
    vec3 iris=mix(vec3(.18,.074,.026),vec3(.64,.326,.112),bright);
    iris*=.61+.39*smoothstep(.6,.85,r);
    iris*=1.-.62*smoothstep(.89,1.,r);
    iris=mix(vec3(.049,.023,.029),iris,smoothstep(.686,.705,r));
    float lid=length(vec2((local.x-side*.028)/.142,local.y/.125));
    vec3 sclera=mix(vec3(.74,.51,.37),vec3(1.,.96,.905),smoothstep(.15,.85,facing));
    col=mix(iris,sclera,max(smoothstep(.986,1.015,r),step(here.z,0.)));
    col*=1.-.38*smoothstep(.78,1.09,lid);
    col*=1.-.28*smoothstep(.12,.71,here.y);
    vec3 ref=reflect(-view,n);
    float gloss=pow(spec,20.)*.12+.11*pow(1.-facing,2.);
    float windowGlint=smoothstep(.969,.99,dot(ref,normalize(vec3(-.45,.64,1.))));
    float pinGlint=smoothstep(.993,.999,dot(ref,normalize(vec3(.36,.82,1.))));
    col+=vec3(.88,.94,1.)*(gloss+windowGlint*.97+pinGlint*.39);
    float lidY=mix(.12-.017*expression.y+.011*expression.x,-.006,gaze.z)-.28*local.x*local.x;
    float cap=local.y-lidY;
    vec2 skinUV=vec2(189.+(local.x+side*.306)*220.,129.-local.y*86.);
    vec3 eyelid=texture2D(original,skinUV/vec2(390.,410.)).rgb;
    col=mix(col,eyelid*(.87+.15*incidence),smoothstep(-.004,.004,cap));
    col*=1.-.79*exp(-pow(abs(cap)*123.,2.));
    float bottom=mix(-.091-.015*expression.x+.012*expression.y,-.01,gaze.z)+.29*local.x*local.x;
    vec2 lower=vec2(189.+(local.x+side*.306)*201.,218.-(local.y+.09)*116.);
    vec3 cheek=texture2D(original,lower/vec2(390.,410.)).rgb;
    col=mix(col,cheek*(.94+.096*incidence),smoothstep(-.008,.005,bottom-local.y));
    col*=1.-.49*gaze.z*exp(-pow(abs(local.y+.009)*178.,2.));
    // Cover any exposed slivers outside the eye opening at shallow angles.
    float rim=1.-smoothstep(.91,1.015,lid);
    vec3 surround=mix(cheek,eyelid,smoothstep(-.097,-.043,local.y));
    col=mix(surround*(.85+.13*incidence),col,rim);
  }else if(part==1){
    // Orthographic side and rear UVs persist in model space as the camera turns.
    float sx=abs(local.x);
    float sy=323.-local.y*398.;
    vec2 flank=local.x<0.?vec2(324.-local.z*318.,627.+sy):vec2(910.+local.z*318.,sy);
    vec2 rear=vec2(941.-local.x*368.,627.+sy);
    vec3 sideFur=texture2D(furMap,flank/1254.).rgb;
    vec3 backFur=texture2D(furMap,rear/1254.).rgb;
    float outer=smoothstep(.40,.55,sx)*(1.-smoothstep(.05,.205,local.z));
    float back=smoothstep(.015,.35,-local.z);
    float hairline=1.-smoothstep(.504,.595,local.y);
    float cap=1.-smoothstep(.395,.51,local.y)*smoothstep(.27,.41,sx);
    float border=1.-smoothstep(.48,.568,-local.y);
    col=mix(col,mix(sideFur,backFur,back),max(back,outer)*hairline*cap*border*.95);
    vec2 coord=vec2(189.+local.x*229.,170.-local.y*225.);
    vec4 tex=texture2D(original,coord/vec2(390.,410.));
    float edge=smoothstep(.10,.92,tex.a);
    float cheek=1.-smoothstep(277.,299.,coord.y);
    float face=smoothstep(-.05,.22,local.z);
    float ear=smoothstep(.30,.42,abs(local.x))*smoothstep(.20,.41,local.y)*smoothstep(-.14,-.035,local.z);
    col=mix(col,tex.rgb,edge*cheek*max(face,ear));
    // Keep the original flat eye from showing through the lower orbit.
    float orbital=length((vec2(sx,local.y)-vec2(.31,-.016))/vec2(.142,.125));
    float inner=(1.-smoothstep(.98,1.23,orbital))*smoothstep(.32,.44,local.z);
    vec3 browFur=texture2D(original,vec2(coord.x,129.)/vec2(390.,410.)).rgb;
    vec3 cheekFur=texture2D(original,vec2(coord.x,219.)/vec2(390.,410.)).rgb;
    col=mix(col,mix(cheekFur,browFur,smoothstep(-.102,-.05,local.y)),inner);
    col*=1.-.34*exp(-pow(abs(orbital-.96)*9.,2.))*inner*smoothstep(-.115,-.02,local.y);
    float nose=gaussian((local.xy-vec2(0.,-.146))*vec2(19.,35.))*step(.58,local.z);
    float bounce=clamp(.86+.21*incidence,.68,1.055);
    col*=vec3(bounce,bounce*.988,bounce*.977);
    float eyeArea=1.-smoothstep(.98,1.53,orbital);
    col+=vec3(1.,.86,.66)*grazing*max(0.,n.y+.22)*.21*(1.-eyeArea);
    col+=vec3(1.,.82,.72)*nose*.5*pow(spec,48.);
    col*=1.-.08*gaussian((world.xy-vec2(0.,-.29))*vec2(4.,10.))*(1.-freeBag);

  }else if(part==2){
    // Textile samples are isolated from the face, bag and arms in the atlas.
    float y=clamp(206.-local.y*285.,350.,499.);
    vec3 rear=fabric(vec2(962.-local.x*101.+local.z*40.,627.+y));
    vec3 lapel=fabric(vec2(clamp(317.+local.x*246.,251.,382.),clamp(205.-local.y*299.,335.,353.)));
    vec3 sleeve=fabric(vec2(961.+(abs(local.x)-.41)*108.+local.z*32.,clamp(262.-local.y*255.,390.,430.)));
    vec3 cloth=mix(rear,lapel,smoothstep(.21,.32,local.z)*(1.-smoothstep(.35,.50,-local.y)));
    float cream=smoothstep(.66,.82,baseRed);
    cloth=mix(cloth,sleeve,cream);
    col=mix(col,cloth,.81)*(.88+.16*incidence);
    col*=1.-.23*headShadow;
    col*=1.-.27*(1.-freeBag)*gaussian((world.xy-vec2(.04,-.63))*vec2(2.68,3.2));
  }else if(part==7){
    vec2 uv=vec2(317.+abs(local.x)*210.,clamp(254.-local.y*250.,526.,568.));
    vec3 pant=fabric(uv);
    vec3 toes=fabric(vec2(361.+(abs(local.x)-.19)*170.,591.-local.z*12.));
    col=mix(col,mix(pant,toes,1.-smoothstep(.74,.9,baseRed)),.70)*(.85+.2*incidence);
    col*=1.-.35*smoothstep(-1.15,-1.,local.y);
  }else if(part==5){
    vec3 sleeve=fabric(vec2(966.+local.x*117.,415.-local.y*119.));
    vec3 paw=fabric(vec2(385.+local.x*116.,438.-local.y*170.));
    float linen=smoothstep(.78,.9,baseRed);
    col=mix(col,mix(paw,sleeve,linen),.71)*(.87+.16*incidence);
    col*=1.-.2*headShadow;
  }else if(part==3){
    vec2 coord=vec2(72.+local.x*207.,76.-local.y*221.);
    vec4 tex=texture2D(silk,coord/vec2(144.,151.));
    float thread=smoothstep(.023,.16,tex.r-tex.b);
    col=mix(col,tex.rgb,smoothstep(-.005,.12,local.z)*tex.a*thread);
    col*=.89+.13*incidence;
    col+=vec3(1.,.77,.27)*.22*pow(spec,57.)*smoothstep(.37,.65,tex.g);
  }else if(part==4){
    vec2 uv=vec2(837.-(local.x-.52)*165.,1038.-(local.y+.58)*176.);
    vec3 curl=fabric(clamp(uv,vec2(764.,977.),vec2(878.,1127.)));
    vec2 profile=vec2(799.+(local.z+.52)*159.,397.-(local.y+.58)*144.);
    vec3 fluff=fabric(clamp(profile,vec2(764.,358.),vec2(857.,447.)));
    col=mix(col,mix(curl,fluff,smoothstep(.45,.83,abs(local.x-.52)*2.)),.84)*(.84+.21*incidence);
    col*=1.-.29*headShadow;
  }
  gl_FragColor=vec4(col,1.);
}`;
async function sampler(src:string){
  const image=new Image();
  image.src=src;
  await image.decode();
  const canvas=document.createElement('canvas');
  const w=canvas.width=image.naturalWidth,h=canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,w,h).data;
  const sample:Pixels=(x,y)=>{
    const offset=4*(Math.round(y)*w+Math.round(x));
    return [pixels[offset]/255,pixels[offset+1]/255,pixels[offset+2]/255];
  };
  return {sample,image};
}
type Asset={parts:ReturnType<typeof model>;face:HTMLImageElement;bag:HTMLImageElement;atlas:HTMLImageElement;fur:HTMLImageElement};
let geometry:Promise<Asset>|undefined;
export function loadModel(){
  return geometry??=Promise.all([sampler(front),sampler(views),sampler(pouch),sampler(turnaround)]).then(([f,v,b,a])=>({parts:model(portrait(f.sample,v.sample)),face:f.image,bag:b.image,atlas:a.image,fur:v.image}));
}
export function renderer(canvas:HTMLCanvasElement,asset:Asset){
  const geometry=asset.parts;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl){
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    const parts=geometry;
    const raster=rasterizer(Math.max(...Object.values(parts).map(g=>g.vertices.length/10)));
    let buffer:ImageData;
    const mat=new Float32Array(16);
    return {gpu:false,frame(m:Pose){
      if(!buffer||buffer.width!==canvas.width)buffer=ctx.createImageData(canvas.width,canvas.width);
      raster.start(buffer.width,buffer.data);
      pose(m,(k,tr)=>{
        for(let i=0;i<4;i++)mat.set(tr[i],i*4);
        raster.draw(parts[k],mat);
      });
      ctx.putImageData(buffer,0,0);
    },dispose(){}};
  }
  const program=gl.createProgram()!;
  function shader(type:number,source:string){
    const s=gl!.createShader(type)!;
    gl!.shaderSource(s,source);gl!.compileShader(s);
    if(!gl!.getShaderParameter(s,gl!.COMPILE_STATUS))throw Error(gl!.getShaderInfoLog(s)||'shader');
    gl!.attachShader(program,s);gl!.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER,vertex);shader(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'program');
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  const loc=gl.getUniformLocation(program,'matrix');
  const part=gl.getUniformLocation(program,'part');
  const chin=gl.getUniformLocation(program,'chin'),freeBag=gl.getUniformLocation(program,'freeBag');
  const expression=gl.getUniformLocation(program,'expression');
  const gaze=gl.getUniformLocation(program,'gaze'),side=gl.getUniformLocation(program,'side');
  let eyeSide=-1;
  const materials={eye:6,head:1,body:2,pouch:3,tail:4,legs:7,left:5,right:5};
  const maps=[asset.face,asset.bag,asset.atlas,asset.fur].map((image,i)=>{
    const texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program,['original','silk','plates','furMap'][i]),i);
    return texture;
  });
  const attributes=['position','normal','paint','sheen'].map(name=>gl.getAttribLocation(program,name));
  attributes.forEach(a=>gl.enableVertexAttribArray(a));
  function upload(g:Geometry){
    const v=gl!.createBuffer(),i=gl!.createBuffer();
    gl!.bindBuffer(gl!.ARRAY_BUFFER,v);gl!.bufferData(gl!.ARRAY_BUFFER,g.vertices,gl!.STATIC_DRAW);
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER,i);gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER,g.indices,gl!.STATIC_DRAW);
    return {v,i,n:g.indices.length};
  }

  const shapes=Object.fromEntries(Object.entries(geometry).map(([k,g])=>[k,upload(g)]));
  const mat=new Float32Array(16);mat[15]=1;
  function draw(k:Part,tr:Transform){
    const b=shapes[k];
    gl!.bindBuffer(gl!.ARRAY_BUFFER,b.v);gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER,b.i);
    attributes.forEach((a,i)=>gl!.vertexAttribPointer(a,i===3?1:3,gl!.FLOAT,false,40,i*12));
    for(let i=0;i<4;i++)mat.set(tr[i],i*4);
    gl!.uniformMatrix4fv(loc,false,mat);
    gl!.uniform1i(part,materials[k]);
    if(k==='eye'){gl!.uniform1f(side,eyeSide);eyeSide=-eyeSide}
    gl!.drawElements(gl!.TRIANGLES,b.n,gl!.UNSIGNED_SHORT,0);
  }
  return {gpu:true,
    frame(m:Pose){
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform3f(chin,m.x*.23,.125-.05*m.y,.095);
      gl.uniform1f(freeBag,m.reach);
      gl.uniform3f(gaze,(m.lookX??m.x)*.104,-(m.lookY??m.y)*.082,m.blink);
      const startle=m.surprise??m.reach;
      gl.uniform4f(expression,startle,Math.max(m.hug,.49*m.blink),
        .11*sin(m.time*3.11)+m.bounce+.28*startle*sin(m.time*8.),sin(m.time*2.36));
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      pose(m,draw);
    },
    dispose(){
      for(const b of Object.values(shapes)){gl.deleteBuffer(b.v);gl.deleteBuffer(b.i)}
      maps.forEach(map=>gl.deleteTexture(map));
      gl.deleteProgram(program);
    },
  };
}
