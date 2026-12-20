import { useEffect, useRef, useState, type PointerEvent as ReactPointer } from 'react';
import sheet from '../assets/bokjji/figma-gaze.png';
import pouch from '../assets/bokjji/pouch.png';
import { aimAt, approach, bagSize, bagSpots, chestDrop, front, photoPose, playScale } from './bok-photos';
import './bok-photos.css';

type Props={welcome?:boolean;play:number;setPlay:(value:number)=>void};
type Spot={x:number;y:number};
type Pull=Spot&{id:number;dx:number;dy:number;moved:boolean};
const bound=(v:number)=>Math.max(.14,Math.min(.86,v));

export function BokStage({play,setPlay,welcome}:Props){
  const stage=useRef<HTMLDivElement>(null);
  const pull=useRef<Pull|null>(null);
  const [drag,setDrag]=useState<Spot|null>(null);
  const [pose,setPose]=useState(()=>photoPose(1,1));
  const look=useRef<(point:Spot)=>void>(()=>{});
  const [holding,setHolding]=useState(false);
  const loose=bagSpots[play];
  const caught=play>=4;
  const target=drag??loose;
  const watchingBag=useRef(false);
  const {index,left,width}=pose;
  const portraitScale=holding||loose?playScale:1;
  const cx=target?.x??(.5+((left+width/2)/390-.5)*portraitScale);
  const cy=target?.y??(1-width*1.05/2/424*portraitScale);
  const scale=target?bagSize:width/390*portraitScale;
  const acrossFace=drag&&Math.abs(drag.x-.5)<.36&&drag.y>.25&&drag.y<.73;

  useEffect(()=>{
    const node=stage.current!;
    const area=node.closest<HTMLElement>('.bok-front, .entry-layout')??node;
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let x=1,y=1,goal=aimAt(.5,.5,front);
    let motion=0,previousTime=0;
    const animate=(now:number)=>{
      motion=0;
      const dt=previousTime?now-previousTime:16;
      previousTime=now;
      x=reduced?.matches?goal.x:approach(x,goal.x,dt);
      y=reduced?.matches?goal.y:approach(y,goal.y,dt);
      setPose(photoPose(x,y));
      if(x!==goal.x||y!==goal.y)motion=requestAnimationFrame(animate);
      else previousTime=0;
    };
    look.current=point=>{
      const next=aimAt(point.x,point.y,goal.cell);
      if(reduced?.matches){
        next.x=next.cell%3;
        next.y=Math.floor(next.cell/3);
      }
      if(next.x===goal.x&&next.y===goal.y)return;
      goal=next;
      if(!motion)motion=requestAnimationFrame(animate);
    };
    let frame=0,point:Spot|null=null;
    const paint=()=>{
      frame=0;
      if(!point||pull.current||watchingBag.current)return;
      const b=node.getBoundingClientRect();
      if(!b.width||!b.height)return;
      const x=(point.x-b.left)/b.width,y=(point.y-b.top)/b.height;
      look.current({x,y});
    };
    const follow=(event:PointerEvent)=>{
      if(!event.isPrimary||pull.current||(event.target as Element).closest('dialog'))return;
      if(event.type==='pointerdown'&&event.target===node)node.setPointerCapture(event.pointerId);
      point={x:event.clientX,y:event.clientY};
      if(!frame)frame=requestAnimationFrame(paint);
    };
    const rest=()=>{
      point=null;
      if(!pull.current&&!watchingBag.current)look.current({x:.5,y:.5});
    };
    const release=(event:PointerEvent)=>{if(event.pointerType!=='mouse')rest()};
    area.addEventListener('pointermove',follow);
    area.addEventListener('pointerdown',follow);
    area.addEventListener('pointerup',release);
    area.addEventListener('pointercancel',rest);
    area.addEventListener('pointerleave',rest);
    window.addEventListener('blur',rest);
    return ()=>{
      cancelAnimationFrame(frame);
      cancelAnimationFrame(motion);
      area.removeEventListener('pointermove',follow);
      area.removeEventListener('pointerdown',follow);
      area.removeEventListener('pointerup',release);
      area.removeEventListener('pointercancel',rest);
      area.removeEventListener('pointerleave',rest);
      window.removeEventListener('blur',rest);
    };
  },[]);

  // Keep the bag under the finger. Only the gaze trails its movement.
  useEffect(()=>{
    watchingBag.current=!!target;
    look.current(target?{
      x:.5+(target.x-.5)/playScale,
      y:1+(target.y-1)/playScale,
    }:{x:.5,y:.5});
  },[target]);

  function start(e:ReactPointer<HTMLButtonElement>){
    if(!e.isPrimary||e.button!==0||pull.current)return;
    e.preventDefault();
    const b=e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    setHolding(true);
    pull.current={id:e.pointerId,x:e.clientX,y:e.clientY,dx:b.left+b.width/2-e.clientX,dy:b.top+b.height/2-e.clientY,moved:false};
  }
  function move(e:ReactPointer<HTMLButtonElement>){
    const p=pull.current;
    if(!p||p.id!==e.pointerId)return;
    const b=stage.current!.getBoundingClientRect();
    if(!p.moved&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<Math.max(6,b.width*.018))return;
    p.moved=true;
    stage.current!.classList.add('pulling');
    const pos={x:bound((e.clientX+p.dx-b.left)/b.width),y:bound((e.clientY+p.dy-b.top)/b.height)};
    setDrag(pos);
    return pos;
  }
  function finish(e:ReactPointer<HTMLButtonElement>,cancel=false){
    const p=pull.current;
    if(!p||p.id!==e.pointerId)return;
    const last=cancel?null:move(e);
    pull.current=null;
    stage.current!.classList.remove('pulling');
    if(e.currentTarget.hasPointerCapture(p.id))e.currentTarget.releasePointerCapture(p.id);
    setHolding(false);
    setDrag(null);
    const atChest=last&&chestDrop(last.x,last.y);
    if(cancel||(atChest&&!loose))return;
    setPlay(atChest?4:Math.min(4,play+1));
  }
  const style={left:cx*100+'%',top:cy*100+'%',width:scale*100+'%',opacity:acrossFace ? .28 : 1};
  return <div ref={stage} data-photo={index} className={'bk-stage'+(loose?' asking':caught?' caught':'')}>
    <div className="bk-portrait" style={{transform:`scale(${portraitScale})`}}>
      <div className="bk-photo" style={{
        transform:`translate3d(${pose.offsetX}%,${pose.offsetY}%,0)`,
        filter:pose.blur?`blur(${pose.blur}px)`:'none',
      }}>
        <img alt="복찌" draggable={false} src={sheet} style={{
          left:-(index%3)*100+'%',top:-Math.floor(index/3)*100+'%',
        }}/>
      </div>
    </div>
    {welcome||caught ? <img className="bk-held" src={pouch} alt="" style={style} draggable={false}/> :
      <button className="bk-pouch" style={style} aria-label={loose?'복주머니로 장난치기':'복주머니 가져가기'}
        type="button" draggable={false} onPointerDown={start} onPointerMove={e=>e.buttons===0?finish(e):move(e)} onPointerUp={e=>finish(e)}
        onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}
        onClick={e=>{if(!e.detail)setPlay(Math.min(4,play+1))}}>
        <img src={pouch} alt="" draggable={false}/>
      </button>}
  </div>;
}
