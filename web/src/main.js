import { createViewer } from './viewer.js';

const $ = selector => document.querySelector(selector);
const viewport = $('#viewport');
const status = $('#status');
const reset = $('#reset-camera');
const cameraControls = $('#camera-controls');
const toggleOrbit = $('#toggle-orbit');
const manifestUrl = new URL(viewport.dataset.manifest, document.baseURI);

function connect(joint) {
  const { views } = joint;
  const steps = joint.assembly.steps;
  const stepList = $('#step-list');
  const progress = $('#progress');
  const previous = $('#previous');
  const next = $('#next');
  const modeButtons = [...document.querySelectorAll('[data-view]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  let mode = 'assembled';
  let step = 0;
  let animation = 0;
  let touchOrbit = false;
  let viewer;

  const stepButtons = steps.map(({ title }, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `Step ${index + 1}: ${title}`);
    const number = document.createElement('span');
    number.className = 'step-number';
    number.textContent = String(index + 1).padStart(2, '0');
    const label = document.createElement('span');
    label.className = 'step-label';
    label.textContent = title;
    button.append(number, label);
    button.addEventListener('click', () => showStep(index));
    item.append(button);
    stepList.append(item);
    return button;
  });

  function hasPath() {
    return step > 0 && steps[step].transition === 'linear';
  }

  function showProgress(value) {
    const target = steps[step].pose;
    viewer?.showPose(hasPath() ? steps[step - 1].pose : target, target, value);
    const percent = Math.round(value * 100);
    progress.value = percent;
    progress.setAttribute('aria-valuetext', `${percent}% through this step`);
    $('#progress-value').value = `${percent}%`;
  }

  function showStep(index, animate = false) {
    cancelAnimationFrame(animation);
    step = index;
    $('#step-title').textContent = steps[step].title;
    $('#instruction').textContent = steps[step].instruction;
    $('#step-count').textContent = `Step ${step + 1} of ${steps.length}`;
    stepButtons.forEach((button, i) => {
      if (i === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    previous.disabled = step === 0;
    next.disabled = step === steps.length - 1;
    $('#scrub').hidden = !viewer || !hasPath();
    const target = steps[step].pose;
    viewer?.framePoses(hasPath() ? steps[step - 1].pose : target, target);
    if (!viewer || !animate || !hasPath() || motion.matches) {
      showProgress(1);
      return;
    }

    showProgress(0);
    const start = performance.now();
    function tick(time) {
      const t = Math.min(1, (time - start) / 800);
      showProgress(t);
      if (t < 1) animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }

  function updateCameraControls() {
    cameraControls.hidden = mode === 'section' || !viewer;
    toggleOrbit.hidden = !touch.matches;
    toggleOrbit.textContent = touchOrbit ? 'Done rotating' : 'Rotate in 3D';
    toggleOrbit.classList.toggle('is-active', touchOrbit);
    viewer?.setInteractive(!touch.matches || touchOrbit);
  }

  function showView(name) {
    cancelAnimationFrame(animation);
    if (mode !== name) touchOrbit = false;
    mode = name;
    modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === name)));
    const section = name === 'section';
    $('#section-image').hidden = !section;
    $('#poster').hidden = section || Boolean(viewer);
    status.hidden = section || Boolean(viewer);
    updateCameraControls();
    $('#view-caption').textContent = views[name].caption;
    $('#view-detail').hidden = name === 'assembly';
    $('#assembly-panel').hidden = name !== 'assembly';

    if (name === 'assembly') {
      showStep(step);
    } else {
      $('#view-title').textContent = views[name].title;
      $('#view-text').textContent = views[name].text;
      if (!section) {
        viewer?.framePoses(name);
        viewer?.showPose(name);
      }
    }
    viewer?.setVisible(!section);
  }

  modeButtons.forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
  $('.view-bar').hidden = false;
  previous.addEventListener('click', () => showStep(step - 1));
  next.addEventListener('click', () => showStep(step + 1, true));
  reset.addEventListener('click', () => viewer?.frame());
  toggleOrbit.addEventListener('click', () => {
    touchOrbit = !touchOrbit;
    updateCameraControls();
  });
  touch.addEventListener('change', () => {
    touchOrbit = false;
    updateCameraControls();
  });
  progress.addEventListener('input', () => {
    cancelAnimationFrame(animation);
    showProgress(progress.valueAsNumber / 100);
  });
  showView(mode);

  return loadedViewer => {
    viewer = loadedViewer;
    showView(mode);
  };
}

async function start() {
  status.hidden = false;
  viewport.setAttribute('aria-busy', 'true');
  try {
    const response = await fetch(manifestUrl);
    if (!response.ok) throw new Error(`Joint metadata unavailable (${response.status})`);
    const joint = await response.json();
    const attach = connect(joint);
    attach(await createViewer(viewport, joint, new URL(joint.model, manifestUrl).href));
  } catch (error) {
    status.textContent = 'Interactive 3D is unavailable. You can still read the notes and download the model.';
    console.error(error);
  } finally {
    viewport.setAttribute('aria-busy', 'false');
  }
}

start();
