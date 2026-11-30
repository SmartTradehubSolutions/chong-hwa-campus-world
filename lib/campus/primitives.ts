import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {CampusFootprint} from './campus-footprints.mjs';
import type {Place} from './data';
import {createBianXingHu} from './pond';
import {surfaceMaterial,metricUV,disposeMaterials} from './materials';
export const material=surfaceMaterial;
const boxGeometries=new Map<string,T.BufferGeometry>();
const cube=new T.BoxGeometry(1,1,1),roundedCube=new RoundedBoxGeometry(1,1,1,1,.1);
export function box(g:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,color:string){const key=[w,h,d].join(':');if(!boxGeometries.has(key))boxGeometries.set(key,metricUV((Math.max(w,h,d)<1.8&&Math.min(w,h,d)>.08?roundedCube:cube).clone(),new T.Vector3(w,h,d)));const m=new T.Mesh(boxGeometries.get(key)!,material(color));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function windows(g:T.Group,w:number,d:number,h:number,floors:number){
 const points:{p:T.Vector3;s:T.Vector3}[]=[]; const cols=Math.max(2,Math.floor(w/3.7)),rows=floors;
 for(let f=0;f<rows;f++){const y=1.5+f*(h-1.6)/rows;
 for(let c=0;c<cols;c++){const x=-w/2+(c+.5)*w/cols;
 for(const sign of [-1,1])points.push({p:new T.Vector3(x,y,sign*(d/2+.04)),s:new T.Vector3(w/cols*.53,(h/rows)*.42,.1)});}
 const sideCols=Math.max(2,Math.floor(d/3.7));
 for(let c=0;c<sideCols;c++){const z=-d/2+(c+.5)*d/sideCols;for(const sign of [-1,1])points.push({p:new T.Vector3(sign*(w/2+.04),y,z),s:new T.Vector3(.1,(h/rows)*.42,d/sideCols*.55)});}}
 const mesh=new T.InstancedMesh(cube,material('#354f50'),points.length),m=new T.Matrix4(),q=new T.Quaternion();points.forEach((a,i)=>{m.compose(a.p,q,a.s);mesh.setMatrixAt(i,m);});g.add(mesh);
}
function block(g:T.Group,w:number,d:number,h:number,floors:number,roof=true){
 box(g,0,h/2,0,w,h,d,'#e1e3df');
 windows(g,w,d,h,floors);
 for(const side of [-1,1]){
  for(let f=0;f<floors;f++){const y=(f+.52)*h/floors;box(g,0,y,side*(d/2+.09),w-1.4,h/floors*.4,.12,'#435552');box(g,0,y-h/floors*.29,side*(d/2+.15),w,.55,.16,'#e9eae5');}
  for(let x=-w/2+1;x<w/2;x+=4.5)box(g,x,h/2,side*(d/2+.2),.42,h,.35,'#e7e8e1');
  for(const x of [-w/2+2,w/2-2])box(g,x,h/2,side*(d/2+.24),2.2,h-.9,.3,'#a9705a');
 }
 for(let f=1;f<=floors;f++)box(g,0,f*h/floors-.2,0,w+.25,.35,d+.25,'#ecece6');
 box(g,0,.5,0,w+1,1,d+1,'#c8c9ba');
 if(roof){const roofShape=new T.Shape();roofShape.moveTo(-d/2-1,0);roofShape.lineTo(0,3);roofShape.lineTo(d/2+1,0);roofShape.closePath();
 const geom=new T.ExtrudeGeometry(roofShape,{depth:w+2,bevelEnabled:false});geom.rotateY(-Math.PI/2);geom.translate((w+2)/2,h,0);metricUV(geom);const m=new T.Mesh(geom,material('#787d79'));m.castShadow=true;g.add(m);}
 // Recessed glazing, narrow mullions, sills and downpipes add storey depth.
 for(const side of [-1,1]){
  const cols=Math.max(2,Math.floor(w/4.5));
  for(let f=0;f<floors;f++){
   const y=(f+.55)*h/floors,wh=h/floors*.34;
   for(let c=0;c<cols;c++){
    const x=-w/2+(c+.5)*w/cols,ww=w/cols*.55;
    box(g,x,y,side*(d/2+.19),ww,wh,.035,'#354f50');
    box(g,x,y,side*(d/2+.23),.055,wh,.065,'#798378');
    box(g,x,y-wh/2-.08,side*(d/2+.28),ww+.24,.12,.36,'#dedfd8');
   }
  }
  for(const x of [-w/2+.7,w/2-.7])box(g,x,h*.48,side*(d/2+.4),.11,h*.95,.13,'#798378');
  box(g,0,h+.05,side*(d/2+.4),w+.9,.18,.22,'#798378');
 }

}
function oval(rx:number,rz:number,y:number,color:string,inner=0){
  const shape = new T.Shape();
  shape.moveTo(rx, 0);
  for (let i = 1; i <= 64; i++) {
    const angle = i / 64 * Math.PI * 2;
    shape.lineTo(Math.cos(angle) * rx, Math.sin(angle) * rz);
  }
  if (inner) {
    const hole = new T.Path();
    hole.moveTo(rx - inner, 0);
    for (let i = 63; i >= 0; i--) {
      const angle = i / 64 * Math.PI * 2;
      hole.lineTo(Math.cos(angle) * (rx - inner), Math.sin(angle) * (rz - inner));
    }
    shape.holes.push(hole);
  }
  const geometry = new T.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y, 0);
  const mesh = new T.Mesh(metricUV(geometry), material(color));
  mesh.receiveShadow = true;
  return mesh;
}

const concrete = '#e9eae5';
const brick = '#a66d53';
const steel = '#303a38';
const recess = '#435552';
const glazing = '#354f50';

function horizontalOutline(outline: CampusFootprint, widthScale = 1, depthScale = 1) {
  const shape = new T.Shape();
  const [[x, z], ...remainder] = outline;
  shape.moveTo(x * widthScale, -z * depthScale);
  for (const [px, pz] of remainder) shape.lineTo(px * widthScale, -pz * depthScale);
  shape.closePath();
  return shape;
}

function facadeEdges(outline: CampusFootprint) {
  const edges = outline.map(([x, z], index) => {
    const [nextX, nextZ] = outline[(index + 1) % outline.length];
    return { x, z, nextX, nextZ };
  });
  const signedArea = edges.reduce((sum, { x, z, nextX, nextZ }) => sum + x * nextZ - nextX * z, 0);
  return edges.map(({ x, z, nextX, nextZ }) => {
    const width = Math.hypot(nextX - x, nextZ - z);
    const yaw = Math.atan2(z - nextZ, nextX - x) + (signedArea > 0 ? Math.PI : 0);
    return { x: (x + nextX) / 2, z: (z + nextZ) / 2, width, yaw };
  });
}

function solid(
  g: T.Group, shape: T.Shape, height: number, color: string, rotation: [number, number, number],
  position: [number, number, number],
) {
  const geometry = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geometry.rotateX(rotation[0]);
  geometry.rotateY(rotation[1]);
  geometry.rotateZ(rotation[2]);
  geometry.translate(...position);
  metricUV(geometry);
  const mesh = new T.Mesh(geometry, material(color));
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
}

function galleryRail(g: T.Group, x: number, y: number, z: number, width: number) {
  box(g, x, y + .86, z, width, .08, .1, steel);
  box(g, x, y + .18, z, width, .06, .08, steel);
  const posts = Math.ceil(width / .84);
  for (let i = 0; i <= posts; i++) {
    box(g, x + width * (i / posts - .5), y + .48, z, .06, .8, .065, steel);
  }
}

function tower(g: T.Group, { w, d, h, floors = 14, outline }: Place) {
  // Main Entrance and Dataran panoramas show opposite sides of the pale grid and brick cores.
  const podiumTop = h * .31;
  const gridWidth = w * .64;
  const gridDepth = d * .61;
  const grid = new T.Group();
  grid.position.set(-w * .15, 0, d * .035);
  grid.rotation.y = outline ? -.27 : 0;
  g.add(grid);
  const storeys = Math.max(1, floors - 4);
  const floorHeight = (h - podiumTop) / storeys;
  const columns = Math.max(5, Math.round(gridWidth / 3));
  const bay = gridWidth / columns;
  box(grid, 0, (h + podiumTop) / 2, 0, gridWidth, h - podiumTop, gridDepth, concrete);
  for (const side of [-1, 1]) {
    const face = side * (gridDepth / 2 + .035);
    for (let row = 0; row < storeys; row++) {
      const y = podiumTop + (row + .49) * floorHeight;
      for (let col = 0; col < columns; col++) {
        const x = (col + .5 - columns / 2) * bay;
        box(grid, x, y, face, bay * .78, floorHeight * .59, .09, glazing);
        box(grid, x, y - floorHeight * .31, face + side * .12, bay * .86, .12, .28, concrete);
        box(grid, x, y, face + side * .09, .055, floorHeight * .59, .08, steel);
      }
    }
    for (let col = 0; col <= columns; col++) {
      const x = (col - columns / 2) * bay;
      box(grid, x, (h + podiumTop) / 2, face + side * .16, .22, h - podiumTop, .35, concrete);
    }
  }
  const stairX = w * .35;
  const stairWidth = w * .24;
  const stairDepth = d * .72;
  const stairZ = d * .035;
  box(g, stairX, h / 2, stairZ, stairWidth, h, stairDepth, brick);
  const stairGlassX = stairX - stairWidth * .15;
  for (const side of [-1, 1]) {
    for (let i = 0; i < storeys; i++) {
      const y = podiumTop + (i + .49) * floorHeight;
      box(g, stairGlassX, y, stairZ + side * (stairDepth / 2 + .065), stairWidth * .59, floorHeight * .8, .13, glazing);
      box(g, stairGlassX, y - floorHeight * .41, stairZ + side * (stairDepth / 2 + .13), stairWidth * .63, .12, .2, concrete);
    }
  }
  box(grid, 0, h - .12, 0, gridWidth + .45, .25, gridDepth + .45, concrete);
  box(grid, -gridWidth * .19, h + .38, -d * .07, gridWidth * .21, .75, d * .29, '#d0d3c7');

  // The school-side galleries wrap the irregular podium behind its slab edges.
  const podium: CampusFootprint = outline ?? [
    [-w * .49, d * .34], [w * .49, d * .49], [w * .49, -d * .34],
    [w * .25, -d * .46], [0, -d * .5], [-w * .25, -d * .46], [-w * .49, -d * .34],
  ];
  const terrace = horizontalOutline(podium);
  solid(g, horizontalOutline(podium, .9, .57), podiumTop, '#d1d5d0', [-Math.PI / 2, 0, 0], [0, 0, 0]);
  const podiumFloor = podiumTop / 4;
  for (let row = 0; row <= 4; row++) {
    const y = row * podiumFloor;
    solid(g, terrace, .43, concrete, [-Math.PI / 2, 0, 0], [0, y, 0]);
  }
  for (const { x, z, width, yaw } of facadeEdges(podium)) {
    if (width < 3 || Math.cos(yaw) > .1) continue;
    const gallery = new T.Group();
    gallery.position.set(x, 0, z);
    gallery.rotation.y = yaw;
    g.add(gallery);
    const supports = Math.max(1, Math.ceil(width / 5.1));
    const bayWidth = width / supports;
    for (let bayIndex = 0; bayIndex < supports; bayIndex++) {
      const column = (bayIndex - supports / 2) * bayWidth + .36;
      box(gallery, column, podiumTop / 2, -.34, .62, podiumTop, .62, concrete);
      for (let floor = 1; floor < 4; floor++) {
        galleryRail(gallery, column + bayWidth / 2 - .06, floor * podiumFloor + .43, -.23, bayWidth - .59);
      }
    }
  }
  // Tall brick entry with a projecting pale canopy and a clear ground-floor portico.
  const arrivalX = w * .19;
  const arrivalWidth = w * .33;
  const canopyHeight = podiumFloor * 2.25;
  box(g, arrivalX, podiumTop * .63, d * .33, arrivalWidth, podiumTop * .74, d * .19, brick);
  box(g, arrivalX, 1.62, d * .354, arrivalWidth * .63, 3.21, .19, glazing);
  box(g, arrivalX, canopyHeight, d * .397, arrivalWidth, .5, d * .22, concrete);
  for (const side of [-1, 1]) {
    box(g, arrivalX + side * arrivalWidth * .405, podiumTop * .13, d * .33, arrivalWidth * .19, podiumTop * .26, d * .19, brick);
    box(g, arrivalX + side * arrivalWidth * .4, canopyHeight / 2, d * .49, .72, canopyHeight, .78, concrete);
  }
}

function quadrangle(g: T.Group, { w, d, h, floors = 4 }: Place) {
  // The stage panorama shows white open galleries and tall brick stair piers around the grass.
  const floorHeight = h / floors;
  const wingDepth = Math.min(w, d) * .245;
  const innerWidth = w - wingDepth * 2;
  const innerDepth = d - wingDepth * 2;
  const wings: [number, number, number, number][] = [
    [w, 0, -d / 2 + wingDepth / 2, 0],
    [w, 0, d / 2 - wingDepth / 2, Math.PI],
    [innerDepth, -w / 2 + wingDepth / 2, 0, Math.PI / 2],
    [innerDepth, w / 2 - wingDepth / 2, 0, -Math.PI / 2],
  ];

  for (const [width, x, z, yaw] of wings) {
    const wing = new T.Group();
    wing.position.set(x, 0, z);
    wing.rotation.y = yaw;
    g.add(wing);
    const front = wingDepth / 2;
    const corridorDepth = wingDepth * .34;
    const roomDepth = wingDepth - corridorDepth;
    const passage = yaw === Math.PI ? width * .16 : 0;
    const roomZ = -corridorDepth / 2;
    box(wing, 0, (h + floorHeight) / 2, roomZ, width, h - floorHeight, roomDepth, concrete);
    if (passage) {
      const roomWidth = (width - passage) / 2;
      for (const side of [-1, 1]) {
        box(wing, side * (roomWidth + passage) / 2, floorHeight / 2, roomZ, roomWidth, floorHeight, roomDepth, concrete);
      }
    } else {
      box(wing, 0, floorHeight / 2, roomZ, width, floorHeight, roomDepth, concrete);
    }
    for (let floor = 0; floor < floors; floor++) {
      const base = floor * floorHeight;
      const bays = Math.max(4, Math.round(width / 4.5));
      const bayWidth = width / bays;
      box(wing, 0, base + .16, 0, width, .32, wingDepth, concrete);
      if (floor > 0) box(wing, 0, base + .53, front - .1, width, .66, .24, concrete);
      for (let bayIndex = 0; bayIndex < bays; bayIndex++) {
        const bayX = (bayIndex + .5 - bays / 2) * bayWidth;
        const y = base + floorHeight * .57;
        if (floor > 0 || passage === 0 || Math.abs(bayX) > passage / 2 + bayWidth / 2) {
          box(wing, bayX, y, front - corridorDepth + .04, bayWidth * .7, floorHeight * .66, .12, recess);
          box(wing, bayX, y, -front - .035, bayWidth * .56, floorHeight * .44, .11, glazing);
        }
        if (floor > 0) galleryRail(wing, bayX, base + .22, front - .12, bayWidth - .14);
      }
      for (let bayIndex = 0; bayIndex <= bays; bayIndex++) {
        const pierX = (bayIndex - bays / 2) * bayWidth;
        if (floor > 0 || passage === 0 || Math.abs(pierX) > passage / 2 + .25) {
          box(wing, pierX, base + floorHeight / 2, front - .34, .57, floorHeight, .63, concrete);
        }
      }
    }
    for (const side of [-1, 1]) {
      box(wing, side * width * .37, h / 2, front - .27, Math.min(2.3, width * .1), h, .7, brick);
    }
    box(wing, 0, h - .17, 0, width + .2, .42, wingDepth + .28, '#d1d5d0');
  }

  box(g, 0, .2, 0, innerWidth - .7, .16, innerDepth - .7, '#7caa79');
  const radius = Math.min(innerWidth, innerDepth) * .25;
  const stage = new T.CylinderGeometry(radius, radius + .16, .36, 36);
  metricUV(stage);
  const platform = new T.Mesh(stage, material('#c7b79b'));
  platform.position.y = .4;
  platform.castShadow = platform.receiveShadow = true;
  g.add(platform, oval(radius - .23, radius - .23, .584, '#347c5a'));
  const curbWidth = (innerWidth - .7) / 16;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      box(g, (i - 7.5) * curbWidth, .27, side * (innerDepth / 2 - .39), curbWidth, .13, .19, i % 2 ? '#ecece6' : '#a96051');
    }
  }
}

function runningOval(path: T.Path, x: number, z: number, straight: number) {
  const reach = (x - straight) * .55228475;
  const bend = z * .55228475;
  path.moveTo(-straight, z);
  path.lineTo(straight, z);
  path.bezierCurveTo(straight + reach, z, x, bend, x, 0);
  path.bezierCurveTo(x, -bend, straight + reach, -z, straight, -z);
  path.lineTo(-straight, -z);
  path.bezierCurveTo(-straight - reach, -z, -x, -bend, -x, 0);
  path.bezierCurveTo(-x, bend, -straight - reach, z, -straight, z);
}

function roofTrack(g: T.Group, w: number, d: number, h: number) {
  const x = w / 2 - 1.2;
  const z = d / 2 - 1.2;
  const straight = Math.max(0, (w - d) / 2);
  const trackWidth = Math.min(w, d) * .15;
  const border = new T.Shape();
  runningOval(border, x, z, straight);
  solid(g, border, .12, '#b55e4f', [-Math.PI / 2, 0, 0], [0, h + .37, 0]);
  const field = new T.Shape();
  runningOval(field, x - trackWidth, z - trackWidth, straight);
  solid(g, field, .055, '#7caa79', [-Math.PI / 2, 0, 0], [0, h + .49, 0]);
  const stripes = [];
  for (let lane = 0; lane <= 5; lane++) {
    const inset = .3 + lane * (trackWidth - .6) / 5;
    const stripe = new T.Shape();
    runningOval(stripe, x - inset, z - inset, straight);
    const hole = new T.Path();
    runningOval(hole, x - inset - .12, z - inset - .12, straight);
    stripe.holes.push(hole);
    stripes.push(stripe);
  }
  const laneGeometry = new T.ShapeGeometry(stripes);
  laneGeometry.rotateX(-Math.PI / 2);
  laneGeometry.translate(0, h + .52, 0);
  const lanes = new T.Mesh(metricUV(laneGeometry), material('#eee2cb'));
  lanes.receiveShadow = true;
  g.add(lanes);
}

function arena(g: T.Group, { w, d, h, outline }: Place) {
  // The school layout shows a five-storey centre with open ground-level parking and a 200 m roof track.
  const parkingHeight = h * .195;
  const footprint: CampusFootprint = outline ?? [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const plan = horizontalOutline(footprint);
  const horizontal: [number, number, number] = [-Math.PI / 2, 0, 0];
  const colWidth = 1.15;
  solid(g, plan, .15, '#8f9c96', horizontal, [0, 0, 0]);
  solid(g, horizontalOutline(footprint, .64, .64), parkingHeight, recess, horizontal, [0, 0, 0]);
  solid(g, plan, h - parkingHeight, '#d1d5d0', horizontal, [0, parkingHeight, 0]);
  solid(g, plan, .38, '#e2e4dd', horizontal, [0, h, 0]);
  for (const { x, z, width, yaw } of facadeEdges(footprint)) {
    if (width < 4) continue;
    const side = new T.Group();
    side.position.set(x, 0, z);
    side.rotation.y = yaw;
    g.add(side);
    const bays = Math.max(1, Math.round(width / 8));
    for (let i = 0; i <= bays; i++) {
      const columnX = (i - bays / 2) * (width - 1.5) / bays;
      if (i * 2 !== bays) box(side, columnX, parkingHeight / 2, -.64, colWidth, parkingHeight, 1.1, concrete);
    }
    for (const band of [.27, .49, .71, .86]) {
      box(side, 0, h * band, .04, width - 1.25, h * .082, .17, recess);
      box(side, 0, h * (band - .044), .13, width - .29, .39, .47, concrete);
      for (let bay = 0; bay < bays; bay++) {
        const panelX = (bay + .5 - bays / 2) * width / bays;
        box(side, panelX, h * band, .17, colWidth * .74, h * .11, .47, concrete);
      }
    }
    box(side, 0, h + .51, -.11, width, .39, .3, concrete);
  }
  if (outline) {
    const track = new T.Group();
    track.position.set(w * .12, 0, d * .17);
    g.add(track);
    roofTrack(track, w * .585, d * .49, h);
  } else {
    roofTrack(g, w, d, h);
  }
}

function hall(g: T.Group, { w, d, h }: Place) {
  // The school map shows a low hall with a long roof and a horizontal strip below its eaves.
  const eaveHeight = h * .84;
  const canopyHeight = h * .43;
  box(g, 0, eaveHeight / 2, 0, w - 1, eaveHeight, d - 2.3, '#e1e3df');
  const roof = new T.Shape();
  roof.moveTo(-d / 2 - .4, 0);
  roof.lineTo(0, h - eaveHeight);
  roof.lineTo(d / 2 + .4, 0);
  roof.closePath();
  solid(g, roof, w + .70, '#787d79', [0, -Math.PI / 2, 0], [w / 2 + .35, eaveHeight, 0]);
  const columns = Math.max(5, Math.round(w / 5.8));
  for (const side of [-1, 1]) {
    box(g, 0, eaveHeight - .08, side * (d / 2 + .18), w + .6, .26, .35, '#dedfd8');
    box(g, 0, canopyHeight, side * (d / 2 - .25), w - 2.1, .44, 1.75, concrete);
    for (let i = 0; i < columns; i++) {
      const x = (i + .5 - columns / 2) * (w - 2.2) / columns;
      const bay = (w - 2.2) / columns;
      box(g, x, canopyHeight * .48, side * (d / 2 - 1.08), bay * .76, canopyHeight * .72, .13, glazing);
      box(g, x, eaveHeight * .75, side * (d / 2 - 1.06), bay * .8, eaveHeight * .19, .14, recess);
      box(g, x - bay / 2, canopyHeight * .5, side * (d / 2 + .15), .57, canopyHeight, .68, concrete);
    }
    box(g, w / 2 - 1.1, canopyHeight * .5, side * (d / 2 + .15), .57, canopyHeight, .68, concrete);
  }
  box(g, 0, .16, 0, w + .7, .28, d + 1, '#c8c9ba');
}

export function building(p:Place){
 const g=new T.Group();g.userData.placeId=p.id;
 if(p.shape==='pond'){g.add(createBianXingHu());return g;}
 if(p.shape==='gate'){
  for(const x of [-6,6]){box(g,x,1.8,0,1.1,3.6,1.5,'#a46c54');box(g,x,3.65,0,1.4,.22,1.8,'#dddcd2');}
  // Retracted folding gates leave the centre open to walking students.
  for(const side of [-1,1])for(let i=0;i<5;i++){const x=side*(4.2+i*.32);for(const r of [-.36,.36]){const rail=box(g,x,1.12,0,.065,2.05,.09,'#303a38');rail.rotation.z=r;}box(g,x,2.12,0,.08,.12,.13,'#303a38');}
  box(g,0,.09,0,13,.12,2,'#ad7968');
  box(g,8.4,1.4,-.5,3,2.8,3,'#deddd1');box(g,8.4,2.9,-.5,3.4,.3,3.4,'#7b8178');box(g,8.4,1.8,1.03,2,.8,.08,'#536963');
  return g;
 }
 if (p.shape === 'arena') arena(g, p);
 else if (p.shape === 'courtyard') quadrangle(g, p);
 else if (p.shape === 'tower') tower(g, p);
 else if (p.shape === 'hall') hall(g, p);
 else block(g, p.w, p.d, p.h, p.floors || 5);
 return g;
}
export {naturalTree as tree} from './vegetation';
export function court(){
 const g=new T.Group();box(g,0,.12,0,17,.2,28,'#719c8f');
 box(g,0,.24,0,13,.04,24,'#559ebc');
 for(const z of [-9,9])box(g,0,.26,z,5,.03,6,'#ce8b60');
 for(const x of [-6.5,6.5])box(g,x,.28,0,.16,.04,24,'#f5e9d5');
 for(const z of [-12,0,12])box(g,0,.28,z,13,.04,.16,'#f5e9d5');
 g.add(oval(2.5,2.5,.29,'#f5e9d5',.15));
  for(const z of [-11,11]){
  box(g,0,1.8,z,.24,3.6,.24,'#3d6174');box(g,0,.9,z,.5,1.8,.5,'#2c5784');box(g,0,3.5,z,2.2,1.1,.18,'#f1f2e9');
  const rimZ=z-Math.sign(z),rim=new T.Mesh(new T.TorusGeometry(.55,.055,8,32),material('#c26135'));rim.rotation.x=Math.PI/2;rim.position.set(0,3.05,rimZ);g.add(rim);
  const net=new T.Mesh(new T.CylinderGeometry(.52,.3,.7,12,3,true),new T.MeshBasicMaterial({color:'#ece9dd',wireframe:true}));net.position.set(0,2.7,rimZ);g.add(net);
  box(g,0,3.18,z-Math.sign(z)*.12,.8,.04,.06,'#9e5145');
 }
 return g;
}
export function disposeShared(){boxGeometries.forEach(g=>g.dispose());boxGeometries.clear();disposeMaterials();}
