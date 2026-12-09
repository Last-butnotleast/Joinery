import {
  ACESFilmicToneMapping, Box3, PCFShadowMap, PerspectiveCamera, Scene, Sphere, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createPoseApplier } from './assembly.js';
import { addStudioLighting } from './studio.js';
import { applyWoodGrain, loadOakTextures } from './wood.js';

export async function createViewer(viewport, joint, modelUrl) {
  const [{ scene: model }, oak] = await Promise.all([
    new GLTFLoader().loadAsync(modelUrl),
    joint.woodGrain ? loadOakTextures() : null,
  ]);
  const scene = new Scene();
  scene.add(model);
  applyWoodGrain(model, joint.woodGrain, oak);

  const applyPose = createPoseApplier(model, joint.poses);
  const bounds = new Box3();
  for (const name of Object.keys(joint.poses)) {
    applyPose(name);
    bounds.union(new Box3().setFromObject(model));
  }
  applyPose('assembled');
  const { center, radius } = bounds.getBoundingSphere(new Sphere());
  addStudioLighting(scene, model, bounds, center, radius);

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `Interactive 3D model of ${joint.title.toLowerCase()}`);
  viewport.append(canvas);

  const camera = new PerspectiveCamera(35, 1, radius / 100, radius * 50);
  const orbit = new OrbitControls(camera, canvas);
  orbit.minDistance = radius * 1.2;
  orbit.maxDistance = radius * 12;
  const draw = () => {
    if (!canvas.hidden) renderer.render(scene, camera);
  };
  orbit.addEventListener('change', draw);

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function frame() {
    const halfVertical = (camera.fov * Math.PI) / 360;
    const halfHorizontal = Math.atan(Math.tan(halfVertical) * camera.aspect);
    const distance = (radius * 1.1) / Math.sin(Math.min(halfVertical, halfHorizontal));
    orbit.target.copy(center);
    camera.position.copy(center).addScaledVector(new Vector3(1.25, 0.9, 1.35).normalize(), distance);
    orbit.update();
    draw();
  }

  resize();
  frame();
  new ResizeObserver(() => {
    resize();
    draw();
  }).observe(viewport);

  return {
    showPose(...args) {
      applyPose(...args);
      renderer.shadowMap.needsUpdate = true;
      draw();
    },
    setVisible(visible) {
      canvas.hidden = !visible;
      draw();
    },
    frame,
  };
}
