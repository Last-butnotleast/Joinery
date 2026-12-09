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
  const poseBounds = new Map();
  for (const name of Object.keys(joint.poses)) {
    applyPose(name);
    const box = new Box3().setFromObject(model);
    poseBounds.set(name, box);
    bounds.union(box);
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
  orbit.maxDistance = radius * 12;
  const framing = poseBounds.get('assembled').getBoundingSphere(new Sphere());
  const draw = () => {
    if (!canvas.hidden) renderer.render(scene, camera);
  };
  orbit.addEventListener('change', draw);

  function framingDistance(aspect) {
    const halfVertical = (camera.fov * Math.PI) / 360;
    const halfHorizontal = Math.atan(Math.tan(halfVertical) * aspect);
    return (framing.radius * 1.07) / Math.sin(Math.min(halfVertical, halfHorizontal));
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height) return;
    const scale = framingDistance(width / height) / framingDistance(camera.aspect);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    // Keep the user's orbit and relative zoom across phone rotation.
    camera.position.sub(orbit.target).multiplyScalar(scale).add(orbit.target);
    orbit.update();
  }

  function frame() {
    orbit.target.copy(framing.center);
    camera.position.copy(framing.center).addScaledVector(new Vector3(1.25, 0.9, 1.35).normalize(), framingDistance(camera.aspect));
    orbit.update();
    draw();
  }

  resize();
  orbit.minDistance = framing.radius * 1.2;
  frame();
  new ResizeObserver(() => {
    resize();
    draw();
  }).observe(viewport);

  return {
    framePoses(from, to = from) {
      // Fit both ends of a transition once, not every frame as parts move.
      const direction = camera.position.clone().sub(orbit.target).normalize();
      poseBounds.get(from).clone().union(poseBounds.get(to)).getBoundingSphere(framing);
      orbit.minDistance = framing.radius * 1.2;
      orbit.target.copy(framing.center);
      camera.position.copy(framing.center).addScaledVector(direction, framingDistance(camera.aspect));
      orbit.update();
      draw();
    },
    showPose(...args) {
      applyPose(...args);
      renderer.shadowMap.needsUpdate = true;
      draw();
    },
    setVisible(visible) {
      canvas.hidden = !visible;
      draw();
    },
    setInteractive(interactive) {
      orbit.enabled = interactive;
      canvas.style.touchAction = interactive ? 'none' : 'pan-y pinch-zoom';
    },
    frame,
  };
}
