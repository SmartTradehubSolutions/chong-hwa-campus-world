import * as T from 'three';
import {metricUV, surfaceMaterial} from './materials';

// The July 2023 official Main Entrance panorama shows an arched folding gate,
// brick boundary, small cream guard booth and a higher concrete entrance porch.
// Dimensions are reconstructed; the photograph does not supply measurements.
const metal = '#303a38';
const pale = '#e9eae5';
const brick = '#a46c54';
const up = new T.Vector3(0, 1, 0);

function mesh(group: T.Group, geometry: T.BufferGeometry, color: string, x=0, y=0, z=0) {
  const result = new T.Mesh(metricUV(geometry), surfaceMaterial(color));
  result.position.set(x, y, z);
  result.castShadow = result.receiveShadow = true;
  group.add(result);
  return result;
}

function block(group: T.Group, x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
  return mesh(group, new T.BoxGeometry(w, h, d), color, x, y, z);
}

function bar(group: T.Group, a: T.Vector3, b: T.Vector3, radius=.035, color=metal) {
  const direction = b.clone().sub(a);
  const result = mesh(group, new T.CylinderGeometry(radius, radius, direction.length(), 6), color);
  result.position.copy(a).add(b).multiplyScalar(.5);
  result.quaternion.setFromUnitVectors(up, direction.normalize());
  return result;
}

function foldingGate(group: T.Group, from: number, to: number, bays: number) {
  const gate = new T.Group();
  gate.name = 'Main Entrance curved folding gate';
  group.add(gate);
  const step = (to-from)/bays;
  for (let i=0; i<=bays; i++) {
    const x = from+i*step;
    // Rounded hoops continue down into two upright tubes; they are not spikes.
    mesh(gate, new T.TorusGeometry(.20, .035, 6, 12, Math.PI), metal, x, 2.03, 0);
    for (const dx of [-.20, .20]) bar(gate, new T.Vector3(x+dx,.29,0), new T.Vector3(x+dx,2.03,0));
    mesh(gate, new T.TorusGeometry(.10,.045,5,12), metal, x,.15,0);
    if (i===bays) continue;
    // Real crossed scissor rails connect adjacent uprights at two heights.
    for (const low of [.39, 1.05]) {
      bar(gate,new T.Vector3(x,low,-.065),new T.Vector3(x+step,low+.69,-.065),.032);
      bar(gate,new T.Vector3(x,low+.69,.065),new T.Vector3(x+step,low,.065),.032);
    }
  }
  block(gate,(from+to)/2,.24,0,to-from+.25,.09,.15,metal);
}

function pier(group: T.Group, x: number, z: number, height=2.75) {
  block(group,x,height/2,z,.72,height,.84,brick);
  block(group,x,height+.065,z,.85,.13,.96,'#dedfd8');
  block(group,x,.12,z,.88,.22,1.0,'#c8c9ba');
}

function planter(group: T.Group, x: number, z: number, scale=1) {
  const plant = new T.Group();
  plant.position.set(x,0,z);plant.scale.setScalar(scale);
  mesh(plant,new T.CylinderGeometry(.33,.24,.48,12),'#a87a61',0,.25,0);
  mesh(plant,new T.CylinderGeometry(.34,.34,.075,12),'#b96950',0,.49,0);
  mesh(plant,new T.CylinderGeometry(.27,.27,.025,12),'#4b4939',0,.50,0);
  bar(plant,new T.Vector3(0,.48,0),new T.Vector3(0,.94,0),.045,'#847359');
  const crown=mesh(plant,new T.IcosahedronGeometry(.44,1),'#487958',0,1.1,0);
  crown.scale.set(.8,1.35,.8);
  group.add(plant);
}

export function createMainEntrance() {
  const group = new T.Group();
  group.name = 'Main Entrance';

  // Keep the centre open for play. The photograph shows the lattice extended;
  // the same gate is partially retracted here so visitors can enter the school.
  foldingGate(group,-5.82,-3.25,7);
  foldingGate(group,4.82,5.82,5);
  for (const x of [-6.45,6.45]) pier(group,x,0);
  pier(group,-13.2,0,2.6);
  block(group,-9.82,.68,0,6.05,1.36,.46,brick);
  block(group,-9.82,1.41,0,6.2,.14,.59,'#dedfd8');
  for (let x=-12.8;x<-6.85;x+=.34) block(group,x,1.96,0,.045,1.0,.055,metal);
  for (const y of [1.53,2.40]) block(group,-9.82,y,0,6.10,.065,.085,metal);
  // A thin gate track reads as a threshold, without a raised walking obstacle.
  block(group,0,.08,0,13.2,.12,1.6,'#ad7968');
  block(group,0,.15,0,12,.035,.055,metal);

  const booth = new T.Group();
  booth.name = 'Main Entrance guard booth';
  group.add(booth);
  block(booth,8.6,1.36,-.48,3.25,2.72,3.0,'#deddd1');
  block(booth,8.6,2.82,-.48,3.7,.22,3.52,'#e9eae5');
  block(booth,8.6,2.98,-.48,3.88,.13,3.67,'#dedfd8');
  block(booth,8.35,1.70,1.035,2.1,1.05,.07,'#536963');
  block(booth,8.35,1.12,1.12,2.26,.12,.23,'#e9eae5');
  for (let x=7.45;x<=9.25;x+=.30) block(booth,x,1.70,1.09,.035,1.08,.045,metal);
  for (const y of [1.17,2.23]) block(booth,8.35,y,1.095,2.16,.045,.05,metal);
  block(booth,6.955,1.38,-.42,.065,2.31,.91,'#435552');
  block(booth,6.92,1.78,-.42,.035,.81,.71,'#536963');
  block(booth,6.89,1.12,-.13,.05,.09,.07,'#798378');

  // The higher hall-side portico, visible at panorama yaw 270°, is a separate
  // entrance-side structure. No invented school-name arch crosses the drive.
  const porch = new T.Group();
  porch.name = 'Main Entrance covered approach';
  group.add(porch);
  block(porch,8.3,.15,-6.85,8.4,.23,6.7,'#ad7968');
  block(porch,8.3,5.66,-6.85,8.65,.42,7.15,pale);
  block(porch,8.3,5.94,-6.85,8.92,.14,7.42,'#dedfd8');
  for (const z of [-3.85,-9.8]) {
    block(porch,4.45,2.80,z,.56,5.6,.66,pale);
    block(porch,4.45,.17,z,.84,.30,.94,'#c8c9ba');
    block(porch,8.3,5.35,z,8.2,.45,.30,pale);
  }
  block(porch,11.88,2.72,-7.12,.85,5.44,5.5,brick);
  block(porch,11.88,5.45,-7.12,1.0,.17,5.67,pale);
  // Shallow soffit ribs make the elevated canopy readable from the walk camera.
  for (let z=-9.4;z<-4.1;z+=1.35) block(porch,8.1,5.39,z,7.8,.16,.18,pale);
  block(porch,10.4,1.55,-9.94,2.08,3.1,.12,'#435552');
  block(porch,10.4,2.05,-9.85,1.72,1.23,.045,'#354f50');
  for (const x of [9.82,10.4,10.98]) block(porch,x,1.55,-9.79,.055,2.95,.065,'#798378');

  planter(group,-7.25,-1.1,1.05);
  planter(group,-8.25,-.95,.75);
  planter(group,-6.35,-1.52,.7);
  planter(group,12.82,-4.48,.95);
  planter(group,12.75,-5.65,.72);
  return group;
}
