import * as T from 'three';
import {treeGeometry,foliageMaterial} from './vegetation';
import {surfaceMaterial,metricUV} from './materials';
import {WORLD_RADIUS,sphereNormal,type WorldAnchor} from './world-layout.mjs';
import type {Place} from './data';

type MeshData={positions:number[];normals:number[];indices:number[]};
type Instance={normal:T.Vector3;scale:T.Vector3;height:number;yaw?:number;tint?:T.Color};
const UP=new T.Vector3(0,1,0),R=WORLD_RADIUS;
function terrainVariation(x:number,y:number,z:number){
 const broad=Math.sin(x*6+y*4)*Math.cos(z*7-y*3);
 const finer=Math.sin(z*13+x*5)*Math.cos(y*12-z*5);
 return T.MathUtils.smoothstep(broad+finer*.28,-.85,.85);
}

export function createWorldTerrain(){
 const geometry=new T.SphereGeometry(R-.4,72,48);
 const positions=geometry.getAttribute('position'),colors=new Float32Array(positions.count*3);
 const meadow=new T.Color('#9bb477'),grove=new T.Color('#5e8c65'),color=new T.Color();
 for(let i=0;i<positions.count;i++){
  const shade=terrainVariation(positions.getX(i)/R,positions.getY(i)/R,positions.getZ(i)/R);
  color.copy(meadow).lerp(grove,shade).toArray(colors,i*3);
 }
 geometry.setAttribute('color',new T.BufferAttribute(colors,3));
 const ground=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.93,transparent:true}));
 ground.name='world-terrain';
 ground.position.y=-R;
 ground.receiveShadow=true;
 return ground;
}

function empty():MeshData{return{positions:[],normals:[],indices:[]};}
function vertex(data:MeshData,p:T.Vector3){data.positions.push(p.x,p.y,p.z);const n=p.clone().normalize();data.normals.push(n.x,n.y,n.z);}
function geometry(data:MeshData){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(data.normals,3));g.setIndex(data.indices);metricUV(g);g.computeBoundingSphere();return g;}
function ribbon(data:MeshData,path:T.Vector3[],width:number,radius:number){
 const start=data.positions.length/3;
 path.forEach((n,i)=>{const tangent=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]);const side=tangent.cross(n).normalize().multiplyScalar(width/2);const centre=n.clone().multiplyScalar(radius);vertex(data,centre.clone().add(side).normalize().multiplyScalar(radius));vertex(data,centre.clone().sub(side).normalize().multiplyScalar(radius));if(i){const k=start+i*2;data.indices.push(k-2,k,k-1,k-1,k,k+1);}});
}
function disc(data:MeshData,normal:T.Vector3,rx:number,rz:number,radius:number){
 const q=new T.Quaternion().setFromUnitVectors(UP,normal),start=data.positions.length/3;
 vertex(data,normal.clone().multiplyScalar(radius));
 for(let i=0;i<=36;i++){const angle=i/36*Math.PI*2;const p=new T.Vector3(Math.cos(angle)*rx,R,Math.sin(angle)*rz).applyQuaternion(q).normalize().multiplyScalar(radius);vertex(data,p);if(i)data.indices.push(start,start+i+1,start+i);}
}
export function createWorldContext(layout:Map<string,WorldAnchor>,places:Place[]){
 const group=new T.Group(),materials:T.MeshStandardMaterial[]=[];
 const mat=(color:string)=>{const m=surfaceMaterial(color).clone();m.transparent=true;m.side=T.DoubleSide;materials.push(m);return m;};
 function mesh(data:MeshData,color:string,tint?:string){const finish=mat(color);if(tint)finish.color.set(tint);const object=new T.Mesh(geometry(data),finish);object.receiveShadow=true;group.add(object);return object;}
 const pads=empty(),roadBorder=empty(),roads=empty(),lines=empty();
 const nodes=places.map(p=>({p,normal:layout.get(p.id)!.normal,clearance:Math.hypot(p.w,p.d)*.55+6}));
 for(const n of nodes)disc(pads,n.normal,n.p.w*.68+4,n.p.d*.68+4,R+.13);
 const edges=new Set<string>(),roadSamples:T.Vector3[]=[];
 nodes.forEach((node,i)=>{
  const neighbors=nodes.map((n,j)=>({j,d:node.normal.distanceTo(n.normal)})).filter(a=>a.j!==i).sort((a,b)=>a.d-b.d).slice(0,3);
  for(const {j}of neighbors){const key=[i,j].sort((a,b)=>a-b).join('-');if(edges.has(key))continue;edges.add(key);
   const a=node.normal,b=nodes[j].normal,path=Array.from({length:25},(_,k)=>a.clone().lerp(b,k/24).normalize());
   roadSamples.push(...path);ribbon(roadBorder,path,6.8,R+.23);ribbon(roads,path,4.5,R+.28);
   for(let k=1;k<23;k+=4)ribbon(lines,path.slice(k,k+2),.16,R+.34);
  }
 });
 mesh(pads,'#d5d5b4','#f0e7d0');mesh(roadBorder,'#d7dcc0','#d0c5ab');mesh(roads,'#889e91','#c1cec8');mesh(lines,'#ede5cd');
 const trunks:Instance[]=[],houses:Instance[]=[],roofs:Instance[]=[],windows:Instance[]=[];
 const lanterns:Instance[]=[],lampHeads:Instance[]=[];
 const placedHomes:T.Vector3[]=[];
 for(let i=0;i<950;i++){
  const sampleIndex=(i*373)%950; const n=sphereNormal(sampleIndex,950,1.7);
  if(nodes.some(node=>n.distanceTo(node.normal)*R<node.clearance+4))continue;
  if(roadSamples.some(s=>n.distanceTo(s)*R<4.3))continue;
  const seed=Math.abs((Math.sin(i*18.173)*43758.5453)%1),cover=terrainVariation(n.x,n.y,n.z),h=3+seed*2.4+cover*1.8;
  if(i%17===0&&houses.length<34&&placedHomes.every(p=>p.distanceTo(n)*R>18)){
   const w=7+(i%3)*1.7,d=6+(i%4)*1.2,height=4.5+(i%3)*1.5,yaw=i*.83;
   houses.push({normal:n,scale:new T.Vector3(w,height,d),height:height/2,yaw});
   roofs.push({normal:n,scale:new T.Vector3(w*.8,2.5,d*.8),height:height+1.2,yaw});
   windows.push({normal:n,scale:new T.Vector3(w*.8,.65,d+.12),height:height*.65,yaw});
   placedHomes.push(n);
  }else if(trunks.length<390&&seed<.22+cover*.83){
   const spread=.78+Math.abs(Math.sin(i*2.94))*.45;
   const tint=new T.Color().setRGB(.76+seed*.31,.88+cover*.14,.79+cover*.18);
   trunks.push({normal:n,scale:new T.Vector3(h*spread,h,h*spread),height:0,yaw:i*.4,tint});
  }
 }
 roadSamples.filter((_,i)=>i%38===0).forEach((n,i)=>{if(nodes.some(node=>n.distanceTo(node.normal)*R<node.clearance))return;
  const offset=n.clone().add(new T.Vector3(.045,0,.02)).normalize();
  lanterns.push({normal:offset,scale:new T.Vector3(.2,4.2,.2),height:2.1});
  lampHeads.push({normal:offset,scale:new T.Vector3(1.1,.3,1.1),height:4.3,yaw:i});
 });
 function instances(items:Instance[],geom:T.BufferGeometry,color:string,custom?:T.MeshStandardMaterial,castShadow=true){
  if(!items.length)return;
  const finish=custom?custom.clone():mat(color);if(custom){finish.transparent=true;materials.push(finish);}const m=new T.InstancedMesh(geom,finish,items.length),matrix=new T.Matrix4(),q=new T.Quaternion(),yawQ=new T.Quaternion(),p=new T.Vector3();
  items.forEach((a,i)=>{q.setFromUnitVectors(UP,a.normal);yawQ.setFromAxisAngle(UP,a.yaw||0);q.multiply(yawQ);p.copy(a.normal).multiplyScalar(R+a.height+.4);matrix.compose(p,q,a.scale);m.setMatrixAt(i,matrix);if(custom&&a.tint)m.setColorAt(i,a.tint);});
  m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.castShadow=castShadow;m.receiveShadow=true;m.computeBoundingSphere();group.add(m);return m;
 }
 const cube=new T.BoxGeometry(1,1,1),roof=new T.ConeGeometry(1,1,4);roof.rotateY(Math.PI/4);
 const grove=treeGeometry(2,150);
 const treeTrunks=instances(trunks,grove.wood,'#847359',undefined,false);if(treeTrunks)treeTrunks.name='world-tree-trunks';
 instances(trunks,grove.leaves,'#4c8058',foliageMaterial);
 instances(houses,cube,'#e9ddbd');instances(roofs,roof,'#b96950');instances(windows,cube,'#68948f');
 instances(lanterns,cube,'#798378',undefined,false);instances(lampHeads,cube,'#f0d9a4',undefined,false);
 group.userData.treeCount=trunks.length;group.userData.houseCount=houses.length;group.userData.roadCount=edges.size;
 return{group,setCurve(curve:number){const scale=curve**3;group.visible=curve>.025;group.scale.setScalar(scale);group.position.y=-R*scale;const opacity=T.MathUtils.smoothstep(curve,.15,.7);materials.forEach(m=>{m.opacity=opacity;m.depthWrite=opacity>.85;});},dispose(){materials.forEach(m=>m.dispose());}};
}
