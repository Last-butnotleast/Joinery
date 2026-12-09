import { Box3, Matrix4, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3 } from 'three';
import colorUrl from './assets/wood/oak-color.webp';
import roughnessUrl from './assets/wood/oak-roughness.webp';

let oakTextures;

export function loadOakTextures() {
  oakTextures ??= (async () => {
    const loader = new TextureLoader();
    const maps = await Promise.allSettled([loader.loadAsync(colorUrl), loader.loadAsync(roughnessUrl)]);
    if (maps.some(map => map.status === 'rejected')) {
      maps.forEach(map => { if (map.status === 'fulfilled') map.value.dispose(); });
      return null;
    }

    const [color, roughness] = maps.map(({ value }) => value);
    color.colorSpace = SRGBColorSpace;
    for (const texture of [color, roughness]) {
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.anisotropy = 4;
    }
    return { color, roughness };
  })();
  return oakTextures;
}

const grainShader = `
varying vec3 vTimber;

float timberHash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float timberNoise(vec3 p) {
  vec3 cell = floor(p);
  vec3 t = fract(p);
  t = t * t * (3.0 - 2.0 * t);
  vec4 a = vec4(timberHash(cell), timberHash(cell + vec3(1, 0, 0)),
                timberHash(cell + vec3(0, 1, 0)), timberHash(cell + vec3(1, 1, 0)));
  cell.z += 1.0;
  vec4 b = vec4(timberHash(cell), timberHash(cell + vec3(1, 0, 0)),
                timberHash(cell + vec3(0, 1, 0)), timberHash(cell + vec3(1, 1, 0)));
  vec4 layers = mix(a, b, t.z);
  return mix(mix(layers.x, layers.y, t.x), mix(layers.z, layers.w, t.x), t.y);
}

float timberGrain(vec3 p) {
  // Y runs along the tree. Rings cut across it; elongated noise adds fibres.
  float growth = timberNoise(p * vec3(0.055, 0.012, 0.055));
  float radius = length(p.xz + vec2(30.0, 65.0)) + 4.0 * growth;
  float rings = radius / 3.4;
  float detail = 1.0 - smoothstep(0.1, 0.45, fwidth(rings));
  float latewood = pow(0.5 + 0.5 * cos(6.283185 * rings), 3.0) * detail;
  float fibres = timberNoise(p * vec3(0.42, 0.018, 0.42));
  return 1.0 - 0.34 * latewood + 0.24 * (growth - 0.5) + 0.14 * (fibres - 0.5);
}
`;

const oakShader = `
uniform sampler2D oakColor;
uniform sampler2D oakRoughness;
uniform vec2 oakOffset;
varying vec3 vTimberNormal;

vec3 oakWeights() {
  vec3 weights = pow(abs(normalize(vTimberNormal)), vec3(6.0));
  return weights / (weights.x + weights.y + weights.z);
}

vec4 oakAlongGrain(sampler2D map, vec3 weights) {
  // The scanned tile is one metre across; the grain follows its horizontal axis.
  vec3 tile = vTimber * 0.001;
  return weights.x * texture2D(map, tile.yz + oakOffset)
       + weights.z * texture2D(map, tile.yx + oakOffset);
}
`;

function woodMaterial(source, timberFromLocal, oak, oakOffset) {
  if (!source.isMeshStandardMaterial) return source;
  const material = source.clone();
  material.roughness = 0.82;
  material.metalness = 0;
  material.customProgramCacheKey = () => oak ? 'oak-face-end-grain' : 'procedural-grain';
  material.onBeforeCompile = shader => {
    shader.uniforms.timberFromLocal = { value: timberFromLocal };
    if (oak) {
      shader.uniforms.oakColor = { value: oak.color };
      shader.uniforms.oakRoughness = { value: oak.roughness };
      shader.uniforms.oakOffset = { value: oakOffset };
    }
    shader.vertexShader = `
uniform mat4 timberFromLocal;
varying vec3 vTimber;
${oak ? 'varying vec3 vTimberNormal;' : ''}
${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vTimber = (timberFromLocal * vec4(position, 1.0)).xyz * 1000.0;
  ${oak ? 'vTimberNormal = mat3(timberFromLocal) * normal;' : ''}`)}
`;
    const color = oak ? `
  vec3 timberWeights = oakWeights();
  // Blend scanned side grain into the ring pattern on saw-cut ends.
  vec3 wood = oakAlongGrain(oakColor, timberWeights).rgb;
  wood += timberWeights.y * vec3(0.55, 0.43, 0.30) * timberGrain(vTimber);
  diffuseColor.rgb = wood * mix(vec3(1.0), diffuseColor.rgb, 0.46);`
      : 'diffuseColor.rgb *= timberGrain(vTimber);';
    shader.fragmentShader = grainShader + (oak ? oakShader : '')
      + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n  ${color}`);
    if (oak) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  float scannedRoughness = oakAlongGrain(oakRoughness, timberWeights).r;
  roughnessFactor = 0.65 * (1.0 - timberWeights.y) + 0.35 * scannedRoughness + 0.85 * timberWeights.y;`);
    }
  };
  return material;
}

function textureOffset(partId) {
  // Use different crops of the scan for different pieces, fixed across poses.
  let hash = 0;
  for (const char of partId) hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
  return [(hash & 0xffff) / 65536, (hash >>> 16) / 65536];
}

export function applyWoodGrain(model, directions = {}, oak = null) {
  model.updateWorldMatrix(true, true);
  for (const [partId, direction] of Object.entries(directions)) {
    const part = model.getObjectByName(partId);
    if (!part) continue;

    const along = new Vector3().fromArray(direction).normalize();
    const reference = Math.abs(along.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const across = new Vector3().crossVectors(along, reference).normalize();
    const depth = new Vector3().crossVectors(across, along);
    const center = new Box3().setFromObject(part).getCenter(new Vector3());
    const timberFromWorld = new Matrix4().makeBasis(across, along, depth).setPosition(center).invert();
    const oakOffset = textureOffset(partId);

    part.traverse(mesh => {
      if (!mesh.isMesh) return;
      // Capture the transform in the assembled pose so the grain moves with the wood.
      const timberFromLocal = timberFromWorld.clone().multiply(mesh.matrixWorld);
      const finish = source => woodMaterial(source, timberFromLocal, oak, oakOffset);
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(finish) : finish(mesh.material);
    });
  }
}
