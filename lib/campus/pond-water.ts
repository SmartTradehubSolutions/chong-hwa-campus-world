import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

type PondWaterConditions = {
  seconds: number;
  reflect: boolean;
  reducedMotion: boolean;
};

const planarReflectionRotation = new T.Matrix4().makeRotationX(-Math.PI / 2);
const reflectionInterval = 1 / 12;
const activeReflections = new WeakSet<T.WebGLRenderer>();

const pondWaterShader = {
  name: 'PondWater',
  uniforms: {
    ...T.UniformsLib.fog,
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    waterColor: { value: new T.Color('#353d24') },
    ambientReflection: { value: new T.Color('#727c66') },
    seconds: { value: 0 },
    useReflection: { value: false },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec3 vWorldPosition;
    varying vec2 vPondPosition;
    varying vec3 vSurfaceNormal;
    varying vec3 vSurfaceEast;
    varying vec3 vSurfaceSouth;
    varying vec4 vReflectionPosition;

    #include <common>
    #include <fog_pars_vertex>
    #include <logdepthbuf_pars_vertex>

    void main() {
      vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
      vPondPosition = position.xz;
      vSurfaceNormal = normalize(modelMatrix[1].xyz);
      vSurfaceEast = normalize(modelMatrix[0].xyz);
      vSurfaceSouth = normalize(modelMatrix[2].xyz);
      vReflectionPosition = textureMatrix * vec4(position.x, -position.z, position.y, 1.0);
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;

      #include <logdepthbuf_vertex>
      #include <fog_vertex>
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 waterColor;
    uniform vec3 ambientReflection;
    uniform float seconds;
    uniform bool useReflection;
    varying vec3 vWorldPosition;
    varying vec2 vPondPosition;
    varying vec3 vSurfaceNormal;
    varying vec3 vSurfaceEast;
    varying vec3 vSurfaceSouth;
    varying vec4 vReflectionPosition;

    #include <fog_pars_fragment>
    #include <logdepthbuf_pars_fragment>

    void main() {
      #include <logdepthbuf_fragment>

      vec2 position = vPondPosition;
      vec3 wave = vec3(
        dot(position, vec2(2.30, 1.47)) - seconds * 1.6,
        dot(position, vec2(-3.1, 2.80)) - seconds * 2.1,
        dot(position, vec2(5.55, 1.82)) + seconds * 2.6
      );
      vec2 slope = cos(wave.x) * vec2(0.029, 0.017)
        + cos(wave.y) * vec2(-0.016, 0.020)
        + cos(wave.z) * vec2(0.011, 0.004);
      vec3 surfaceNormal = normalize(vSurfaceNormal + slope.x * vSurfaceEast + slope.y * vSurfaceSouth);
      vec3 viewDirection = isOrthographic
        ? vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z)
        : normalize(cameraPosition - vWorldPosition);
      float facing = clamp(dot(surfaceNormal, viewDirection), 0.0, 1.0);
      float reflectance = 0.075 + 0.68 * pow(1.0 - facing, 3.0);

      float shade = sin(dot(position, vec2(0.41, 0.29)))
        * sin(dot(position, vec2(-0.21, 0.53))) * 0.10;
      shade += cos(wave.x + sin(wave.y) * 0.65) * 0.05;
      vec3 reflected = ambientReflection * (0.9 + slope.y * 3.0);
      if (useReflection && vReflectionPosition.w > 0.0) {
        vec2 projection = vReflectionPosition.xy / vReflectionPosition.w;
        vec2 samplePoint = projection + slope * 0.15;
        vec2 edge = smoothstep(vec2(0.0), vec2(0.045), samplePoint)
          * (1.0 - smoothstep(vec2(0.955), vec2(1.0), samplePoint));
        vec3 reflectedScene = texture2D(tDiffuse, clamp(samplePoint, vec2(0.0), vec2(1.0))).rgb;
        reflectedScene /= vec3(1.0) + reflectedScene * 0.65;
        reflected = mix(reflected, reflectedScene * vec3(0.80, 0.92, 0.69), edge.x * edge.y);
      }

      gl_FragColor = vec4(mix(waterColor * (1.0 + shade), reflected, reflectance), 1.0);

      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }
  `,
};

const pondStates = new WeakMap<T.Mesh, {
  conditions: PondWaterConditions;
  reflector: Reflector;
}>();

export function createPondWater(geometry: T.BufferGeometry): T.Mesh {
  const reflector = new Reflector(geometry, {
    textureWidth: 320,
    textureHeight: 320,
    multisample: 0,
    clipBias: 0.001,
    shader: pondWaterShader,
  });
  const material = reflector.material as T.ShaderMaterial;
  material.fog = true;

  const water = new T.Mesh(geometry, material);
  water.name = 'Bian Xing Hu water';
  water.userData.noBatch = true;
  const state = { conditions: { seconds: 0, reflect: false, reducedMotion: false }, reflector };
  pondStates.set(water, state);

  let lastCapture = -Infinity;
  let lastCamera: T.Camera | undefined;
  water.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    const { seconds, reflect, reducedMotion } = state.conditions;
    const { uniforms } = water.material;
    uniforms.seconds.value = reducedMotion ? 0 : seconds;
    uniforms.useReflection.value = reflect && !activeReflections.has(renderer);
    if (!reflect) {
      lastCapture = -Infinity;
      return;
    }
    if (activeReflections.has(renderer)) return;
    if (camera === lastCamera && seconds >= lastCapture && seconds - lastCapture < reflectionInterval) return;

    // Reflector's local plane has a +Z normal. Leave the pickable water geometry in XZ.
    reflector.matrixWorld.multiplyMatrices(water.matrixWorld, planarReflectionRotation);
    water.visible = false;
    activeReflections.add(renderer);
    try {
      reflector.onBeforeRender(renderer, scene, camera, geometry, material, group);
      lastCapture = seconds;
      lastCamera = camera;
    } finally {
      activeReflections.delete(renderer);
      water.visible = true;
    }
  };

  return water;
}

export function setPondWaterConditions(mesh: T.Mesh, conditions: PondWaterConditions): void {
  const state = pondStates.get(mesh);
  if (state) state.conditions = conditions;
}

export function disposePondWater(mesh: T.Mesh): void {
  const state = pondStates.get(mesh);
  if (!state) return;
  state.reflector.dispose();
  pondStates.delete(mesh);
}
