import * as T from 'three';
import {metricUV, surfaceMaterial} from './materials';

// The July 2023 official Main Entrance panorama shows an arched folding gate,
// brick boundary and a small cream guard booth on the K side (left on entry).
// The raised balcony belongs to the neighbouring building, not this gate.
// The 2025 Gate A street photograph corroborates the right solid brick pier.
// Dimensions are reconstructed; the photographs do not supply measurements.
const metal = '#303a38';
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

function pier(group: T.Group, x: number, z: number, height=2.45) {
  block(group,x,height/2,z,.72,height,.84,brick);
  block(group,x,height+.065,z,.85,.13,.96,brick);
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
  foldingGate(group,-5.82,-4.82,5);
  foldingGate(group,4.82,5.82,5);
  for (const x of [-6.45,6.45]) pier(group,x,0);
  // The official 2022 frontage photo shows a low brick school-name wall to
  // the K side. Its text is supplied by the scene's signage layer.
  pier(group,-15.35,0,2.12);
  block(group,-11.02,1.0,0,8.05,2.0,.55,brick);
  block(group,-11.02,2.05,0,8.18,.10,.65,brick);
  // In the 2025 street view the Gate A plaque is on this solid Hall-side pier.
  block(group,9.63,.96,0,5.66,1.92,.55,brick);
  block(group,9.63,1.98,0,5.78,.12,.65,brick);
  pier(group,12.85,0,2.13);
  // A thin gate track reads as a threshold, without a raised walking obstacle.
  block(group,0,.08,0,13.2,.12,1.6,'#ad7968');
  block(group,0,.15,0,12,.035,.055,metal);

  const booth = new T.Group();
  booth.name = 'Main Entrance guard booth';
  booth.position.set(-8.6,0,-2);
  group.add(booth);
  block(booth,0,1.36,0,3.25,2.72,3,'#deddd1');
  block(booth,0,2.82,0,3.7,.22,3.52,'#e9eae5');
  block(booth,0,2.98,0,3.88,.13,3.67,'#dedfd8');
  // The broad booth window faces the entrance passage, not the outside wall.
  block(booth,1.645,1.70,0,.07,1.05,2.1,'#536963');
  block(booth,1.72,1.12,0,.23,.12,2.26,'#e9eae5');
  for (let z=-.9;z<=.9;z+=.30) block(booth,1.70,1.70,z,.045,1.08,.035,metal);
  for (const y of [1.17,2.23]) block(booth,1.705,y,0,.05,.045,2.16,metal);
  block(booth,0,1.38,-1.525,.91,2.31,.065,'#435552');
  block(booth,0,1.78,-1.56,.71,.81,.035,'#536963');
  block(booth,.29,1.12,-1.59,.07,.09,.05,'#798378');

  planter(group,-6.35,-1.3,.85);
  planter(group,-7.1,-4.15,.7);
  planter(group,7.3,-1.3,1.05);
  planter(group,8.2,-1.1,.75);
  planter(group,12.65,-1.2,.95);
  return group;
}
