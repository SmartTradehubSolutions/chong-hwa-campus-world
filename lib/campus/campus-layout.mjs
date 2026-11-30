import { dataranOutline, frontGates, mappedFootprints, pondOutline, volleyballOutline } from './campus-footprints.mjs';
import { mainEntranceExtent, mainEntranceYaw } from './entrance-layout.mjs';

export { campusBoundary, frontGates } from './campus-footprints.mjs';

const rad = degrees => degrees * Math.PI / 180;

// Positive X follows the frontage toward Kong Chen Hall. Positive Z points toward the frontage.
export const north = { x: -.839, z: .545 };
export const campusExtent = { minX: -125, maxX: 170, minZ: -160, maxZ: 84 };
export const campusCenter = { x: 16, z: -40 };

export function campusPoint(x, z, { x: originX, z: originZ, yaw = 0 }) {
  return {
    x: originX + Math.cos(yaw) * x + Math.sin(yaw) * z,
    z: originZ - Math.sin(yaw) * x + Math.cos(yaw) * z,
  };
}

export function localPoint(point, origin) {
  const x = point.x - origin.x;
  const z = point.z - origin.z;
  const yaw = origin.yaw || 0;
  return { x: Math.cos(yaw) * x - Math.sin(yaw) * z, z: Math.sin(yaw) * x + Math.cos(yaw) * z };
}

// Oriented envelopes give elevations their nominal scale. Exact projected outlines are kept for
// the plan and used in the irregular arena geometry, with the school's diagram identifying each block.
const envelopes = {
  A: [61.2, 22.7, 50.5, 29.2, 15.5],
  B: [93.2, 13.5, 13.9, 35.9, 16.7],
  C: [107.3, 10.3, 11.8, 57.2, 16.2],
  D: [75.9, -41.8, 43.6, 54.9, 16.4],
  E: [41.4, -30.9, 16, 55.6, 15.8],
  F: [5.2, -29, 41.6, 12.7, 14.8],
  G: [-34.9, -20.7, 32.1, 8.6, 13.3],
  H: [-48.6, 3.6, 8.5, 49.7, 13.4],
  I: [-96.1, 30.8, 11.5, 28.4, -21],
  J: [-48.7, 38.2, 36.6, 15.8, -3.4],
  K: [-11.7, 19.5, 55.4, 27, 13.5],
  L: [-13.1, -91.5, 142.3, 83.7, 23.1],
  pond: [26.3, -13.9, 15.5, 16.6, 22],
  gate: [frontGates.A.x, frontGates.A.z, mainEntranceExtent.maxX - mainEntranceExtent.minX, mainEntranceExtent.maxZ - mainEntranceExtent.minZ, mainEntranceYaw],
};

export const placeGeometry = Object.fromEntries(Object.entries(envelopes).map(([id, [x, z, w, d, angle]]) => {
  const geometry = { x, z, w, d, yaw: rad(angle) };
  const ring = mappedFootprints[id];
  if (ring) {
    geometry.outline = ring.map(([x, z]) => {
      const point = localPoint({ x, z }, geometry);
      return [point.x, point.z];
    });
  }
  return [id, geometry];
}));

// The entrance panorama shows this balcony projecting from K's brick tower.
const tower = placeGeometry.K;
export const towerBalcony = {
  x: tower.w * .33, faceZ: tower.d * .395, width: tower.w * .205,
  projection: 7.1, height: 7.45, pierWidth: .76,
};
const hall = placeGeometry.A;
const signX = -hall.w / 2 + 2.3;
const signWidth = hall.w * .215;
const seamWidth = Math.min(4.35, hall.w * .085);
export const hallStreetFront = {
  signX, signWidth, brickFace: hall.d / 2 + .38, signDepth: 2.28,
  seamX: signX - (signWidth + seamWidth) / 2 + .05,
  seamZ: hall.d / 2 - .87, seamWidth,
};

export const basketballCourt = { x: -9.5, z: -1.1, w: 18.7, d: 31.6, yaw: rad(-73.7), y: 3.45 };
// The photographed covered passage is at the pond end. Stair dimensions are reconstructed.
export const basketballStair = { x: -3.8, bottomZ: -24.6, topZ: -16.8, width: 3.6, steps: 20 };
// Local to the court. The parking structure supports the plaza and joins the tower podium.
export const courtDeckOutline = [[-12.6, -16.8], [11.85, -16.8], [11.85, 1.5], [9.8, 16], [8.4, 18.5], [-12.6, 18.5]];
export const volleyballCourt = { x: -72.8, z: 4, w: 13.7, d: 22.9, yaw: rad(-1.9) };
export const campusSpawn = { x: frontGates.A.x, z: frontGates.A.z + 7, yaw: 0 };

function frontStop(id, extra = 3) {
  const block = placeGeometry[id];
  return { id, ...campusPoint(0, block.d / 2 + extra, block), yaw: block.yaw };
}

export const visitorStops = [
  { id: 'gate', x: frontGates.A.x, z: frontGates.A.z + 3.4, yaw: 0 },
  { id: 'K', x: -3.5, z: 36.6, yaw: rad(13.5) },
  { id: 'A', ...campusPoint(-placeGeometry.A.w / 2 - 4, 0, placeGeometry.A), yaw: placeGeometry.A.yaw - Math.PI / 2 },
  { id: 'L', x: -67.1, z: -27.4, yaw: -Math.PI / 2 },
  frontStop('D'),
  { id: 'I', x: -86.8, z: 33.1, yaw: Math.PI / 2 },
  frontStop('J'),
  frontStop('G'),
  { id: 'H', x: -38.6, z: 10, yaw: Math.PI / 2 },
  frontStop('F'),
  frontStop('E', 2.7),
  frontStop('B'),
  frontStop('C'),
  { id: 'pond', x: 25, z: -2.7, yaw: rad(-7) },
  { id: 'court', ...campusPoint(basketballStair.x, basketballStair.bottomZ - 1.2, basketballCourt), yaw: basketballCourt.yaw + Math.PI },
];

export function pointsAttribute(outline) {
  return outline.map(([x, z]) => x + ',' + z).join(' ');
}

export const courtOutlines = { dataran: dataranOutline, volleyball: volleyballOutline, pond: pondOutline };

// Approximate grass area and trees, checked against the orientation plan and exterior photos.
export const rearField = [[139,59],[126,30],[115,-21],[93,-75],[104,-79],[135,-23],[160,31],[162,52]];
export const treesAlongCampus = [
  [-109,47],[-97,53],[-82,51],[-66,54],[-51,53],[-34,54],[-20,51],
  [0,52],[18,51],[45,52],[61,51],[77,51],[96,48],[110,46],
  [-75,20],[-69,14],[-60,12],[-33,1],[-22,-9],[9,-11],
  [26,-28],[44,-12],[67,-6],[96,-28],[99,-49],[87,-52],[84,-69],
  [-75,-39],[-59,-48],[-43,-73],[-12,-118],[7,-151],[41,-128],[64,-105],
];
