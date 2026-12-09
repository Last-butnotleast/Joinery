import {
  DirectionalLight, HemisphereLight, Mesh, PlaneGeometry, ShadowMaterial,
} from 'three';

export function addStudioLighting(scene, model, bounds, center, radius) {
  model.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  const key = new DirectionalLight(0xffedda, 2.8);
  key.target.position.copy(center);
  key.position.set(-1.25, 4, 0.95).multiplyScalar(radius).add(center);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 10;
  key.shadow.bias = -0.00015;
  key.shadow.normalBias = radius * 0.003;
  const span = radius * 1.5;
  Object.assign(key.shadow.camera, {
    left: -span, right: span, top: span, bottom: -span, near: radius * 0.1, far: radius * 7,
  });
  key.shadow.camera.updateProjectionMatrix();

  const rim = new DirectionalLight(0xe4edff, 1);
  rim.position.set(1, 1.5, -2);
  scene.add(key, key.target, rim, new HemisphereLight(0xfff8ec, 0x777079, 1.6));

  // A transparent receiver keeps the backdrop continuous while grounding the model.
  const ground = new Mesh(new PlaneGeometry(radius * 8, radius * 8),
    new ShadowMaterial({ color: 0x30231c, opacity: 0.21, depthWrite: false }));
  ground.position.set(center.x, bounds.min.y - radius * 0.002, center.z);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
}
