import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from './vendor/CSS3DRenderer.js';

const stage = document.querySelector('.capability-stage');
const list = stage.querySelector('.capability-list');
const cards = [...list.children];
const mobile = matchMedia('(max-width: 760px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
camera.position.z = 1800;
const renderer = new CSS3DRenderer();
renderer.domElement.className = 'css-carousel';
stage.append(renderer.domElement);
const ring = new THREE.Group();
scene.add(ring);
const objects = cards.map(card => { const object = new CSS3DObject(card); ring.add(object); return object; });
const step = Math.PI * 2 / cards.length;
const projectedStyles = new Map();
let rotation = 0;
let target = 0;
let frame = 0;
let drag = null;
let dragged = false;
let focusSelection = false;
const selected = () => ((Math.round(-target / step) % cards.length) + cards.length) % cards.length;

function draw() {
  frame = 0;
  if (mobile.matches) return;
  rotation = reduced.matches ? target : rotation + (target - rotation) * .12;
  if (Math.abs(target - rotation) < .001) rotation = target;
  ring.rotation.y = rotation;
  objects.forEach((object, i) => {
    const front = Math.cos(i * step + rotation);
    cards[i].style.opacity = String(front < -.25 ? 0 : .42 + .58 * Math.max(0, front));
    cards[i].style.visibility = front < -.25 ? 'hidden' : 'visible';
    cards[i].tabIndex = i === selected() ? 0 : -1;
    cards[i].setAttribute('aria-pressed', String(i === selected()));
  });
  document.querySelector('#capability-index').textContent = String(selected() + 1).padStart(2, '0');
  renderer.render(scene, camera);
  if (focusSelection && cards[selected()].style.visibility === 'visible') {
    cards[selected()].focus({ preventScroll: true });
    focusSelection = false;
  }
  if (rotation !== target) requestDraw();
}
function requestDraw() { if (!frame) frame = requestAnimationFrame(draw); }
function move(delta) {
  focusSelection = cards.includes(document.activeElement);
  target -= delta * step;
  requestDraw();
}

function resize() {
  const native = mobile.matches;
  const wasNative = stage.dataset.renderer === 'native';
  const activeIndex = Math.max(0, cards.findIndex(card => card.getAttribute('aria-pressed') === 'true'));
  stage.dataset.renderer = native ? 'native' : 'three';
  stage.classList.toggle('is-3d', !native);
  list.classList.toggle('is-projected', !native);
  renderer.domElement.hidden = native;
  if (native) {
    focusSelection = false;
    cards.forEach(card => {
      if (card.parentElement !== list) {
        projectedStyles.set(card, card.style.cssText);
        list.append(card);
      }
      card.removeAttribute('style'); card.tabIndex = 0;
    });
    if (!wasNative) stage.dispatchEvent(new CustomEvent('capability-native', { detail: activeIndex }));
    return;
  }
  if (wasNative) rotation = target = -activeIndex * step;
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const radius = Math.min(430, width * .32);
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / 3600));
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  objects.forEach((object, i) => {
    if (projectedStyles.has(cards[i])) {
      cards[i].style.cssText = projectedStyles.get(cards[i]);
      projectedStyles.delete(cards[i]);
    }
    cards[i].style.position = 'absolute';
    const angle = i * step;
    object.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
    object.rotation.y = angle;
    cards[i].style.width = width < 1000 ? '280px' : '340px';
  });
  renderer.render(scene, camera);
  requestDraw();
}
stage.querySelector('.next').addEventListener('click', () => { if (!mobile.matches) move(1); });
stage.querySelector('.previous').addEventListener('click', () => { if (!mobile.matches) move(-1); });
stage.addEventListener('keydown', event => {
  if (mobile.matches || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  move(event.key === 'ArrowRight' ? 1 : -1);
});
cards.forEach((card, index) => card.addEventListener('click', () => {
  if (mobile.matches || dragged) return;
  let delta = index - selected();
  if (delta > 3) delta -= 6;
  if (delta < -3) delta += 6;
  move(delta);
}));
stage.addEventListener('pointerdown', event => {
  if (mobile.matches || event.button !== 0 || event.target.closest('.carousel-arrow')) return;
  drag = { x: event.clientX, target, id: event.pointerId };
  dragged = false;
});
stage.addEventListener('pointermove', event => {
  if (!drag) return;
  const delta = event.clientX - drag.x;
  if (Math.abs(delta) > 5) {
    dragged = true;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
    target = drag.target + delta / 300;
    requestDraw();
  }
});
function release() {
  if (!drag) return;
  if (stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
  drag = null;
  target = Math.round(target / step) * step;
  stage.classList.remove('is-dragging');
  requestDraw();
  setTimeout(() => { dragged = false; }, 0);
}
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
new ResizeObserver(resize).observe(stage);
mobile.addEventListener('change', resize);
reduced.addEventListener('change', requestDraw);
resize();

document.querySelectorAll('[data-tilt]').forEach(card => {
  card.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType !== 'mouse') return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    const matrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-y * .2, x * .2, 0));
    card.style.transform = `perspective(1000px) matrix3d(${matrix.elements.join(',')})`;
  });
  card.addEventListener('pointerleave', () => { card.style.transform = ''; });
});

// A quiet point field is decorative; the portfolio remains usable without WebGL.
try {
  const canvas = document.querySelector('#ambient-field');
  const webgl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  webgl.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const field = new THREE.Scene();
  const view = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .1, 100);
  view.position.z = 12;
  const positions = [];
  for (let y = -9; y <= 9; y++) for (let x = -18; x <= 18; x++) positions.push(x * .65, y * .65, Math.sin(x * .3) * Math.cos(y * .4));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0x9d968b, size: .026, transparent: true, opacity: .28 }));
  field.add(points);
  function renderField() {
    webgl.setSize(innerWidth, innerHeight);
    view.aspect = innerWidth / innerHeight;
    view.updateProjectionMatrix();
    webgl.render(field, view);
  }
  window.addEventListener('resize', renderField);
  window.addEventListener('pointermove', event => {
    if (reduced.matches) return;
    points.rotation.y = (event.clientX / innerWidth - .5) * .08;
    points.rotation.x = (event.clientY / innerHeight - .5) * .05;
    webgl.render(field, view);
  }, { passive: true });
  renderField();
} catch (error) {
  document.querySelector('#ambient-field').hidden = true;
  console.info('Decorative field unavailable:', error.message);
}
