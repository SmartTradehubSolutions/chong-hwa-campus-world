import * as T from 'three';
import type {Place} from './data';
import {hallStreetFront} from './campus-layout.mjs';
import {mainEntranceSigns} from './entrance-layout.mjs';

function paintedSign(root:T.Group,anchor:{x:number;y:number;z:number;width:number;height:number},draw:(context:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=380;
 const context=canvas.getContext('2d');
 if(!context)return [];
 context.scale(1.5,.95);
 context.textAlign='center';context.textBaseline='middle';
 draw(context);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(anchor.width,anchor.height),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
 sign.position.set(anchor.x,anchor.y,anchor.z);
 root.add(sign);
 return [texture];
}

function schoolLettering(context:CanvasRenderingContext2D){
 context.fillStyle='#faf8ee';
 context.font='700 48px "Arial Narrow", Arial, sans-serif';
 context.fillText('SEKOLAH MENENGAH PERSENDIRIAN CHONG HWA',512,74,996);
 context.font='700 178px "Microsoft JhengHei", "Noto Sans CJK TC", sans-serif';
 for(const [letter,x] of [['中',115],['華',318],['中',710],['學',913]] as const)context.fillText(letter,x,247);
 context.font='700 82px "Microsoft JhengHei", "Noto Sans CJK TC", sans-serif';
 context.fillText('獨',514,196);context.fillText('立',514,295);
}

export function addBuildingSigns(root:T.Group,p:Place,crest:T.Texture){
 if(p.shape==='pond')return[];
 if(p.shape==='gate'){
  return [
   ...paintedSign(root,mainEntranceSigns.schoolName,schoolLettering),
   ...paintedSign(root,mainEntranceSigns.gateLetter,context=>{
    context.fillStyle='#f7f4e8';context.fillRect(0,0,1024,400);
    context.translate(512,0);context.scale(2.68,1);
    context.fillStyle='#292a27';context.font='800 106px Arial, sans-serif';context.fillText('GATE',0,77,350);
    context.fillStyle='#8e3031';context.font='900 273px Arial, sans-serif';context.fillText('A',0,252,306);
   }),
  ];
 }
 if(p.shape==='hall'){
  const facade=hallStreetFront;
  return paintedSign(root,{x:facade.signX,y:p.h*.678,z:facade.brickFace+.02,width:facade.signWidth*.93,height:p.h*.19},schoolLettering);
 }
 if(p.id==='K'){
  const badge=new T.Mesh(new T.PlaneGeometry(4.1,4.1),new T.MeshBasicMaterial({map:crest,transparent:true,depthWrite:false}));
  badge.position.copy(root.userData.streetCrest);root.add(badge);
  return [];
 }
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=160;
 const c=canvas.getContext('2d');if(!c)return[];
 c.fillStyle='#e8e7dc';c.fillRect(0,0,1024,160);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#863f35';c.font='600 56px "Microsoft YaHei", sans-serif';c.fillText(p.zh.split(' · ')[0],512,53,980);c.font='27px sans-serif';c.fillStyle='#354640';c.fillText(p.name,512,115,980);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const width=Math.min(p.w*.6,16),height=width*160/1024;
 const sign=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}));
 sign.position.set(0,Math.min(p.h-1,4.3),p.d/2+1.95);root.add(sign);
 return[texture];
}
