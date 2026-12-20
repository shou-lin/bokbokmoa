import imgFluffyTail from '../assets/bokjji/fluffy-tail.svg?inline';
import imgBody from '../assets/bokjji/body.svg?inline';
import imgEars from '../assets/bokjji/ears.svg?inline';
import imgHead from '../assets/bokjji/head.svg?inline';
import imgFace from '../assets/bokjji/face.svg?inline';
import imgLittleFeet from '../assets/bokjji/little-feet.svg?inline';
import imgGoldAcorn from '../assets/bokjji/gold-acorn.svg?inline';
import imgHuggingPaws from '../assets/bokjji/hugging-paws.svg?inline';
import imgLuckyPouch from '../assets/bokjji/lucky-pouch.svg?inline';

// Figma 복찌 컴포넌트(42:1552)의 레이어별 여백. 도토리와 앞발의 겹침 순서를 유지한다.
const layers = [
  [imgFluffyTail, '7.422% 7.44% 17.612% 52.38%'],
  [imgBody, '56.703% 39.758% 12.84% 20.738%'],
  [imgEars, '15.143% 36.141% 70.614% 13.586%'],
  [imgHead, '19.448% 32.377% 34.528% 10.917%'],
  [imgFace, '39.06% 39.69% 47.513% 17.81%'],
  [imgLittleFeet, '80.189% 40.029% 9.639% 18.769%'],
  [imgGoldAcorn, '54.764% 45.938% 12.347% 25.158%'],
  [imgHuggingPaws, '64.879% 42.968% 24.769% 22.028%'],
  [imgLuckyPouch, '66.752% 41.364% 19.614% 48.591%'],
] as const;

export function Bokjji() {
  return <div className="bokjji" role="img" aria-label="도토리를 안은 다람쥐 복찌">
    {layers.map(([src, inset]) => <span key={src} style={{ inset, backgroundImage: `url("${src}")` }} />)}
  </div>;
}
