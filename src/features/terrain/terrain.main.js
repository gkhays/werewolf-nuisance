import { normalizeKey } from '../../lib/keys.js';
import { loadTerrainAssets } from './terrain.assets.js';
import {
  createTerrainState,
  getPublicState,
  handleKeyDown,
  handleKeyUp,
  resetMatch,
  startAttack,
  statusText,
  updateTerrain,
} from './terrain.state.js';
import { createTerrainView, fitCanvas } from './terrain.view.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const restartBtn = document.getElementById('restartBtn');

const state = createTerrainState();
let view = null;

function restart() {
  resetMatch(state);
  canvas.focus();
}

loadTerrainAssets({
  onError(label) {
    statusEl.textContent = 'Could not load ' + label;
  },
  onReady(images) {
    view = createTerrainView({ ctx, statusEl, images });
    fitCanvas(canvas, state);
    canvas.focus();
    requestAnimationFrame(tick);
  },
});

function tick(now) {
  if (!state.lastTime) state.lastTime = now;
  const dt = Math.min(0.05, (now - state.lastTime) / 1000);
  state.lastTime = now;
  updateTerrain(state, dt);
  view.setStatus(statusText(state));
  view.draw(state);
  requestAnimationFrame(tick);
}

window.addEventListener('resize', () => {
  fitCanvas(canvas, state);
});
fitCanvas(canvas, state);

window.addEventListener('keydown', (event) => {
  const key = normalizeKey(event);
  if (!handleKeyDown(state, key)) return;
  event.preventDefault();
});

window.addEventListener('keyup', (event) => {
  const key = normalizeKey(event);
  if (!handleKeyUp(state, key)) return;
  event.preventDefault();
});

canvas.addEventListener('mousedown', (event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  canvas.focus();
  startAttack(state);
});

restartBtn.addEventListener('click', restart);

window.__terrainTester = {
  restart,
  getState() {
    return getPublicState(state);
  },
};
