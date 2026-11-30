import * as T from 'three';
import {places} from './data';
import {createPerson} from './characters';
import {basketballCourt,basketballStair,campusPoint,localPoint} from './campus-layout.mjs';
import {buildObstacles,entrances,SPAWN,SHOT_ORIGIN,moveStudent,nearestEntrance,isFree,obstacleContains,walkBounds,createShot,shotAt,shotScores,type Shot} from './walk-math.mjs';
import {createWorldLayout,makeAnchor,resolvePose} from './world-layout.mjs';
export type BasketballState={phase:'off'|'ascending'|'aim'|'flight'|'results'|'descending';score:number;attempts:number;power:number;aim:number;charging:boolean;message:string};
export type WalkState={active:boolean;nearby:string|null;visited:string[];x:number;y:number;z:number;yaw:number;game:BasketballState};
type GroundPose={position:{x:number;z:number};yaw:number;pitch:number};
type CourtRoute={path:T.CurvePath<T.Vector3>;length:number;distance:number};
export const initialWalkState:WalkState={active:false,nearby:null,visited:[],...SPAWN,y:0,game:{phase:'off',score:0,attempts:0,power:0,aim:0,charging:false,message:''}};
export function createWalk(scene:T.Scene,canvas:HTMLCanvasElement,callbacks:{onState:(state:WalkState)=>void;onInteract:(id:string)=>void}){
 const obstacles=buildObstacles(places),group=new T.Group();scene.add(group);
 const camera=new T.PerspectiveCamera(53,1,.15,650),worldLayout=createWorldLayout(places);
 const crest=new T.TextureLoader().load('/branding/chkl-official-crest.png');crest.colorSpace=T.SRGBColorSpace;
 let person=createPerson('boy',0,crest);person.root.position.set(SPAWN.x,.2,SPAWN.z);group.add(person.root);
 let position={x:SPAWN.x,z:SPAWN.z},elevation=0,yaw=SPAWN.yaw,pitch=.32,cameraDistance=12,active=false,paused=false,curve=1,time=0,tick=0,walkTime=0;
 let basketballReturn:GroundPose|null=null;
 let courtRoute:CourtRoute|null=null;
 person.root.rotation.y=yaw;
 const keys=new Set<string>(),touch={x:0,y:0},visited=new Set<string>();
 let game:BasketballState={...initialWalkState.game},shot:Shot|null=null,shotTime=0,scored=false;
 const ball=new T.Mesh(new T.SphereGeometry(.25,16,12),new T.MeshStandardMaterial({color:'#d56d27',roughness:.88}));ball.visible=false;ball.castShadow=true;group.add(ball);
 for(const r of [0,Math.PI/2]){const seam=new T.Mesh(new T.TorusGeometry(.252,.012,4,32),new T.MeshBasicMaterial({color:'#653c28'}));seam.rotation.y=r;ball.add(seam);}
 const markerGroup=new T.Group();group.add(markerGroup);
 const markerMats:T.MeshBasicMaterial[]=[];
 const markers=entrances.map(e=>{const m=new T.MeshBasicMaterial({color:e.id==='court'?'#d57632':'#c38a3e',transparent:true,opacity:.85,side:T.DoubleSide});markerMats.push(m);const ring=new T.Mesh(new T.RingGeometry(.7,1.05,32),m);ring.rotation.x=-Math.PI/2;ring.position.set(e.x,.31,e.z);markerGroup.add(ring);return{ring,e};});
 const questMarker=new T.Group();
 const questGold=new T.MeshBasicMaterial({color:'#f6cd6a',side:T.DoubleSide});
 const questRing=new T.Mesh(new T.RingGeometry(1.31,1.48,32),questGold);
 questRing.rotation.x=-Math.PI/2;
 const questPin=new T.Mesh(new T.OctahedronGeometry(.42),questGold);
 questPin.position.y=2.8;
 questPin.scale.y=1.5;
 questMarker.add(questRing,questPin);
 questMarker.visible=false;
 markerGroup.add(questMarker);

 const npcs=Array.from({length:30},(_,i)=>{
  let p={x:SPAWN.x,z:SPAWN.z};
  for(let n=0;n<100;n++){
   const x=T.MathUtils.lerp(walkBounds.minX,walkBounds.maxX,((i*47+n*29)%179)/179);
   const z=T.MathUtils.lerp(walkBounds.minZ,walkBounds.maxZ,((i*31+n*37)%164)/164);
   if(isFree({x,z},obstacles)){p={x,z};break;}
  }
  const actor=createPerson(i%8===0?'teacher':i%2?'girl':'boy',i%8===0?Math.floor(i/8):i,crest),wrapper=new T.Group();wrapper.add(actor.root);group.add(wrapper);
  const landmark=places[i%places.length],a=worldLayout.get(landmark.id)!;
  const local=new T.Vector3((i%3-1)*6,110,landmark.d/2+6).applyQuaternion(a.rotation).normalize();
  const anchor=makeAnchor(p.x,p.z,local);
  return{actor,wrapper,p,heading:i*2.399,turn:0,anchor};
 });
 const cameraTarget=new T.Vector3(),cameraDesired=new T.Vector3(),cameraDelta=new T.Vector3(),normal=new T.Vector3();
 const routePosition=new T.Vector3(),routeHeading=new T.Vector3();
 const pose={position:new T.Vector3(),rotation:new T.Quaternion(),normal:new T.Vector3()};
 const emit=()=>callbacks.onState({active,nearby:active&&game.phase==='off'?nearestEntrance(position)?.id||null:null,visited:[...visited],x:position.x,y:elevation,z:position.z,yaw,game:{...game}});
 const clearInput=()=>{pointer=null;keys.clear();touch.x=0;touch.y=0;game.charging=false;};
 function mark(id:string){visited.add(id);markers.forEach(m=>{if(m.e.id===id)(m.ring.material as T.MeshBasicMaterial).color.set('#3e9068');});}
 function interact(){
  if(!active||paused||game.phase!=='off')return;
  const near=nearestEntrance(position);
  if(!near)return;
  if(near.id==='court'){startBasketball();return;}
  mark(near.id);callbacks.onInteract(near.id);emit();
 }
 function setCourtPoint(vector:T.Vector3,x:number,y:number,z:number){
  const point=campusPoint(x,z,basketballCourt);
  return vector.set(point.x,basketballCourt.y+y,point.z);
 }
 function resetRound(){
  clearInput();shot=null;game={phase:'aim',score:0,attempts:0,power:0,aim:0,charging:false,message:'Aim for the hoop. Release in the green zone.'};
  yaw=basketballCourt.yaw;
  person.root.rotation.y=yaw;
  setCourtPoint(ball.position,.15,1.8,-.4);ball.visible=true;
 }
 function startBasketball(){
  if(!active||paused)return;
  if(game.phase==='results'){
   canvas.focus({preventScroll:true});resetRound();emit();return;
  }
  if(game.phase!=='off')return;
  const entrance=nearestEntrance(position);
  if(entrance?.id!=='court')return;
  const {x,bottomZ,topZ}=basketballStair;
  const waypoints=[
   new T.Vector3(position.x,0,position.z),
   new T.Vector3(entrance.x,0,entrance.z),
   setCourtPoint(new T.Vector3(),x,-basketballCourt.y,bottomZ),
   setCourtPoint(new T.Vector3(),x,0,topZ),
   setCourtPoint(new T.Vector3(),x,0,-basketballCourt.d/2+.7),
   setCourtPoint(new T.Vector3(),0,0,0),
  ];
  const path=new T.CurvePath<T.Vector3>();
  for(let i=1;i<waypoints.length;i++)path.add(new T.LineCurve3(waypoints[i-1],waypoints[i]));
  courtRoute={path,length:path.getLength(),distance:0};
  basketballReturn={position,yaw,pitch};
  canvas.focus({preventScroll:true});clearInput();mark('court');
  game={...initialWalkState.game,phase:'ascending',message:'Walking up to Chong Hwa Square…'};
  emit();
 }
 function travelToCourt(dt:number,ascending:boolean){
  if(!courtRoute)return;
  const {path,length}=courtRoute,direction=ascending?1:-1;
  const distance=T.MathUtils.clamp(courtRoute.distance+direction*dt*5.6,0,length);
  courtRoute.distance=distance;
  path.getPoint(distance/length,routePosition);
  path.getPoint(T.MathUtils.clamp((distance+direction*.2)/length,0,1),routeHeading);
  const dx=routeHeading.x-routePosition.x,dz=routeHeading.z-routePosition.z;
  if(Math.hypot(dx,dz)>.001)yaw=Math.atan2(-dx,-dz);
  position={x:routePosition.x,z:routePosition.z};elevation=routePosition.y;
  person.root.rotation.y=yaw;walkTime+=dt;person.animate(walkTime,true);
  if(ascending&&distance===length){resetRound();emit();}
  if(!ascending&&distance===0){endBasketball();emit();}
 }
 function charge(down:boolean){if(!active||paused||game.phase!=='aim')return;if(down){if(!game.charging){game.power=0;game.charging=true;}}else if(game.charging){game.charging=false;shot=createShot(SHOT_ORIGIN,game.aim,game.power);shotTime=0;scored=false;game.phase='flight';game.attempts++;game.message='';}emit();}
 function endBasketball(destination=basketballReturn){
  clearInput();
  if(destination){
   ({position,yaw,pitch}=destination);
   person.root.rotation.y=yaw;
   person.root.position.set(position.x,.2,position.z);
  }
  basketballReturn=null;courtRoute=null;elevation=0;
  game={...initialWalkState.game};shot=null;ball.visible=false;
 }
 function resetGameView(destination?:GroundPose){
  endBasketball(destination);updateCamera(0,true);
  if(active&&!paused)canvas.focus({preventScroll:true});
  emit();
 }
 function leaveBasketball(){
  if(!courtRoute||game.phase==='descending')return;
  clearInput();shot=null;ball.visible=false;
  game.phase='descending';game.message='Walking back down to campus…';
  if(active&&!paused)canvas.focus({preventScroll:true});
  emit();
 }
 function keyDown(e:KeyboardEvent){if(!active||paused||e.ctrlKey||e.metaKey||e.altKey)return;
  const tag=(e.target as HTMLElement)?.tagName;if(['INPUT','TEXTAREA','SELECT'].includes(tag)||(e.target as HTMLElement)?.isContentEditable)return;
  if(tag==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return;
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyE','ShiftLeft','ShiftRight','Escape'].includes(e.code))e.preventDefault();
  if(e.code==='KeyE'&&!e.repeat)interact();else if(e.code==='Space'&&!e.repeat)charge(true);else if(e.code==='Escape'&&game.phase!=='off')leaveBasketball();else if(game.phase==='off'||game.phase==='aim')keys.add(e.code);
 }
 function keyUp(e:KeyboardEvent){keys.delete(e.code);if(e.code==='Space')charge(false);}
 let pointer:{id:number;x:number;y:number}|null=null;
 function pointerDown(e:PointerEvent){if(!active||paused||game.phase!=='off')return;canvas.focus();pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}
 function pointerMove(e:PointerEvent){if(!active||paused||!pointer||pointer.id!==e.pointerId)return;yaw-=(e.clientX-pointer.x)*.006;pitch=T.MathUtils.clamp(pitch+(e.clientY-pointer.y)*.004,.1,1);pointer.x=e.clientX;pointer.y=e.clientY;}
 function pointerUp(){pointer=null;}
 function onWheel(e:WheelEvent){if(active){cameraDistance=T.MathUtils.clamp(cameraDistance+e.deltaY*.008,5,22);}}
 function visibility(){if(document.hidden)clearInput();}
 window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',visibility);
 canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);canvas.addEventListener('wheel',onWheel,{passive:true});
 function setCurve(value:number){curve=value;person.root.visible=value<.02;markerGroup.visible=active;
  for(const npc of npcs){npc.anchor.flat.set(npc.p.x,0,npc.p.z);resolvePose(npc.anchor,value,pose);npc.wrapper.position.copy(pose.position);npc.wrapper.quaternion.copy(pose.rotation);}
 }
 function updateCamera(dt:number,snap=false){
  if(game.phase==='aim'||game.phase==='flight'||game.phase==='results'){setCourtPoint(cameraTarget,0,2.6,-7);setCourtPoint(cameraDesired,0,6.2,7.5);}
  else if(game.phase==='ascending'||game.phase==='descending'){
   cameraTarget.set(position.x,elevation+1.37,position.z);
   // Follow the slope below the canopy and outside the stair's solid walking collider.
   const trailing=4.2,side=.45;
   cameraDesired.set(position.x+Math.sin(yaw)*trailing+Math.cos(yaw)*side,0,position.z+Math.cos(yaw)*trailing-Math.sin(yaw)*side);
   const {z}=localPoint(cameraDesired,basketballCourt);
   const stairProgress=T.MathUtils.clamp((z-basketballStair.bottomZ)/(basketballStair.topZ-basketballStair.bottomZ),0,1);
   cameraDesired.y=2.13+basketballCourt.y*stairProgress;
  }
  else{
   const distance=nearestEntrance(position)?.id==='court'?Math.min(cameraDistance,4.4):cameraDistance;
   cameraTarget.set(position.x,1.65,position.z);
   cameraDesired.set(position.x+Math.sin(yaw)*distance,1.65+Math.sin(pitch)*distance,position.z+Math.cos(yaw)*distance);
   // Shorten the chase camera before it enters a building.
   cameraDelta.copy(cameraDesired).sub(cameraTarget);
   for(let t=.05;t<=1;t+=.025){normal.copy(cameraTarget).addScaledVector(cameraDelta,t);if(obstacles.some(o=>normal.y<o.h&&obstacleContains(o,normal,.3))){cameraDesired.copy(cameraTarget).addScaledVector(cameraDelta,Math.max(.08,t-.035));break;}}
  }
  if(snap)camera.position.copy(cameraDesired);else camera.position.lerp(cameraDesired,1-Math.exp(-dt*8));camera.lookAt(cameraTarget);
 }
 function update(dt:number){
  time+=dt;markerGroup.visible=active;person.root.visible=curve<.02;
  if(curve<.02&&!paused){for(const [i,npc]of npcs.entries()){
   npc.turn-=dt;if(npc.turn<0){npc.turn=3+i%4;npc.heading+=Math.sin(time+i)*1.4;}
   const next=moveStudent(npc.p,0,1,npc.heading,dt*(i%8===0?1.1:1.65),obstacles),moved=Math.hypot(next.x-npc.p.x,next.z-npc.p.z)>.005;
   if(!moved)npc.heading+=dt*3;npc.p=next;npc.wrapper.position.set(next.x,.2,next.z);npc.wrapper.quaternion.identity();npc.actor.root.rotation.y=npc.heading;npc.actor.animate(time+i,moved);
  }}
  if(!active)return;
  if(!paused){
   if(game.phase==='off'){
    const x=touch.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    const forward=touch.y+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    const next=moveStudent(position,x,forward,yaw,dt*(keys.has('ShiftLeft')||keys.has('ShiftRight')?9:5.2),obstacles),moved=Math.hypot(next.x-position.x,next.z-position.z)>.001;
    if(moved){person.root.rotation.y=Math.atan2(-(next.x-position.x),-(next.z-position.z));walkTime+=dt;}position=next;person.animate(walkTime,moved);
   }else if(game.phase==='ascending'||game.phase==='descending'){
    travelToCourt(dt,game.phase==='ascending');
   }else if(game.phase==='aim'){
    const aimInput=touch.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    game.aim=T.MathUtils.clamp(game.aim+aimInput*dt*.35,-.32,.32);
    if(game.charging)game.power=Math.min(1,game.power+dt*.55);
    person.animate(time,false);person.poseShot(game.power);setCourtPoint(ball.position,.15,1.8,-.4);person.root.rotation.y=yaw-game.aim;
   }else if(game.phase==='flight'&&shot){person.poseShot(1);shotTime+=dt;const p=shotAt(shot,shotTime);setCourtPoint(ball.position,p.x,Math.max(.25,p.y),p.z);ball.rotation.x+=dt*5;
    if(!scored&&shotTime>=1.15){scored=true;if(shotScores(shot)){game.score++;game.message='Basket!';}else game.message='Missed — adjust your aim and power.';}
    if(shotTime>2.1){game.phase=game.attempts>=5?'results':'aim';game.power=0;shot=null;if(game.phase==='results')game.message=game.score===5?'Perfect round!':game.score+' of 5 baskets. Play again to beat your score.';}
   }
  }
  person.root.position.set(position.x,.2+elevation,position.z);updateCamera(dt);tick+=dt;if(tick>.1){tick=0;emit();}
 }
 return{camera,update,setCurve,interact,charge,leaveBasketball,startBasketball,
  setActive(value:boolean){active=value;clearInput();if(!value)endBasketball();markerGroup.visible=value;if(value){updateCamera(0,true);canvas.focus({preventScroll:true});}emit();},
  setQuestTarget(id?:string){
   const target=entrances.find(entrance=>entrance.id===id);
   questMarker.visible=!!target;
   if(target)questMarker.position.set(target.x,.33,target.z);
  },
  setPaused(value:boolean){paused=value;if(value)clearInput();else if(active)canvas.focus({preventScroll:true});},
  setAvatar(kind:'boy'|'girl'){const next=createPerson(kind,kind==='girl'?1:0,crest);next.root.position.copy(person.root.position);next.root.rotation.copy(person.root.rotation);group.remove(person.root);person.root.traverse(o=>{if(o instanceof T.Mesh){if(o.geometry.type!=='BoxGeometry')o.geometry.dispose();if((o.material as T.Material).type==='MeshBasicMaterial')(o.material as T.Material).dispose();}});person=next;group.add(person.root);if(active&&!paused)canvas.focus({preventScroll:true});},
  input(x:number,y:number){touch.x=x;touch.y=y;},aim(delta:number){game.aim=T.MathUtils.clamp(game.aim+delta,-.32,.32);if(active&&!paused)canvas.focus({preventScroll:true});emit();},
  zoom(factor:number){cameraDistance=T.MathUtils.clamp(cameraDistance/factor,5,22);},
  reset(){resetGameView({position:{x:SPAWN.x,z:SPAWN.z},yaw:SPAWN.yaw,pitch:.32});},
  goTo(id:string){
   const e=entrances.find(e=>e.id===id);
   if(!e)return;
   resetGameView({position:{x:e.x,z:e.z},yaw:e.yaw??SPAWN.yaw,pitch:.32});
  },
  dispose(){window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',clearInput);document.removeEventListener('visibilitychange',visibility);canvas.removeEventListener('pointerdown',pointerDown);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerup',pointerUp);canvas.removeEventListener('pointercancel',pointerUp);canvas.removeEventListener('wheel',onWheel);crest.dispose();markerMats.forEach(m=>m.dispose());group.traverse(o=>{if(o instanceof T.Mesh&&o.material instanceof T.MeshBasicMaterial){o.material.dispose();}});}
 };
}
