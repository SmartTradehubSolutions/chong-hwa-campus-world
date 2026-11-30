import * as T from 'three';
import { basketballCourt, basketballStair, courtDeckOutline, courtOutlines, localPoint } from './campus-layout.mjs';
import { campusShape, campusSurface } from './campus-surfaces';
import { metricUV } from './materials';
import { box, court, material } from './primitives';

const concrete = '#d9dcd5';
const stone = '#b3b9b5';
const steel = '#48575a';

export function chongHwaSquare() {
  const square = new T.Group();
  const { y: level } = basketballCourt;
  const { x, bottomZ, topZ, width, steps } = basketballStair;

  // The school documents parking below the square. The frontage is recessed under the concrete deck.
  const deck = new T.ExtrudeGeometry(campusShape(courtDeckOutline), {depth: .4, bevelEnabled: false});
  deck.rotateX(-Math.PI / 2).translate(0, level - .4, 0);
  const slab = new T.Mesh(metricUV(deck), material(concrete));
  slab.castShadow = slab.receiveShadow = true;
  slab.name = 'Chong Hwa Square continuous deck';
  square.add(slab);

  const garage = new T.Group();
  garage.name = 'Recessed Chong Hwa Building parking';
  square.add(garage);
  box(garage, -.55, .015, .8, 23.6, .13, 34.4, '#747b78');
  box(garage, 10.8, 1.53, -.25, 1.18, 3.06, 32.6, stone);
  box(garage, -5.65, 1.53, 1.8, .45, 3.06, 24.2, '#737b77');
  box(garage, -.6, 1.53, 14.15, 22.8, 3.06, .55, stone);
  box(garage, 4.7, 1.53, -16.4, 12.25, 3.06, .72, stone);
  box(garage, -10.15, 1.53, -16.4, 4.8, 3.06, .72, stone);
  box(garage, -2.85, .34, -16.4, 7.7, .68, .45, stone);
  for (const z of [-13.6, -8.1, -2.6, 2.9, 8.4, 13.9]) {
    box(garage, -11.95, 1.54, z, .7, 3.08, .7, '#c6ccc8');
    box(garage, -11.95, .38, z, .74, .74, .74, '#8a8173');
    box(garage, -8.9, .087, z, 4.9, .025, .075, '#e8dd9b');
  }
  box(garage, -11.95, 2.94, 0, .7, .57, 31.2, '#b9c2bc');

  const lawn = courtOutlines.dataran.map(([px, pz]) => {
    const point = localPoint({x: px, z: pz}, basketballCourt);
    return [point.x, point.z] as const;
  });
  const margin = new T.Mesh(metricUV(campusSurface(lawn, level + .012)), material('#84a360'));
  margin.receiveShadow = true;
  square.add(margin);
  const playArea = court();
  playArea.position.y = level;
  square.add(playArea);

  // Graduated concrete seating follows the side opposite the K podium in the square panorama.
  for (let row = 0; row < 3; row++) {
    const height = .26 * (row + 1);
    for (const z of [-7.6, 7.6]) {
      box(square, -9.77 - row * .86, level + height / 2, z, .9, height, 13.7, concrete);
    }
  }
  box(square, -12.23, level + .62, 0, .28, 1.24, 34.4, '#c7cbc5');
  box(square, -12.23, level + 1.25, 0, .37, .12, 34.4, '#e2e4da');
  box(square, -.75, level + .48, 18.05, 21.8, .96, .3, concrete);

  // The roof and stair stringers attach to the square at the photographed pond-side passage.
  const run = topZ - bottomZ;
  const tread = run / steps;
  for (let step = 0; step < steps; step++) {
    const height = level * (step + 1) / steps;
    const z = bottomZ + (step + .5) * tread;
    box(square, x, height / 2, z, width, height, tread + .015, concrete);
    box(square, x, height + .012, z - tread / 2 + .036, width - .08, .024, .067, stone);
  }

  const stairLength = Math.hypot(run, level);
  const angle = -Math.atan2(level, run);
  for (const side of [-1, 1]) {
    const edge = x + side * width / 2;
    box(square, edge, level / 2 + .88, (topZ + bottomZ) / 2, .07, .07, stairLength, steel).rotation.x = angle;
    for (const t of [0, .25, .5, .75, 1]) {
      box(square, edge, level * t + .43, bottomZ + run * t, .08, .86, .08, steel);
    }
    for (const t of [.02, .48, .98]) {
      box(square, edge + side * .16, (level * t + 2.9) / 2, bottomZ + run * t, .14, level * t + 2.9, .14, steel);
    }
  }
  box(square, x, level / 2 + 2.92, (topZ + bottomZ) / 2, width + .7, .16, stairLength + .36, steel).rotation.x = angle;

  for (const [center, span] of [[-10, 5.2], [4.2, 11.9]]) {
    box(square, center, level + .46, topZ, span, .92, .29, concrete);
    box(square, center, level + .95, topZ, span + .1, .09, .35, stone);
  }
  return square;
}
