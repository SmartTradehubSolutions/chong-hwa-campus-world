import * as T from 'three';
import { metricUV, surfaceMaterial } from './materials';
import { pondPalm, pondPlant } from './pond-plants';
import { createPondWater } from './pond-water';
import { naturalTree } from './vegetation';

type Outline = T.Vector2[];

function curvedOutline(points: number[][], divisions: number): Outline {
  const curve = new T.CatmullRomCurve3(
    points.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal',
  );
  return curve.getPoints(divisions).slice(0, -1).map(point => new T.Vector2(point.x, point.z));
}

const basin = curvedOutline([
  [-5.9, -1.0], [-5.6, -2.8], [-3.2, -3.8], [.1, -4.1],
  [3.2, -3.6], [5.3, -2.6], [5.8, -1.1], [5.2, .2],
  [6.0, 1.4], [5.6, 2.6], [3.6, 3.4], [1.5, 3.3],
  [-.8, 3.7], [-3.7, 3.2], [-5.9, 2.2], [-5.5, .6],
], 80);
const island = curvedOutline([
  [-3.3, -.5], [-2.5, -1.85], [-.7, -2.2], [1.4, -1.55],
  [2.15, -.4], [1.8, .8], [.25, 1.35], [-1.65, 1.2], [-3.15, .6],
], 54);

const garden = curvedOutline([
  [-7.85, -4.94], [-4.35, -5.3], [-.5, -5.49], [3.7, -5.28],
  [7.58, -4.81], [8.05, -1.85], [7.9, 1.6], [7.68, 4.74],
  [5.06, 5.23], [1.64, 5.13], [-1.2, 5.16], [-4.8, 5.27],
  [-7.75, 4.79], [-8.14, 1.53], [-8, -1.58],
], 76);

function scaled(outline: Outline, scale: number, centerX = 0, centerZ = 0): Outline {
  return outline.map(p => new T.Vector2(
    centerX + (p.x - centerX) * scale, centerZ + (p.y - centerZ) * scale,
  ));
}

function makePath(points: Outline, path: T.Path) {
  points.forEach(({ x, y }, index) => {
    if (index === 0) path.moveTo(x, -y);
    else path.lineTo(x, -y);
  });
  path.closePath();
}

function horizontal(outline: Outline, hole?: Outline) {
  const shape = new T.Shape();
  makePath(outline, shape);
  if (hole) {
    const path = new T.Path();
    makePath(hole, path);
    shape.holes.push(path);
  }
  return new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}

function addFinish(
  group: T.Group,
  geometry: T.BufferGeometry,
  finish: T.Material,
  x = 0, y = 0, z = 0,
) {
  const mesh = new T.Mesh(metricUV(geometry), finish);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function concrete(group: T.Group, color: string, x: number, y: number, z: number, w: number, h: number, d: number) {
  return addFinish(group, new T.BoxGeometry(w, h, d), surfaceMaterial(color, 'concrete'), x, y, z);
}

/** Join matching slices of a closed outline to give coping a rounded shoulder and real side walls. */
function profile(outline: Outline, sections: [number, number][], centerX = 0, centerZ = 0) {
  const positions: number[] = [];
  const point = (index: number, section: number) => {
    const [scale, height] = sections[section];
    const p = outline[index % outline.length];
    return [centerX + (p.x - centerX) * scale, height, centerZ + (p.y - centerZ) * scale];
  };
  for (let row = 0; row < sections.length - 1; row++) {
    for (let column = 0; column < outline.length; column++) {
      const a = point(column, row);
      const b = point(column + 1, row);
      const c = point(column + 1, row + 1);
      const d = point(column, row + 1);
      positions.push(...a, ...c, ...b, ...a, ...d, ...c);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function seedRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function addStoneAndPlanters(group: T.Group) {
  concrete(group, '#827e6f', -3.6, .28, 4.02, 1.7, .16, 1.02);
  concrete(group, '#b6a48b', -3.6, .43, 3.94, 1.4, .19, .83);
  const stone = new T.IcosahedronGeometry(1, 2);
  const position = stone.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const noise = 1 + Math.sin(17 * x + 27 * z + 13 * y) * .085;
    const shoulders = 1 - .19 * Math.max(0, y);
    position.setXYZ(i,
      x * .61 * noise * shoulders + y * .12,
      Math.max(-.76, y * .94 * noise),
      z * .38 * noise,
    );
  }
  stone.computeVertexNormals();
  addFinish(group, stone, surfaceMaterial('#ada08c', 'concrete'), -3.6, 1.27, 3.94).name = 'Scholar stone';

  for (const [i, x] of [-4.57, -2.68].entries()) {
    addFinish(group, new T.CylinderGeometry(.26, .18, .27, 16), surfaceMaterial('#8c5336', 'concrete'), x, .34, 4.34);
    const plant = pondPlant(.61, i + 58);
    plant.position.set(x, .48, 4.34);
    group.add(plant);
  }
  concrete(group, '#906044', -3.63, .35, 4.68, 1.15, .27, .36);
  const potPlant = pondPlant(.55, 60);
  potPlant.position.set(-3.63, .49, 4.68);
  group.add(potPlant);
}

function addBench(group: T.Group, x: number, y: number, z: number) {
  const seat = '#c4c6b1';
  for (const leg of [x - .42, x + .42]) {
    concrete(group, seat, leg, y + .15, z, .15, .3, .32);
    concrete(group, seat, leg, y + .46, z - .15, .08, .48, .08);
  }
  concrete(group, '#dcddc9', x, y + .34, z, 1.13, .11, .39);
  concrete(group, '#dcddc9', x, y + .65, z - .17, 1.13, .22, .067);
}

export function createBianXingHu() {
  const pond = new T.Group();
  const random = seedRandom(1729);
  addFinish(pond, horizontal(garden), surfaceMaterial('#487958', 'grass'), 0, .21)
    .castShadow = false;

  for (let row = 0; row < 7; row++) {
    for (let column = 0; column < 12; column++) {
      const x = -7.58 + column * 1.31 + (random() - .5) * .24;
      const z = -4.94 + row * 1.57 + (random() - .5) * .22;
      // Leave a green verge at the curved coping instead of paving into the water.
      if ((x / 6.55) ** 2 + ((z + .13) / 4.65) ** 2 < 1) continue;
      const points = row > 4 && column < 3
        ? Array.from({ length: 12 }, (_, side) => {
          const angle = side * Math.PI / 6;
          return new T.Vector2(.52 * Math.cos(angle), .52 * Math.sin(angle));
        })
        : [
          [-.51, -.34], [-.34, -.53], [.34, -.49], [.47, -.3],
          [.49, .34], [.29, .5], [-.34, .48], [-.48, .31],
        ].map(([px, pz]) => new T.Vector2(px + (random() - .5) * .13, pz + (random() - .5) * .13));
      const slab = horizontal(points);
      slab.rotateY((random() - .5) * .46);
      addFinish(pond, slab, surfaceMaterial(['#73746d', '#909186', '#9c9a8a'][column % 3], 'concrete'), x, .227, z)
        .castShadow = false;
    }
  }

  const paintedConcrete = surfaceMaterial('#e5aa29', 'concrete');
  paintedConcrete.side = T.DoubleSide;
  const innerWaterline = scaled(basin, .916);
  addFinish(pond, profile(basin, [[1, .23], [1, .57], [.989, .64], [.97, .669], [.93, .669], [.912, .62], [.909, .35]]), paintedConcrete)
    .name = 'Bian Xing Hu coping';
  addFinish(pond, profile(island, [[1.018, .39], [1.017, .61], [1, .66]], -.68, -.39), surfaceMaterial('#284740', 'concrete'));
  addFinish(pond, profile(island, [[1.018, .58], [1.018, .82], [1, .886], [.95, .886], [.927, .83]], -.68, -.39), paintedConcrete);
  addFinish(pond, horizontal(scaled(island, .935, -.68, -.39)), surfaceMaterial('#78a26b', 'grass'), 0, .829)
    .castShadow = false;

  const water = createPondWater(horizontal(innerWaterline, scaled(island, 1.01, -.68, -.39)));
  water.position.y = .475;
  pond.add(water);

  addStoneAndPlanters(pond);
  addBench(pond, -1.32, .85, .62);
  addBench(pond, -.48, .85, -1.37);
  addBench(pond, -6.2, .22, -2.3);
  addBench(pond, 6.8, .22, -2.7);

  const islandTree = naturalTree(43);
  islandTree.position.set(-.93, .835, -.65);
  islandTree.scale.multiplyScalar(.55);
  pond.add(islandTree);
  for (const [i, [x, z, height]] of [[5.32, 2.9, 5.35], [-5.28, -2.4, 4.65], [3.8, -3.28, 4.52]].entries()) {
    const palm = pondPalm(height, 127 + i);
    palm.position.set(x, .22, z);
    pond.add(palm);
  }
  for (const [i, [x, y, z, size]] of [
    [-5.15, .23, 3.1, 1.25], [-6.25, .23, 1.45, 1.22],
    [-6.5, .23, -3.3, 1.56], [-3.3, .23, -4.6, 1.30],
    [2.25, .23, -4.52, 1.25], [4.9, .23, -3.85, 1.36],
    [6.63, .23, .13, 1.32], [6.7, .23, 2, 1.31], [5.51, .23, 3.65, 1.32],
    [-2.43, .835, -.52, 1.05], [1.21, .835, -.36, .83],
  ].entries()) {
    const plant = pondPlant(size, 43 + i);
    plant.position.set(x, y, z);
    pond.add(plant);
  }
  return pond;
}
