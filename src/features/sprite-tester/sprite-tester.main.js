import { loadImageFromFile } from '../../lib/assets.js';
import { isFormField } from '../../lib/keys.js';
import { createDemoSpriteFrames } from './sprite-tester.demo.js';
import {
  advancePlayback,
  createSpriteTesterState,
  imageToCanvas,
  pause,
  selectFrame,
  setFrames,
  sliceSheet,
  stepFrame,
  togglePlaying,
} from './sprite-tester.state.js';
import { createSpriteTesterView } from './sprite-tester.view.js';

const inputMode = document.getElementById('inputMode');
const framesControls = document.getElementById('framesControls');
const sheetControls = document.getElementById('sheetControls');
const framesInput = document.getElementById('framesInput');
const sheetInput = document.getElementById('sheetInput');
const frameWInput = document.getElementById('frameW');
const frameHInput = document.getElementById('frameH');
const maxFramesInput = document.getElementById('maxFrames');
const sliceBtn = document.getElementById('sliceBtn');
const loadDemoBtn = document.getElementById('loadDemoBtn');
const prevBtn = document.getElementById('prevBtn');
const playBtn = document.getElementById('playBtn');
const nextBtn = document.getElementById('nextBtn');
const fpsSlider = document.getElementById('fpsSlider');
const fpsVal = document.getElementById('fpsVal');
const loopToggle = document.getElementById('loopToggle');
const zoomSlider = document.getElementById('zoomSlider');
const zoomVal = document.getElementById('zoomVal');
const bgSelect = document.getElementById('bgSelect');
const gridToggle = document.getElementById('gridToggle');
const crosshairToggle = document.getElementById('crosshairToggle');
const onionToggle = document.getElementById('onionToggle');
const stage = document.getElementById('stage');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const filmstrip = document.getElementById('filmstrip');
const frameInfo = document.getElementById('frameInfo');
const dimInfo = document.getElementById('dimInfo');

const state = createSpriteTesterState();
const view = createSpriteTesterView({
  canvas,
  ctx,
  filmstrip,
  frameInfo,
  dimInfo,
  playBtn,
  fpsVal,
  zoomVal,
  stage,
});

function displayOptions() {
  return {
    zoom: parseInt(zoomSlider.value, 10),
    fps: parseInt(fpsSlider.value, 10),
    grid: gridToggle.checked,
    crosshair: crosshairToggle.checked,
    onion: onionToggle.checked,
  };
}

function render() {
  view.render(state, displayOptions());
}

function applyFrames(frames) {
  setFrames(state, frames);
  view.buildFilmstrip(state, (idx) => {
    selectFrame(state, idx);
    render();
  });
  render();
}

function currentSlice() {
  if (!state.lastSheetImg) return;
  applyFrames(
    sliceSheet(
      state.lastSheetImg,
      parseInt(frameWInput.value, 10),
      parseInt(frameHInput.value, 10),
      parseInt(maxFramesInput.value, 10),
    ),
  );
}

function loadDemoSprite() {
  applyFrames(createDemoSpriteFrames());
}

function tick(now) {
  if (!state.lastTime) state.lastTime = now;
  const dt = (now - state.lastTime) / 1000;
  state.lastTime = now;
  const changed = advancePlayback(state, dt, parseInt(fpsSlider.value, 10), loopToggle.checked);
  if (changed) render();
  requestAnimationFrame(tick);
}

inputMode.addEventListener('change', () => {
  view.setInputMode(inputMode.value === 'sheet', framesControls, sheetControls);
});

framesInput.addEventListener('change', async (event) => {
  const files = Array.from(event.target.files).sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
  if (!files.length) return;
  const loaded = await Promise.all(files.map(loadImageFromFile));
  applyFrames(loaded.map(imageToCanvas));
});

sheetInput.addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  state.lastSheetImg = await loadImageFromFile(file);
  currentSlice();
});

sliceBtn.addEventListener('click', currentSlice);

playBtn.addEventListener('click', () => {
  togglePlaying(state);
  render();
});

prevBtn.addEventListener('click', () => {
  pause(state);
  stepFrame(state, -1);
  render();
});

nextBtn.addEventListener('click', () => {
  pause(state);
  stepFrame(state, 1);
  render();
});

fpsSlider.addEventListener('input', render);
zoomSlider.addEventListener('input', render);
bgSelect.addEventListener('change', () => view.setBackground(bgSelect.value));
gridToggle.addEventListener('change', render);
crosshairToggle.addEventListener('change', render);
onionToggle.addEventListener('change', render);
loadDemoBtn.addEventListener('click', loadDemoSprite);

window.addEventListener('keydown', (event) => {
  if (isFormField(event.target)) return;
  if (event.code === 'Space') {
    event.preventDefault();
    playBtn.click();
  } else if (event.code === 'ArrowLeft') {
    prevBtn.click();
  } else if (event.code === 'ArrowRight') {
    nextBtn.click();
  } else if (event.key.toLowerCase() === 'g') {
    gridToggle.checked = !gridToggle.checked;
    render();
  }
});

loadDemoSprite();
requestAnimationFrame(tick);
