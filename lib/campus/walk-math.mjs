import { basketballCourt, basketballStair, campusBoundary, campusPoint, campusSpawn, courtDeckOutline, hallStreetFront, localPoint, towerBalcony, visitorStops } from './campus-layout.mjs';
import { mainEntranceObstacles } from './entrance-layout.mjs';

export const SPAWN=campusSpawn;
export const entrances=visitorStops;
export const HOOP={x:0,y:3.05,z:-10};
export const SHOT_ORIGIN={x:0,y:1.8,z:0};

function polygonBounds(outline){
 const xs=outline.map(([x])=>x),zs=outline.map(([,z])=>z);
 return {minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
}
function insideOrNear(p,outline,bounds,radius){
 if(p.x<bounds.minX-radius||p.x>bounds.maxX+radius||p.z<bounds.minZ-radius||p.z>bounds.maxZ+radius)return false;
 let inside=false;
 for(let i=0,j=outline.length-1;i<outline.length;j=i++){
  const [x1,z1]=outline[j],[x2,z2]=outline[i];
  const dx=x2-x1,dz=z2-z1,length=dx*dx+dz*dz;
  const t=length?Math.max(0,Math.min(1,((p.x-x1)*dx+(p.z-z1)*dz)/length)):0;
  if((p.x-x1-t*dx)**2+(p.z-z1-t*dz)**2<=radius*radius)return true;
  if((z1>p.z)!==(z2>p.z)&&p.x<x1+(p.z-z1)*dx/dz)inside=!inside;
 }
 return inside;
}

export const walkBounds=polygonBounds(campusBoundary);

export function buildObstacles(places){
 return places.flatMap(p=>{
  const yaw=p.yaw??0;
  const box=(x,z,w,d,h=p.h+1)=>({...campusPoint(x,z,p),yaw,w,d,h});
  if(p.id==='gate')return mainEntranceObstacles.map(({x,z,w,d,h})=>box(x,z,w,d,h));
  if(p.shape==='courtyard'){
   // The outer wing is open at street level under its central archway.
   const wing=Math.min(p.w,p.d)*.245,opening=p.w*.16;
   const sideX=(p.w-wing)/2,frontZ=(p.d-wing)/2;
   const halfWing=(p.w-opening)/2,frontX=(halfWing+opening)/2;
   const innerW=p.w-2*wing,innerD=p.d-2*wing;
   const stage=Math.min(innerW,innerD)*.5;
   return [
    box(0,-frontZ,p.w,wing),
    box(-frontX,frontZ,halfWing,wing),box(frontX,frontZ,halfWing,wing),
    box(-sideX,0,wing,innerD),box(sideX,0,wing,innerD),
    box(0,0,stage,stage,.58),
   ];
  }
  const outline=p.outline?.map(([x,z])=>{
   const point=campusPoint(x,z,p);
   return [point.x,point.z];
  });
  if(p.id==='K'&&outline?.length>=3){
   const deck=courtDeckOutline.map(([x,z])=>{
    const point=campusPoint(x,z,basketballCourt);
    return [point.x,point.z];
   });
   const {x,bottomZ,topZ,width}=basketballStair;
   const porch=towerBalcony;
   return [
    {outline,bounds:polygonBounds(outline),h:p.h+1},
    {outline:deck,bounds:polygonBounds(deck),h:basketballCourt.y+.95},
    {...campusPoint(x,(bottomZ+topZ)/2,basketballCourt),w:width+.36,d:topZ-bottomZ,h:basketballCourt.y,yaw:basketballCourt.yaw},
    ...[-1,1].map(side=>box(porch.x+side*(porch.width/2-porch.pierWidth),porch.faceZ+porch.projection-.9,porch.pierWidth,.82,porch.height)),
   ];
  }
  if(outline?.length>=3){
   const boundary={outline,bounds:polygonBounds(outline),h:p.h+1};
   if(p.id!=='A')return [boundary];
   const {signX,signWidth,brickFace,signDepth,seamX,seamZ,seamWidth}=hallStreetFront;
   return [
    boundary,
    box(signX,brickFace-signDepth/2,signWidth,signDepth,p.h*.775),
    box(seamX-seamWidth/2+.32,seamZ-.63,.72,2.1,p.h*.704+.91),
    box(seamX+seamWidth/2-.085,seamZ+.175,.17,.23,p.h*.704),
    box(seamX,seamZ-1.62,seamWidth-.68,.13,p.h*.225),
    box(signX+signWidth/2+.24,p.d/2+.05,.57,.77,p.h*.768),
   ];
  }
  return [box(0,0,p.w,p.d)];
 });
}
export function obstacleContains(o,p,radius){
 if(o.outline)return insideOrNear(p,o.outline,o.bounds,radius);
 const {x,z}=localPoint(p,o);
 return Math.abs(x)<o.w/2+radius&&Math.abs(z)<o.d/2+radius;
}
export function isFree(p,obstacles,radius=.48){
 return insideOrNear(p,campusBoundary,walkBounds,0)&&!obstacles.some(o=>obstacleContains(o,p,radius));
}
export function moveStudent(position,x,forward,yaw,distance,obstacles){
 const magnitude=Math.hypot(x,forward);if(!magnitude)return {...position};
 const scale=Math.min(magnitude,1)/magnitude;
 const dx=(Math.cos(yaw)*x-Math.sin(yaw)*forward)*scale*distance;
 const dz=(-Math.sin(yaw)*x-Math.cos(yaw)*forward)*scale*distance;
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2)),p={...position};
 for(let i=0;i<count;i++){const nx={x:p.x+dx/count,z:p.z};if(isFree(nx,obstacles))p.x=nx.x;const nz={x:p.x,z:p.z+dz/count};if(isFree(nz,obstacles))p.z=nz.z;}
 return p;
}
export function nearestEntrance(position,radius=5){let best=null,distance=radius;for(const e of entrances){const d=Math.hypot(e.x-position.x,e.z-position.z);if(d<distance){best=e;distance=d;}}return best;}
export function createShot(origin,aim,power){
 const time=1.15,gravity=18,distance=origin.z-HOOP.z;
 return{origin:{...origin},velocity:{x:Math.sin(aim)*distance/time,y:(HOOP.y-origin.y+.5*gravity*time*time)/time,z:-distance/time*(.62+power*.5846153846153846)},gravity};
}
export function shotAt(shot,t){return{x:shot.origin.x+shot.velocity.x*t,y:shot.origin.y+shot.velocity.y*t-shot.gravity*t*t/2,z:shot.origin.z+shot.velocity.z*t};}
export function shotScores(shot){
 const disc=shot.velocity.y**2-2*shot.gravity*(HOOP.y-shot.origin.y);if(disc<0)return false;
 const time=(shot.velocity.y+Math.sqrt(disc))/shot.gravity,p=shotAt(shot,time);
 return Math.hypot(p.x-HOOP.x,p.z-HOOP.z)<.43;
}
