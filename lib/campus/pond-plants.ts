import * as T from 'three';

const fullTurn = 2 * Math.PI;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const bark = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 });
const foliage = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.75 });
bark.name = 'pond palm bark';
foliage.name = 'pond foliage';

const barkGray = new T.Color('#867f70');
const barkScar = new T.Color('#665e4e');
const crownshaft = new T.Color('#758147');
const frondStem = new T.Color('#657c38');
const palmGreens = ['#315523', '#3f6227', '#51732b', '#63843b'].map((color) => new T.Color(color));
const plantGreens = ['#355926', '#476628', '#5f7a33', '#7a9142'].map((color) => new T.Color(color));

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

class PlantGeometry {
  private positions: number[] = [];
  private colors: number[] = [];
  private uvs: number[] = [];
  readonly indices: number[] = [];

  vertex(point: T.Vector3, color: T.Color, u: number, v: number) {
    const index = this.positions.length / 3;
    this.positions.push(point.x, point.y, point.z);
    this.colors.push(color.r, color.g, color.b);
    this.uvs.push(u, v);
    return index;
  }

  mesh(material: T.Material) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

function blade(
  geometry: PlantGeometry,
  start: T.Vector3,
  tip: T.Vector3,
  width: number,
  fold: number,
  color: T.Color,
  broad = false,
) {
  const direction = tip.clone().sub(start);
  const side = new T.Vector3(-direction.z, 0, direction.x).normalize();
  const midribColor = color.clone().lerp(frondStem, 0.28);
  const marginColor = color.clone().multiplyScalar(0.81);
  const base = geometry.vertex(start, midribColor, 0.5, 0);
  const sections = broad ? [0.32, 0.69] : [0.46];
  let previous = base;

  for (const [index, t] of sections.entries()) {
    const mid = start.clone().addScaledVector(direction, t);
    mid.y += fold * Math.sin(Math.PI * t);
    const span = width * (index === 0 && broad ? 0.81 : 1);
    const edge = mid.clone();
    edge.y -= fold * 0.62;
    const left = geometry.vertex(edge.clone().addScaledVector(side, span), marginColor, 0, t);
    geometry.vertex(mid, midribColor, 0.5, t);
    geometry.vertex(edge.addScaledVector(side, -span), color, 1, t);

    if (index === 0) {
      geometry.indices.push(base, left, left + 1, base, left + 1, left + 2);
    } else {
      geometry.indices.push(
        previous, left, previous + 1, previous + 1, left, left + 1,
        previous + 1, left + 1, previous + 2, previous + 2, left + 1, left + 2,
      );
    }
    previous = left;
  }

  const end = geometry.vertex(tip, color, 0.5, 1);
  geometry.indices.push(previous, end, previous + 1, previous + 1, end, previous + 2);
}

function palmTrunk(crown: T.Vector3, radius: number, random: () => number) {
  const trunk = new PlantGeometry();
  const sides = 6;
  const levels = [0, 0.025];
  for (let t = 0.08; t < 0.88; t += 0.085 + random() * 0.03) {
    levels.push(t, t + 0.007);
  }
  const shaftStart = levels.length;
  levels.push(0.91, 0.93, 1);

  for (const [ring, t] of levels.entries()) {
    const center = crown.clone().multiplyScalar(t * t);
    center.y = t * crown.y;
    const scar = ring > 1 && ring < shaftStart && ring % 2 === 0;
    const color = ring > shaftStart ? crownshaft : scar ? barkScar : barkGray;
    const ringRadius = radius * (t === 0 ? 1.45 : 1 - t * 0.26 + (scar ? 0.06 : 0));
    for (let side = 0; side <= sides; side++) {
      const angle = (side % sides) * fullTurn / sides;
      const point = new T.Vector3(center.x + Math.cos(angle) * ringRadius, center.y, center.z + Math.sin(angle) * ringRadius);
      const shade = color.clone().multiplyScalar(0.88 + 0.12 * Math.cos(angle + 0.8));
      const vertex = trunk.vertex(point, shade, side / sides, t);
      if (ring > 0 && side < sides) {
        const lower = vertex - sides - 1;
        trunk.indices.push(lower, vertex, lower + 1, lower + 1, vertex, vertex + 1);
      }
    }
  }
  const cap = trunk.vertex(crown, crownshaft, 0.5, 1);
  const lastRing = cap - sides - 1;
  for (let side = 0; side < sides; side++) {
    trunk.indices.push(cap, lastRing + side + 1, lastRing + side);
  }
  return trunk.mesh(bark);
}

export function pondPalm(height: number, seed: number): T.Group {
  const random = seededRandom(seed);
  const group = new T.Group();
  const rotation = random() * fullTurn;
  const lean = height * (0.016 + random() * 0.026);
  const crown = new T.Vector3(Math.cos(rotation) * lean, height * 0.86, Math.sin(rotation) * lean);
  group.add(palmTrunk(crown, height * (0.017 + random() * 0.005), random));

  const leaves = new PlantGeometry();
  for (let frond = 0; frond < 12; frond++) {
    const fresh = frond >= 8;
    const azimuth = rotation + frond * goldenAngle + random() * 0.27;
    const forward = new T.Vector3(Math.cos(azimuth), 0, Math.sin(azimuth));
    const side = new T.Vector3(-forward.z, 0, forward.x);
    const reach = height * (fresh ? 0.21 + random() * 0.08 : 0.34 + random() * 0.08);
    const rise = height * (fresh ? 0.26 + random() * 0.07 : 0.18 + random() * 0.07);
    const bend = height * (fresh ? 0.18 + random() * 0.04 : 0.27 + random() * 0.10);
    const start = crown.clone();
    start.y -= height * (fresh ? 0 : 0.026 + random() * 0.019);
    const frondPoint = (t: number) => start.clone().addScaledVector(forward, reach * t)
      .add(new T.Vector3(0, t * (rise - bend * t), 0));

    let previous = 0;
    for (let section = 0; section <= 5; section++) {
      const t = section / 5;
      const mid = frondPoint(t);
      const width = height * (0.006 * (1 - t) + 0.0007);
      const left = leaves.vertex(mid.clone().addScaledVector(side, width), frondStem, 0, t);
      leaves.vertex(mid.addScaledVector(side, -width), frondStem, 1, t);
      if (section > 0) leaves.indices.push(previous, left, previous + 1, previous + 1, left, left + 1);
      previous = left;
    }

    const color = palmGreens[Math.floor(random() * palmGreens.length)];
    for (let pair = 0; pair < 6; pair++) {
      for (const direction of [-1, 1]) {
        const t = 0.14 + pair * 0.13 + random() * 0.034;
        const base = frondPoint(t);
        const spreadFraction = Math.sin(t * Math.PI) * (0.19 + random() * 0.08);
        const spread = reach * spreadFraction;
        const tip = frondPoint(t + 0.12).addScaledVector(side, direction * spread);
        tip.y -= reach * (0.038 + spreadFraction * (fresh ? 0.24 : 0.55));
        blade(leaves, base, tip, spread * 0.18, spread * 0.08, color);
      }
    }
  }

  group.add(leaves.mesh(foliage));
  return group;
}

export function pondPlant(size: number, seed: number): T.Group {
  const random = seededRandom(seed);
  const rotation = random() * fullTurn;
  const geometry = new PlantGeometry();
  const base = new T.Vector3();

  for (let leaf = 0; leaf < 11; leaf++) {
    const inner = leaf >= 7;
    const angle = rotation + leaf * goldenAngle + random() * 0.35;
    const reach = size * (inner ? 0.19 + random() * 0.14 : 0.39 + random() * 0.12);
    const height = size * (inner ? 0.34 + random() * 0.12 : 0.11 + random() * 0.14);
    const tip = new T.Vector3(Math.cos(angle) * reach, height, Math.sin(angle) * reach);
    const color = plantGreens[Math.floor(random() * plantGreens.length)];
    blade(geometry, base, tip, size * (0.069 + random() * 0.027), size * 0.11, color, true);
  }

  const group = new T.Group();
  group.add(geometry.mesh(foliage));
  return group;
}
