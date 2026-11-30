import * as T from 'three';
import type {Place} from './data';
export function addBuildingSigns(root:T.Group,p:Place,crest:T.Texture){
 if(p.shape==='pond'||p.shape==='hall'||p.shape==='gate')return[];
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=160;
 const c=canvas.getContext('2d');if(!c)return[];
 c.fillStyle='#e8e7dc';c.fillRect(0,0,1024,160);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#863f35';c.font='600 56px "Microsoft YaHei", sans-serif';c.fillText(p.zh.split(' · ')[0],512,53,980);c.font='27px sans-serif';c.fillStyle='#354640';c.fillText(p.name,512,115,980);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const width=Math.min(p.w*.6,16),height=width*160/1024;
 const sign=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}));
 sign.position.set(0,Math.min(p.h-1,4.3),p.d/2+1.95);root.add(sign);
 if(p.id==='K'){
  const badge=new T.Mesh(new T.PlaneGeometry(5.4,5.4),new T.MeshBasicMaterial({map:crest,transparent:true,depthWrite:false}));
  badge.position.set(p.w/2-4,p.h-4,p.d/2+.68);root.add(badge);
 }
 return[texture];
}
