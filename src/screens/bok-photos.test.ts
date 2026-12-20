import { describe, expect, it } from 'vitest';
import { direction, front, grips, aimAt, approach, photoPose, bagSpots, bagSize, playScale, chestDrop } from './bok-photos';

describe('피그마 복찌 사진 전환',()=>{
  it('포인터와 손가락의 아홉 영역에 각각 다른 사진이 나온다',()=>{
    expect([.15,.49,.85].flatMap(y=>[.1,.5,.9].map(x=>direction(x,y)))).toEqual([0,1,2,3,front,5,6,7,8]);
  });
  it('경계에서 떨리지 않고 영역 바깥도 가장자리 사진으로 연결한다',()=>{
    expect(direction(.33,.49,front)).toBe(front);
    expect(direction(.33,.49,3)).toBe(3);
    expect(direction(-2,5)).toBe(6);
    expect(direction(2,-1)).toBe(2);
  });
  it('사진마다 복주머니가 화면 안에 들어온다',()=>{
    for(const [x,width] of grips){
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x+width).toBeLessThanOrEqual(390);
    }
  });
});

describe('사진 사이의 움직임',()=>{
  it('빠르게 가로질러도 정면을 거치고 각 주사율에서 같은 곳에 멈춘다',()=>{
    for(const dt of [1000/120,1000/60,1000/30,100]){
      let x=0;
      const frames=new Set<number>();
      for(let n=0;n<80;n++){
        x=approach(x,2,dt);
        frames.add(photoPose(x,1).index);
      }
      expect([...frames]).toEqual([3,4,5]);
      expect(x).toBe(2);
    }
  });
  it('도중에 목표가 바뀌면 바로 방향을 바꾸고 정면 원본으로 돌아온다',()=>{
    let x=approach(1,2,20);
    expect(approach(x,0,16)).toBeLessThanOrEqual(x);
    for(let n=0;n<30;n++)x=approach(x,1,16);
    expect(photoPose(x,1)).toEqual({index:4,offsetX:0,offsetY:0,blur:0,left:grips[4][0],width:grips[4][1]});
  });
  it('모든 정지 위치에서 원본 사진이 선명하고 복주머니가 영역 안에 있다',()=>{
    for(let i=-1;i<=21;i++)for(let j=-1;j<=21;j++){
      const goal=aimAt(i/20,j/20,4),pose=photoPose(goal.x,goal.y);
      expect(pose.index+0).toBe(goal.cell);
      expect(pose.blur).toBe(0);
      expect(pose.left).toBeGreaterThanOrEqual(0);
      expect(pose.left+pose.width).toBeLessThanOrEqual(390);
    }
  });
});

describe('복주머니 놀이 공간',()=>{
  it('네 위치 모두 복찌의 귀 위에 주머니가 온전히 들어간다',()=>{
    for(const {x,y} of bagSpots){
      const half=bagSize*151/144/2;
      expect(y-half).toBeGreaterThanOrEqual(0);
      expect(y+half+.025).toBeLessThanOrEqual(1-playScale);
      expect(chestDrop(x,y)).toBe(false);
    }
  });
  it('놀이 중 가슴에 돌려주거나 손 가까이 놓는 동작을 구분한다',()=>{
    expect(chestDrop(.5,.86)).toBe(true);
    expect(chestDrop(.5,.72)).toBe(true);
    expect(chestDrop(.5,.48)).toBe(false);
  });
});
