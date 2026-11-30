import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {configureTextures,metricUV} from './materials';
import {disposeShared} from './primitives';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mapPoint, surfaceNormal } from '../world-math.mjs';
import { places, featuredIds, type ViewMode } from './data';
import { building, box, tree, material } from './primitives';
import {WORLD_RADIUS,createWorldLayout,resolvePose,type WorldPose} from './world-layout.mjs';
import {createWorldContext,createWorldTerrain} from './world-context';
import {createWalk,type WalkState} from './walk-controller';
import {addBuildingSigns} from './signage';
import {batchMeshes} from './batch-meshes';
import {disposePondWater,setPondWaterConditions} from './pond-water';
import {basketballCourt,campusBoundary,campusCenter,campusExtent,campusPoint,courtOutlines,frontGates,rearField,treesAlongCampus,volleyballCourt} from './campus-layout.mjs';
import {campusShape,campusSurface,frontageGeometry} from './campus-surfaces';
import {buildObstacles,isFree} from './walk-math.mjs';
import {chongHwaSquare} from './chong-hwa-square';
import {mainEntranceApron,mainEntranceYaw} from './entrance-layout.mjs';

type Options={initialMode?:ViewMode;onSelect:(id:string)=>void;onReady:()=>void;onError:(message:string)=>void;onWalkState:(state:WalkState)=>void;onWalkInteract:(id:string)=>void};
type Anchor={root:T.Group;x:number;z:number;yaw:number};
const walkSky='#dbeaf0';
export function createCampus(host:HTMLDivElement,options:Options){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 const compact=host.clientWidth<700;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,compact?1.35:1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 configureTextures(renderer.capabilities.getMaxAnisotropy());
 renderer.domElement.setAttribute('aria-label','Interactive Chong Hwa campus. Drag to orbit, scroll to zoom. Use the place directory to select a building.');
 renderer.domElement.setAttribute('role','img');renderer.domElement.tabIndex=0;host.appendChild(renderer.domElement);
 const scene=new T.Scene();
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;scene.environmentIntensity=.27;room.dispose();pmrem.dispose();
 const camera=new T.OrthographicCamera(-150,150,150,-150,.1,1400);
 const controls=new OrbitControls(camera,renderer.domElement);
 controls.enableDamping=true;controls.dampingFactor=.075;controls.minZoom=.55;controls.maxZoom=3.5;controls.maxPolarAngle=Math.PI-.01;controls.minPolarAngle=.01;controls.screenSpacePanning=true;controls.rotateSpeed=.6;controls.autoRotateSpeed=.35;controls.zoomSpeed=.75;
 controls.mouseButtons={LEFT:T.MOUSE.ROTATE,MIDDLE:T.MOUSE.DOLLY,RIGHT:T.MOUSE.PAN};
 const hemi=new T.HemisphereLight('#e2f3ff','#a4987d',1.55);scene.add(hemi);
 const sun=new T.DirectionalLight('#fff2dc',2.55);sun.position.set(-125,210,125);sun.castShadow=true;sun.shadow.mapSize.setScalar(compact?1024:2048);Object.assign(sun.shadow.camera,{left:-160,right:160,top:160,bottom:-160,near:10,far:500});sun.shadow.bias=-.00045;sun.shadow.normalBias=.12;sun.shadow.radius=2;scene.add(sun);
 const fill=new T.DirectionalLight('#c8dfeb',.42);fill.position.set(100,45,-80);scene.add(fill);
 const globe=createWorldTerrain();scene.add(globe);
 const miniatureScale=(p:{w:number;d:number})=>Math.min(.9,72/Math.max(p.w,p.d));
 const worldLayout=createWorldLayout(places);
 const worldContext=createWorldContext(worldLayout,places.map(p=>({...p,w:p.w*miniatureScale(p),d:p.d*miniatureScale(p)})));
 scene.add(worldContext.group);
 const walk=createWalk(scene,renderer.domElement,{onState:options.onWalkState,onInteract:options.onWalkInteract});
 const signTextures:T.Texture[]=[];const schoolCrest=new T.TextureLoader().load('/branding/chkl-official-crest.png');schoolCrest.colorSpace=T.SRGBColorSpace;
 const anchors:Anchor[]=[]; const pickables:T.Object3D[]=[];
 const campusMaterials:T.MeshStandardMaterial[]=[];
 const add=(root:T.Group,x:number,z:number,yaw=0)=>{anchors.push({root,x,z,yaw});scene.add(root);return root;};
 const morphSurfaces:{mesh:T.Mesh;original:Float32Array}[]=[];
 function surface(geometry:T.BufferGeometry,color:string,tint?:string){
  metricUV(geometry);
  const ground=material(color).clone();
  ground.transparent=true;
  if(tint)ground.color.set(tint);
  campusMaterials.push(ground);
  const mesh=new T.Mesh(geometry,ground);
  mesh.receiveShadow=true;
  scene.add(mesh);
  morphSurfaces.push({mesh,original:new Float32Array(geometry.attributes.position.array as Float32Array)});
  return mesh;
 }
 const foundation=new T.Group();
 const cut=new T.ExtrudeGeometry(campusShape(campusBoundary),{depth:3.1,bevelEnabled:false});
 cut.rotateX(-Math.PI/2).translate(0,-3.14,0);
 metricUV(cut);
 const edge=new T.Mesh(cut,material('#7a826d'));
 foundation.add(edge);
 add(foundation,0,0);
 surface(campusSurface(campusBoundary,.04),'#d8d4bf','#e7dfcb');
 surface(campusSurface(rearField,.01),'#bac7a8','#8da970');
 surface(frontageGeometry(.11,8.6),'#8f9c96','#9cac9f');
 surface(frontageGeometry(.099,11),'#eee5d0','#ddded1');

 const mainGate={...frontGates.A,yaw:mainEntranceYaw};
 const gateSurface=(outline:typeof mainEntranceApron,y:number)=>{
  const ring=outline.map(([x,z])=>{
   const point=campusPoint(x,z,mainGate);
   return [point.x,point.z] as const;
  });
  return campusSurface(ring,y);
 };
 surface(gateSurface(mainEntranceApron,.16),'#c8c9ba','#b48578');
 surface(gateSurface([[-6.85,.21],[6.85,.21],[7.45,9.8],[-7.45,9.8]],.127),'#8f9c96','#9cac9f');
 surface(gateSurface([[-6.32,-.49],[6.32,-.49],[6.32,.34],[-6.32,.34]],.173),'#e9eae5','#d8d8ce');
 // Red pavers start inside the gate and lead to the tower and hall frontage.
 surface(gateSurface([[-15.6,-4.96],[13.2,-4.96],[12.9,-16.7],[6.9,-25.3],[-13.5,-26],[-21,-15]],.151),'#c8c9ba','#b48578');

 for(const [id,gate] of Object.entries(frontGates)){
  if(id==='A')continue;
  const structure=new T.Group();
  for(const x of [-3.15,3.15]){
   box(structure,x,1.05,0,.65,2.1,.75,'#a46c54');
   box(structure,x,2.13,0,.86,.14,.94,'#dedfd8');
  }
  const step=box(structure,0,.12,0,6.8,.16,2.5,'#c8c9ba');
  step.castShadow=false;
  add(structure,gate.x,gate.z);
 }

 surface(campusSurface(courtOutlines.volleyball,.17),'#719c8f','#6c9b8e');
 const volley=new T.Group();
 for(const x of [-4.5,4.5])box(volley,x,.196,0,.08,.025,18,'#f5e9d5');
 for(const z of [-9,-3,3,9])box(volley,0,.198,z,9,.024,.08,'#f5e9d5');
 for(const x of [-5.2,5.2])box(volley,x,1.32,0,.095,2.54,.095,'#3d6174');
 const net=new T.Mesh(new T.PlaneGeometry(10.4,.94,20,3),new T.MeshBasicMaterial({color:'#53685e',wireframe:true,side:T.DoubleSide}));
 net.position.y=2.05;
 volley.add(net);
 box(volley,0,2.53,0,10.4,.06,.075,'#ecece6');
 add(volley,volleyballCourt.x,volleyballCourt.z,volleyballCourt.yaw);

 const square=chongHwaSquare();
 batchMeshes(square);
 add(square,basketballCourt.x,basketballCourt.z,basketballCourt.yaw);

 let pondWater:T.Mesh|undefined;
 for(const p of places){
  const root=add(building(p),p.x,p.z);
  root.userData.miniatureScale=miniatureScale(p);
  batchMeshes(root);
  pickables.push(root);
  signTextures.push(...addBuildingSigns(root,p,schoolCrest));
  if(p.shape==='pond'){
   const water=root.getObjectByName('Bian Xing Hu water');
   if(water instanceof T.Mesh)pondWater=water;
  }
 }
 const pondWaterPosition=new T.Vector3();
 // Omit trees whose sample would be inside a mapped wall, path or real playing surface.
 const blockers=buildObstacles(places);
 treesAlongCampus.forEach(([x,z],i)=>{
  if(isFree({x,z},blockers,1.2))add(tree(i),x,z);
 });
 const campusClones=new Map<T.Material,T.MeshStandardMaterial>();
 for(const a of anchors)if(!a.root.userData.placeId)a.root.traverse(o=>{if(o instanceof T.Mesh){const original=o.material as T.MeshStandardMaterial;if(!campusClones.has(original)){const clone=original.clone();clone.transparent=true;campusClones.set(original,clone);campusMaterials.push(clone);}o.material=campusClones.get(original)!;}});
 const labels=document.createElement('div');labels.className='map-label-layer';host.appendChild(labels);
 const markerEntries=places.map(p=>{const b=document.createElement('button');b.type='button';b.className='map-marker';b.setAttribute('aria-label','Explore '+p.name);b.innerHTML='<span>'+p.id.toUpperCase()+'</span><b>'+p.name+'</b>';b.addEventListener('click',()=>options.onSelect(p.id));labels.appendChild(b);return{p,element:b};});
 const highlight=new T.Mesh(new T.RingGeometry(1,1.06,64),new T.MeshBasicMaterial({color:'#a44938',side:T.DoubleSide,transparent:true,opacity:.9,depthTest:false}));
 highlight.rotation.x=-Math.PI/2;highlight.visible=false;highlight.renderOrder=2;scene.add(highlight);
 let overlayPaused=false;
 let mode:ViewMode=options.initialMode??'campus',curve=mode==='world'?1:0,selected:string|null=null,showLabels=true,disposed=false,raf=0,last=0,auto=false;
 let transition:null|{start:number;from:number;to:number;fromPos:T.Vector3;toPos:T.Vector3;fromTarget:T.Vector3;toTarget:T.Vector3;fromZoom:number;toZoom:number}=null;
 let focusTransition:null|{start:number;from:T.Vector3;rotation:T.Quaternion;target:T.Vector3;fromTarget:T.Vector3;distance:number}=null;
 let pendingFocus:string|null=null;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const cameraToPoint=new T.Vector3();
 const pose:WorldPose={position:new T.Vector3(),rotation:new T.Quaternion(),normal:new T.Vector3()};
 const focusRotation=new T.Quaternion(),focusDirection=new T.Vector3();
 const up=new T.Vector3(0,1,0),normal=new T.Vector3(),pos=new T.Vector3(),q=new T.Quaternion(),yawQ=new T.Quaternion(),projected=new T.Vector3();
 function morph(value:number){
  curve=value;walk.setCurve(value);
  const campusOpacity=1-T.MathUtils.smoothstep(curve,.2,.85);
  campusMaterials.forEach(m=>{m.opacity=campusOpacity;m.depthWrite=campusOpacity>.9;});
  for(const a of anchors){
   const worldAnchor=worldLayout.get(a.root.userData.placeId);
   if(worldAnchor){resolvePose(worldAnchor,curve,pose);a.root.position.copy(pose.position);a.root.quaternion.copy(pose.rotation);a.root.scale.setScalar(T.MathUtils.lerp(1,a.root.userData.miniatureScale,curve));}
   else{a.root.visible=campusOpacity>.005;const p=mapPoint(a.x,a.z,curve),n=surfaceNormal(a.x,a.z,curve);a.root.position.set(p.x,p.y,p.z);normal.set(n.x,n.y,n.z);q.setFromUnitVectors(up,normal);yawQ.setFromAxisAngle(up,a.yaw);a.root.quaternion.copy(q).multiply(yawQ);}
  }
  for(const {mesh,original}of morphSurfaces){mesh.visible=campusOpacity>.005;const geom=mesh.geometry,attr=geom.attributes.position;
   for(let i=0;i<attr.count;i++){const x=original[i*3],y=original[i*3+1],z=original[i*3+2],p=mapPoint(x,z,curve),n=surfaceNormal(x,z,curve);attr.setXYZ(i,p.x+n.x*y,p.y+n.y*y,p.z+n.z*y);}
   attr.needsUpdate=true;geom.computeVertexNormals();geom.computeBoundingSphere();
  }
  const bodyScale=curve**3;globe.visible=curve>.025;globe.material.opacity=T.MathUtils.smoothstep(curve,.15,.7);globe.scale.setScalar(bodyScale);globe.position.y=-WORLD_RADIUS*bodyScale;worldContext.setCurve(curve);
  if(selected)updateHighlight();if(mode==='walk')highlight.visible=false;
 }
 function updateHighlight(){
  if(mode==='walk'){highlight.visible=false;return;}
  const p=places.find(p=>p.id===selected);if(!p){highlight.visible=false;return;}
  resolvePose(worldLayout.get(p.id)!,curve,pose);highlight.position.copy(pose.position).addScaledVector(pose.normal,.5);normal.copy(pose.normal);q.setFromUnitVectors(new T.Vector3(0,0,1),normal);highlight.quaternion.copy(q);highlight.scale.set(Math.max(p.w,p.d)*.65,Math.max(p.w,p.d)*.65,1);highlight.visible=true;
 }
 function targetFor(m:ViewMode){return m==='world'?new T.Vector3(0,-WORLD_RADIUS,0):new T.Vector3(campusCenter.x,0,campusCenter.z);}
 function positionFor(m:ViewMode,target:T.Vector3){return m==='plan'?target.clone().add(new T.Vector3(0,330,3.301)):target.clone().add(m==='world'?new T.Vector3(100,305,185):new T.Vector3(140,190,238));}
 function resize(){
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  const aspect=w/h,portrait=w<=700&&aspect<.8;
  const plan=mode==='plan',framedPlan=plan&&!portrait&&h>500;
  // Keep the whole plan between the tabs and the landmark strip.
  const planDepth=campusExtent.maxZ-campusExtent.minZ;
  const planExtent=framedPlan?Math.max(320,planDepth*h/Math.max(250,h-271)):320;
  const extent=(plan?planExtent:278)+55*curve,minWidth=portrait?328-13*curve:306-curve;
  const view=Math.max(extent,minWidth/aspect);
  camera.left=-view*aspect/2;camera.right=view*aspect/2;camera.top=view/2;camera.bottom=-view/2;
  const verticalOffset=portrait?-Math.min(h*.045,38):framedPlan?Math.min(h*.08,55):0;
  camera.setViewOffset(w,h,w>900?-Math.min(w*.06,95):0,verticalOffset,w,h);camera.updateProjectionMatrix();walk.camera.aspect=aspect;walk.camera.updateProjectionMatrix();if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h)renderer.setSize(w,h);
 }
 const observer=new ResizeObserver(resize);observer.observe(host);
 camera.position.copy(positionFor(mode,targetFor(mode)));controls.target.copy(targetFor(mode));
 controls.enableRotate=mode!=='plan';
 controls.update();morph(curve);resize();
 if(mode==='walk'){
  scene.background=new T.Color(walkSky);
  scene.fog=new T.Fog(walkSky,55,210);
  controls.enabled=false;
  walk.setActive(true);
 }
 function setMode(next:ViewMode){
  walk.setActive(false);mode=next;scene.background=next==='walk'?new T.Color(walkSky):null;scene.fog=next==='walk'?new T.Fog(walkSky,55,210):null;focusTransition=null;pendingFocus=null;controls.autoRotate=false;controls.enabled=false;auto=false;
  controls.maxPolarAngle=next==='world'?Math.PI-.01:Math.PI*.48;
  const target=targetFor(next);
  transition={start:performance.now(),from:curve,to:next==='world'?1:0,fromPos:camera.position.clone(),toPos:positionFor(next,target),fromTarget:controls.target.clone(),toTarget:target,fromZoom:camera.zoom,toZoom:1};
  resize();
 }
 function focusPlace(id:string){
  if(mode!=='world')return;
  if(transition){pendingFocus=id;return;}
  const anchor=worldLayout.get(id);if(!anchor)return;
  const target=targetFor('world'),from=camera.position.clone().sub(controls.target).normalize();
  const direction=anchor.normal.clone().add(new T.Vector3(0,.11,0)).normalize();
  focusTransition=null;
  focusTransition={start:performance.now(),from,rotation:new T.Quaternion().setFromUnitVectors(from,direction),target,fromTarget:controls.target.clone(),distance:camera.position.distanceTo(controls.target)};
  controls.enabled=false;controls.autoRotate=false;
 }
 const raycaster=new T.Raycaster(),pointer=new T.Vector2();let down={x:0,y:0},dragged=false;
 function hit(e:PointerEvent){const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);scene.updateMatrixWorld(true);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects([...pickables,...morphSurfaces.filter(s=>s.mesh.visible).map(s=>s.mesh),...(globe.visible?[globe]:[])],true);if(!hits.length)return null;let o:T.Object3D|null=hits[0].object;while(o&&!o.userData.placeId)o=o.parent;return o?.userData.placeId as string||null;}
 function onDown(e:PointerEvent){down={x:e.clientX,y:e.clientY};dragged=false;}
 function onMove(e:PointerEvent){if(mode==='walk')return;if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)dragged=true;if(!e.buttons)renderer.domElement.style.cursor=hit(e)?'pointer':mode==='plan'?'grab':'grab';}
 function onUp(e:PointerEvent){if(mode!=='walk'&&!dragged&&!transition&&!focusTransition){const id=hit(e);if(id)options.onSelect(id);}}
 function onKey(e:KeyboardEvent){if(mode==='walk')return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','Home'].includes(e.key))e.preventDefault();const v=new T.Vector3();if(e.key==='ArrowUp')v.z=-5;if(e.key==='ArrowDown')v.z=5;if(e.key==='ArrowLeft')v.x=-5;if(e.key==='ArrowRight')v.x=5;camera.position.add(v);controls.target.add(v);if(e.key==='+')zoom(1.2);if(e.key==='-')zoom(1/1.2);if(e.key==='Home')setMode(mode);}
 renderer.domElement.addEventListener('pointerdown',onDown);renderer.domElement.addEventListener('pointermove',onMove);renderer.domElement.addEventListener('pointerup',onUp);renderer.domElement.addEventListener('keydown',onKey);
 function zoom(factor:number){if(mode==='walk'){walk.zoom(factor);return;}camera.zoom=T.MathUtils.clamp(camera.zoom*factor,.55,3.5);camera.updateProjectionMatrix();}
 const viewDir=new T.Vector3();
 function animate(now:number){if(disposed)return;raf=requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;if(overlayPaused)return;
  if(transition){const t=reduced?1:Math.min((now-transition.start)/1100,1),e=t*t*(3-2*t);morph(T.MathUtils.lerp(transition.from,transition.to,e));camera.position.lerpVectors(transition.fromPos,transition.toPos,e);controls.target.lerpVectors(transition.fromTarget,transition.toTarget,e);camera.zoom=T.MathUtils.lerp(transition.fromZoom,transition.toZoom,e);resize();camera.lookAt(controls.target);if(t===1){transition=null;controls.enabled=mode!=='walk';if(mode==='walk')walk.setActive(true);controls.enableRotate=mode!=='plan';controls.mouseButtons.LEFT=mode==='plan'?T.MOUSE.PAN:T.MOUSE.ROTATE;controls.update();if(pendingFocus){const id=pendingFocus;pendingFocus=null;focusPlace(id);}}}
  else if(focusTransition){
   const t=reduced?1:Math.min((now-focusTransition.start)/850,1),e=t*t*(3-2*t);
   focusRotation.identity().slerp(focusTransition.rotation,e);
   focusDirection.copy(focusTransition.from).applyQuaternion(focusRotation);
   controls.target.lerpVectors(focusTransition.fromTarget,focusTransition.target,e);camera.position.copy(controls.target).addScaledVector(focusDirection,focusTransition.distance);camera.lookAt(controls.target);
   if(t===1){focusTransition=null;controls.enabled=true;controls.autoRotate=auto&&!reduced;controls.update();}
  }else if(mode!=='walk')controls.update(dt);
  walk.update(dt);
  camera.getWorldDirection(viewDir);
  for(const {p,element} of markerEntries){
   resolvePose(worldLayout.get(p.id)!,curve,pose);const height=p.h+3;
   pos.copy(pose.position).addScaledVector(pose.normal,height);projected.copy(pos).project(camera);
   const relevant=selected===p.id||mode==='world'||mode==='plan'||featuredIds.includes(p.id);
   const facing=normal.copy(pose.normal).dot(cameraToPoint.copy(camera.position).sub(pos).normalize())>.04;
   const visible=mode!=='walk'&&showLabels&&relevant&&facing&&projected.z<1&&Math.abs(projected.x)<.96&&Math.abs(projected.y)<.88;
   element.hidden=!visible;if(visible){element.style.transform='translate('+((projected.x*.5+.5)*host.clientWidth)+'px,'+((-projected.y*.5+.5)*host.clientHeight)+'px) translate(-50%,-100%)';element.classList.toggle('selected',selected===p.id);element.classList.toggle('compact',mode==='plan');}
  }
  const renderCamera=mode==='walk'&&!transition?walk.camera:camera;
  if(pondWater){
   pondWater.getWorldPosition(pondWaterPosition);
   const nearPond=renderCamera.position.distanceToSquared(pondWaterPosition)<34**2;
   setPondWaterConditions(pondWater,{seconds:now/1000,reflect:mode==='walk'&&!transition&&nearPond,reducedMotion:reduced||mode!=='walk'});
  }
  renderer.render(scene,renderCamera);
 }
 raf=requestAnimationFrame(animate);options.onReady();
 return{walk,setOverlayPaused(value:boolean){overlayPaused=value;},setMode,setSelected(id:string|null){selected=id;updateHighlight();if(id)focusPlace(id);markerEntries.forEach(({p,element})=>element.setAttribute('aria-pressed',String(id===p.id)));},setLabels(value:boolean){showLabels=value;},zoom,reset(){if(mode==='walk')walk.reset();else setMode(mode);},setOrbit(value:boolean){auto=value;controls.autoRotate=value&&!reduced&&mode!=='plan'&&mode!=='walk';},dispose(){disposed=true;cancelAnimationFrame(raf);observer.disconnect();controls.dispose();walk.dispose();if(pondWater)disposePondWater(pondWater);schoolCrest.dispose();signTextures.forEach(t=>t.dispose());worldContext.dispose();globe.material.dispose();campusMaterials.forEach(m=>m.dispose());highlight.material.dispose();scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();if(o instanceof T.Mesh){o.geometry.dispose();if(o.material instanceof T.MeshBasicMaterial)o.material.dispose();}});environment.dispose();disposeShared();renderer.dispose();renderer.domElement.remove();labels.remove();}};
}
