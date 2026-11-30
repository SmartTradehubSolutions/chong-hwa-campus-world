import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {CampusFootprint} from './campus-footprints.mjs';
import {basketballCourt,hallStreetFront,towerBalcony} from './campus-layout.mjs';
import type {Place} from './data';
import {createBianXingHu} from './pond';
import {createMainEntrance} from './entrance';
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
  const slabBase = (floor: number) => floor === 1 ? basketballCourt.y - .43 : floor * podiumFloor;
  for (let row = 0; row <= 4; row++) {
    const y = slabBase(row);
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
        galleryRail(gallery, column + bayWidth / 2 - .06, slabBase(floor) + .43, -.23, bayWidth - .59);
      }
    }
  }
  const {x,faceZ,width,projection,height,pierWidth}=towerBalcony;
  const balcony=new T.Group();
  balcony.name='Chong Hwa tower entrance balcony';
  balcony.position.set(x,0,faceZ);
  g.add(balcony);
  const corner=width/2-.55;
  const edge=projection-.45;
  solid(balcony,horizontalOutline([[-width/2,-.45],[width/2,-.45],[width/2,edge],[corner,projection],[-corner,projection],[-width/2,edge]]),.49,concrete,[-Math.PI/2,0,0],[0,height,0]);
  box(balcony,0,height+.28,projection-.09,width-1.1,.19,.21,'#dedfd8');
  galleryRail(balcony,0,height+.48,projection-.15,width-1.3);
  for(const side of [-1,1]){
    const pierX=side*(width/2-pierWidth);
    box(balcony,pierX,height/2,edge-.45,pierWidth,height,.82,concrete);
    box(balcony,pierX,height-.21,edge/2-.15,.34,.42,edge+.28,concrete);
    const rail=new T.Group();
    rail.rotation.y=Math.PI/2;
    rail.position.set(side*(width/2-.16),0,edge/2);
    galleryRail(rail,0,height+.48,0,edge-.1);
    balcony.add(rail);
  }
  box(balcony,0,3.38,.04,width*.72,6.76,.12,recess);
  box(balcony,0,5.32,.12,width*.63,2.68,.08,glazing);
  for(const mullion of [-.25,0,.25])box(balcony,width*mullion,5.32,.18,.08,2.68,.1,steel);
  g.userData.streetCrest=new T.Vector3(stairX,h-3.8,faceZ+.105);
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
  // The school and solar installer aerials show a pale, nearly flat roof with two PV banks.
  const roofY = h - .14;
  const wallX = w / 2 - .23;
  const wallZ = d / 2 - .28;
  const wallTop = roofY - .21;
  const entryHeight = h * .32;
  const entryDepth = 1.5;
  const entryWidth = d * .26;
  box(g, 0, (entryHeight + wallTop) / 2, 0, wallX * 2, wallTop - entryHeight, wallZ * 2, '#d1d5d0');
  box(g, entryDepth / 2, entryHeight / 2, 0, wallX * 2 - entryDepth, entryHeight, wallZ * 2, '#e1e3df');
  // The published plan shows the central entry strip opposite the stage. The open short end faces K.
  for (const side of [-1, 1]) {
    const returnWidth = wallZ - entryWidth / 2;
    box(g, -wallX + entryDepth / 2, entryHeight / 2, side * (wallZ - returnWidth / 2), entryDepth, entryHeight, returnWidth, '#d1d5d0');
  }
  const doorX = -wallX + entryDepth - .065;
  box(g, doorX, entryHeight * .47, 0, .13, entryHeight * .86, entryWidth - .2, glazing);
  for (const fraction of [-.32, 0, .32]) {
    box(g, doorX - .085, entryHeight * .47, entryWidth * fraction, .09, entryHeight * .86, .10, steel);
  }
  box(g, -wallX + entryDepth / 2, .12, 0, entryDepth, .23, entryWidth, '#c8c9ba');

  box(g, 0, roofY, 0, w, .4, d, '#e1e3df');
  for (const side of [-1, 1]) {
    box(g, 0, roofY + .16, side * (d / 2 - .12), w, .29, .24, steel);
    box(g, side * (w / 2 - .12), roofY + .16, 0, .24, .29, d, steel);
  }
  box(g, 0, h * .57, -wallZ - .065, w - 1.2, h * .20, .14, brick);
  const ventCount = 12;
  const ventSpacing = (w - 2.9) / ventCount;
  for (let vent = 0; vent < ventCount; vent++) {
    const x = (vent + .5 - ventCount / 2) * ventSpacing;
    const y = h * .815;
    box(g, x, y, -wallZ - .10, ventSpacing * .53, h * .14, .20, recess);
    for (const v of [-.042, 0, .042]) {
      box(g, x, y + h * v, -wallZ - .22, ventSpacing * .57, .12, .12, '#b1b8a5');
    }
  }

  // The street photos show a brick name wall, a projecting tiled window, and fans above it.
  const {signX,signWidth,brickFace,signDepth,seamX,seamZ,seamWidth}=hallStreetFront;
  const signTop = h * .775;
  box(g, signX, signTop / 2, brickFace - signDepth / 2, signWidth, signTop, signDepth, brick);
  box(g, signX, signTop - .025, brickFace - signDepth / 2, signWidth + .14, .13, signDepth + .02, '#d1d5d0');
  const seamClearance = h * .225;
  const seamTop = h * .704;
  const seamHeight = seamTop - seamClearance;
  // The side return and overhead band recess this glazing into the frontage.
  box(g, seamX-seamWidth/2+.32, (seamTop+.91)/2, seamZ-.63, .72, seamTop+.91, 2.1, brick);
  box(g, seamX, seamTop+.45, seamZ-.58, seamWidth+.09, .89, 1.86, concrete);
  box(g, seamX, seamClearance/2, seamZ-1.62, seamWidth-.68, seamClearance, .13, recess);
  for(const x of [-.29,-.07,.15,.37])box(g,seamX+x*seamWidth,seamClearance*.49,seamZ-1.54,.06,seamClearance,.06,steel);
  box(g, seamX, seamClearance + seamHeight / 2, seamZ, seamWidth, seamHeight, .32, glazing);
  box(g, seamX, seamTop + .51, seamZ - .26, seamWidth, .96, .72, concrete);
  for (const side of [-1, 1]) {
    box(g, seamX + side * (seamWidth / 2 - .085), seamTop / 2, seamZ + .175, .17, seamTop, .23, steel);
    box(g, seamX + side * seamWidth / 6, seamClearance + seamHeight / 2, seamZ + .185, .072, seamHeight, .10, steel);
  }
  for (let bar = 0; bar < 6; bar++) {
    box(g, seamX, seamTop - .83 - bar * .105, seamZ + .182, seamWidth - .27, .04, .08, steel);
  }
  box(g, seamX, seamClearance + .065, seamZ + .17, seamWidth, .13, .23, steel);
  const revealX = signX + signWidth * .14;
  const revealY = h * .39;
  const revealWidth = signWidth * .51;
  const revealHeight = h * .326;
  const revealDepth = 1.06;
  const revealZ = brickFace + revealDepth / 2 - .08;
  const tiled = '#d1d5d0';
  box(g, revealX, revealY, brickFace + .04, revealWidth - .48, revealHeight - .43, .10, glazing);
  for (const side of [-1, 1]) {
    box(g, revealX + side * (revealWidth / 2 - .16), revealY, revealZ, .32, revealHeight, revealDepth, tiled);
    box(g, revealX, revealY + side * (revealHeight / 2 - .18), revealZ, revealWidth, .36, revealDepth, tiled);
    box(g, revealX + side * revealWidth * .14, revealY + .20, brickFace + .24, .22, revealHeight - 1.01, .51, tiled);
  }
  box(g, revealX, revealY - revealHeight * .30, brickFace + .27, revealWidth - .56, .49, .56, brick);
  const fanShape = new T.CylinderGeometry(.33, .33, .06, 18);
  fanShape.rotateX(Math.PI / 2);
  metricUV(fanShape);
  for (let unit = 0; unit < 5; unit++) {
    const x = signX + (unit - 2) * signWidth * .175;
    const y = signTop + .53;
    box(g, x, y, wallZ + .34, 1.03, 1.02, .68, tiled);
    const fan = new T.Mesh(fanShape, material(steel));
    fan.position.set(x, y, wallZ + .70);
    g.add(fan);
    for (const angle of [0, Math.PI / 2]) {
      const grille = box(g, x, y, wallZ + .745, .055, .63, .035, '#87908e');
      grille.rotation.z = angle;
    }
  }

  // Continue past the name wall through the strip windows and the two shallow red tile slopes.
  const streetStart = signX + signWidth / 2;
  const streetEnd = w / 2 - .46;
  const streetWidth = streetEnd - streetStart;
  const streetCenter = (streetStart + streetEnd) / 2;
  box(g, 0, roofY - .31, wallZ + .51, w + .1, .72, 1.53, '#e1e3df');
  box(g, streetCenter, h * .562, wallZ + .17, streetWidth, h * .22, .49, tiled);
  box(g, streetStart + .24, h * .384, wallZ + .33, .57, h * .768, .77, tiled);
  const windowBays = Math.max(3, Math.round(streetWidth / 4.2));
  const windowBayWidth = streetWidth / windowBays;
  for (let bay = 0; bay < windowBays; bay++) {
    const x = streetStart + (bay + .5) * windowBayWidth;
    const y = h * .546;
    box(g, x, y, wallZ + .432, windowBayWidth * .84, h * .123, .065, glazing);
    for (const fraction of [-.28, -.14, 0, .14, .28]) {
      box(g, x + fraction * windowBayWidth, y, wallZ + .48, .065, h * .123, .075, tiled);
    }
    const louverY = h * .826;
    box(g, x, louverY, wallZ + .041, windowBayWidth * .29, h * .161, .10, '#667377');
    for (const offset of [-.67, -.335, 0, .335, .67]) {
      box(g, x, louverY + offset, wallZ + .14, windowBayWidth * .32, .105, .22, tiled);
    }
  }
  for (const [y, projection] of [[h * .695, 1.42], [h * .46, 1.13]]) {
    const tileAwning = box(g, streetCenter, y, wallZ + projection / 2 + .11, streetWidth, .21, projection, '#b96950');
    tileAwning.rotation.x = .28;
    box(g, streetCenter, y - projection * .14, wallZ + projection + .08, streetWidth, .12, .21, '#9a5647');
  }

  // The shaded walk has a long dark translucent roof with paler bowed ribs.
  const walkRoofDepth = 3.04;
  const walkRoofY = h * .301;
  const walkRoofZ = wallZ + walkRoofDepth / 2 + .29;
  const walkRoofSection = new T.Shape();
  walkRoofSection.moveTo(-walkRoofDepth / 2, 0);
  walkRoofSection.quadraticCurveTo(0, 1.54, walkRoofDepth / 2, 0);
  walkRoofSection.lineTo(walkRoofDepth / 2, -.065);
  walkRoofSection.quadraticCurveTo(0, 1.41, -walkRoofDepth / 2, -.065);
  walkRoofSection.closePath();
  const cover = new T.ExtrudeGeometry(walkRoofSection, { depth: streetWidth - .66, bevelEnabled: false });
  cover.rotateY(-Math.PI / 2);
  cover.translate(streetEnd - .33, walkRoofY, walkRoofZ);
  const coverMaterial = material('#566369');
  coverMaterial.transparent = true;
  coverMaterial.opacity = .83;
  coverMaterial.depthWrite = false;
  g.add(new T.Mesh(metricUV(cover), coverMaterial));
  for (let rib = 0; rib <= windowBays; rib++) {
    const x = streetStart + .33 + rib * (streetWidth - .66) / windowBays;
    solid(g, walkRoofSection, .065, '#b1b8a5', [0, -Math.PI / 2, 0], [x + .033, walkRoofY + .042, walkRoofZ]);
    box(g, x, walkRoofY - .13, walkRoofZ - .16, .12, .13, walkRoofDepth + .28, '#7d8582');
  }
  box(g, streetCenter, walkRoofY - .09, walkRoofZ + walkRoofDepth / 2, streetWidth - .66, .17, .17, steel);

  // The courtyard wall has a narrow lower lean-to over its pedestrian edge.
  const canopyLength = w * .89;
  const canopyDepth = 1.9;
  const canopyY = h * .335;
  const canopyZ = -wallZ - canopyDepth / 2 + .19;
  const canopy = box(g, 0, canopyY, canopyZ, canopyLength, .21, canopyDepth, '#78685a');
  canopy.rotation.x = -.115;
  box(g, 0, canopyY - .20, canopyZ - canopyDepth / 2, canopyLength, .20, .20, '#b1b8a5');
  for (let i = 0; i < 7; i++) {
    const x = (i / 6 - .5) * (canopyLength - .8);
    box(g, x, (canopyY - .24) / 2, canopyZ - canopyDepth / 2 + .12, .22, canopyY - .24, .22, concrete);
  }

  const panelCount = 6;
  const panelSpan = w * .743;
  const panelWidth = panelSpan / panelCount - .45;
  const panelDepth = d * .39;
  const panelY = roofY + .275;
  for (const side of [-1, 1]) {
    const z = side * d * .234;
    for (let panel = 0; panel < panelCount; panel++) {
      const x = w * .10 + (panel + .5 - panelCount / 2) * panelSpan / panelCount;
      box(g, x, panelY, z, panelWidth + .095, .14, panelDepth + .095, '#81909a');
      box(g, x, panelY + .08, z, panelWidth, .06, panelDepth, '#293e54');
      for (let column = 1; column < 6; column++) {
        box(g, x + (column / 6 - .5) * panelWidth, panelY + .12, z, .055, .024, panelDepth, '#9aabb2');
      }
      for (let row = 1; row < 8; row++) {
        box(g, x, panelY + .12, z + (row / 8 - .5) * panelDepth, panelWidth, .024, .055, '#9aabb2');
      }
    }
  }
}

export function building(p:Place){
 const g=new T.Group();g.userData.placeId=p.id;
 if(p.shape==='pond'){g.add(createBianXingHu());return g;}
 if(p.shape==='gate'){g.add(createMainEntrance());return g;}
 if (p.shape === 'arena') arena(g, p);
 else if (p.shape === 'courtyard') quadrangle(g, p);
 else if (p.shape === 'tower') tower(g, p);
 else if (p.shape === 'hall') hall(g, p);
 else block(g, p.w, p.d, p.h, p.floors || 5);
 return g;
}
export {naturalTree as tree} from './vegetation';
export function court(){
 const g=new T.Group();
 const paint='#f2eee1';
 const playingSurface=new T.Mesh(metricUV(new T.PlaneGeometry(16,28.6).rotateX(-Math.PI/2)),material('#488fba'));
 playingSurface.position.y=.025;playingSurface.receiveShadow=true;g.add(playingSurface);
 for(const x of [-7.3,7.3])box(g,x,.03,0,.085,.012,26.8,paint).castShadow=false;
 for(const z of [-13.4,0,13.4])box(g,0,.03,z,14.6,.012,.085,paint).castShadow=false;
 g.add(oval(1.8,1.8,.04,paint,.085));
 for(const side of [-1,1]){
  const end=side*13.4,foul=side*7.65,board=side*11,rimZ=side*10;
  box(g,0,.033,(end+foul)/2,4.9,.014,Math.abs(end-foul),'#d58d55').castShadow=false;
  for(const x of [-2.45,2.45])box(g,x,.047,(end+foul)/2,.085,.012,Math.abs(end-foul),paint).castShadow=false;
  box(g,0,.047,foul,4.9,.012,.085,paint).castShadow=false;
  const arc=new T.Mesh(new T.RingGeometry(6.6,6.685,64,1,side===1?0:Math.PI,Math.PI),material(paint));
  arc.rotation.x=-Math.PI/2;arc.position.set(0,.049,side*12.7);g.add(arc);
  for(const x of [-.66,.66]){
   box(g,x,1.79,side*13.72,.15,3.58,.15,'#dbe2df');
   box(g,x,.72,side*13.72,.39,1.44,.39,'#2c5784');
   box(g,x,3.58,side*12.36,.11,.13,2.84,'#dbe2df');
  }
  box(g,0,3.52,board,2.12,1.11,.13,'#e8eeeb');
  const rim=new T.Mesh(new T.TorusGeometry(.48,.04,8,32),material('#bc5b35'));rim.rotation.x=Math.PI/2;rim.position.set(0,3.05,rimZ);g.add(rim);
  const net=new T.Mesh(new T.CylinderGeometry(.46,.27,.65,12,3,true),new T.MeshBasicMaterial({color:'#ece9dd',wireframe:true}));net.position.set(0,2.72,rimZ);g.add(net);
  box(g,0,3.18,board-side*.09,.8,.04,.06,'#9e5145');
 }
 return g;
}
export function disposeShared(){boxGeometries.forEach(g=>g.dispose());boxGeometries.clear();disposeMaterials();}
