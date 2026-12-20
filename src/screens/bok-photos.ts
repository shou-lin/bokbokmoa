// Rows and columns of the original 3×3 Figma sheet. The thresholds are
// relative to the character, not the width of the device or its side panels.
export const front = 4;
export const grips = [
  [45.07,148.98], [117.65,148.98], [155.85,148.98],
  [70.85,148.98], [120.51,143.25], [152.03,148.98],
  [123.38,148.98], [124.81,130.84], [105.23,148.98],
] as const;

export function direction(x:number,y:number,previous=front){
  function band(value:number,low:number,high:number,last:number){
    const slack=.018;
    if(value<low+(last===0?slack:-slack))return 0;
    if(value>high+(last===2?-slack:slack))return 2;
    return 1;
  }
  return band(y,.34,.68,Math.floor(previous/3))*3+band(x,1/3,2/3,previous%3);
}

// The cursor can still move the portrait slightly inside a single photo.
// Keep this offset well inside its cell, including at the edge of the stage.
export function aimAt(x:number,y:number,previous:number){
  const cell=direction(x,y,previous);
  const within=(v:number,i:number)=>i+Math.max(-.13,Math.min(.13,(v*3-i-.5)*.27));
  return {cell,x:within(x,cell%3),y:within(y,Math.floor(cell/3))};
}

// Advance by elapsed time rather than frame count. The speed limit lets a
// fast sweep pass through the middle column even when a frame is delayed.
export function approach(value:number,goal:number,ms:number){
  const dt=Math.min(32,Math.max(0,ms));
  const delta=goal-value;
  if(Math.abs(delta)<.003)return goal;
  const step=Math.min(dt/100,Math.abs(delta)*-Math.expm1(-dt/43));
  return value+Math.sign(delta)*step;
}

export function photoPose(x:number,y:number){
  const col=Math.round(x),row=Math.round(y);
  const dx=x-col,dy=y-row;
  // A short movement into the turn and a small settling motion after the
  // cut, using just one unmodified portrait throughout each frame.
  const turn=Math.max(Math.abs(dx),Math.abs(dy));
  const peak=Math.max(0,(turn-.19)/.31);
  const u=Math.max(0,Math.min(2,x)),v=Math.max(0,Math.min(2,y));
  const a=Math.min(1,Math.floor(u)),b=Math.min(1,Math.floor(v));
  const interpolate=(key:0|1)=>{
    const line=(n:number)=>grips[n*3+a][key]*(1-u+a)+grips[n*3+a+1][key]*(u-a);
    return line(b)*(1-v+b)+line(b+1)*(v-b);
  };
  return {
    index:row*3+col,
    offsetX:dx*6,offsetY:dy*3+peak*.6,blur:peak*1.35,
    left:interpolate(0),width:interpolate(1),
  };
}

// Stage-relative geometry shared by the artwork, drop zone and pointer tracking.
export const playScale=.70;
export const bagSize=.22;
export const bagSpots=[.80,.20,.74,.26].map(x=>({x,y:.135}));
export function chestDrop(x:number,y:number){
  return Math.hypot(x-.5,y-(1-.20*playScale))<.20;
}
