import { Box3, Matrix4, Vector3 } from 'three';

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

function woodMaterial(source, timberFromLocal) {
  if (!source.isMeshStandardMaterial) return source;
  const material = source.clone();
  material.roughness = 0.82;
  material.metalness = 0;
  material.onBeforeCompile = shader => {
    shader.uniforms.timberFromLocal = { value: timberFromLocal };
    shader.vertexShader = `
uniform mat4 timberFromLocal;
varying vec3 vTimber;
${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vTimber = (timberFromLocal * vec4(position, 1.0)).xyz * 1000.0;`)}
`;
    shader.fragmentShader = grainShader + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor.rgb *= timberGrain(vTimber);`);
  };
  return material;
}

export function applyWoodGrain(model, directions = {}) {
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

    part.traverse(mesh => {
      if (!mesh.isMesh) return;
      // Capture the transform in the assembled pose so the grain moves with the wood.
      const timberFromLocal = timberFromWorld.clone().multiply(mesh.matrixWorld);
      const finish = source => woodMaterial(source, timberFromLocal);
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(finish) : finish(mesh.material);
    });
  }
}
