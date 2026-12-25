import { normalizeKey } from '../../lib/keys.js';
import { loadTerrainAssets } from './terrain.assets.js';
import {
  createTerrainState,
  getPublicState,
  handleKeyDown,
  handleKeyUp,
  resetMatch,
  setMatchPaused,
  startAttack,
  statusText,
  updateTerrain,
} from './terrain.state.js';
import { bindTouchControls, choosePlayMode } from './terrain.touch.js';
import { createTerrainView, fitCanvas } from './terrain.view.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const touchStatusEl = document.getElementById('touchStatus');
const rotateStatusEl = document.getElementById('rotateStatus');
const restartBtn = document.getElementById('restartBtn');
const touchRestartBtn = document.getElementById('touchRestartBtn');
const touchHud = document.getElementById('touchHud');
const rotatePrompt = document.getElementById('rotatePrompt');
const stickPad = document.getElementById('stickPad');
const stickKnob = document.getElementById('stickKnob');
const attackBtn = document.getElementById('attackBtn');

const state = createTerrainState();
let view = null;
let playMode = 'desktop';
let touchControls = null;

function viewportSize() {
  const viewport = window.visualViewport;
  if (viewport) return { width: viewport.width, height: viewport.height };
  return { width: window.innerWidth, height: window.innerHeight };
}

function coarsePointer() {
  return window.matchMedia('(pointer: coarse)').matches;
}

function writeStatus(text) {
  statusEl.textContent = text;
  if (touchStatusEl) touchStatusEl.textContent = text;
  if (rotateStatusEl) rotateStatusEl.textContent = text;
}

function releaseHeldDirections() {
  ['w', 'a', 's', 'd'].forEach((key) => handleKeyUp(state, key));
  if (touchControls) touchControls.releaseAll();
}

function applyPlayMode() {
  const size = viewportSize();
  playMode = choosePlayMode({
    coarsePointer: coarsePointer(),
    width: size.width,
    height: size.height,
  });

  document.body.classList.remove('play-desktop', 'play-phone-landscape', 'play-phone-portrait');
  document.body.classList.add('play-' + playMode);

  const phoneLandscape = playMode === 'phone-landscape';
  const phonePortrait = playMode === 'phone-portrait';
  touchHud.hidden = !phoneLandscape;
  rotatePrompt.hidden = !phonePortrait;

  if (phonePortrait) {
    releaseHeldDirections();
    setMatchPaused(state, true);
  } else {
    setMatchPaused(state, false);
  }

  fitCanvas(canvas, state);
}

function restart() {
  releaseHeldDirections();
  resetMatch(state);
  if (playMode === 'phone-portrait') setMatchPaused(state, true);
  canvas.focus();
}

function setupTouch() {
  try {
    touchControls = bindTouchControls({
      stickEl: stickPad,
      knobEl: stickKnob,
      attackEl: attackBtn,
      onKeyDown(key) {
        if (playMode !== 'phone-landscape') return;
        handleKeyDown(state, key);
      },
      onKeyUp(key) {
        handleKeyUp(state, key);
      },
      onAttack() {
        if (playMode !== 'phone-landscape') return;
        startAttack(state);
      },
      canMove() {
        return playMode === 'phone-landscape' && !state.wolf.dead;
      },
      canAttack() {
        return playMode === 'phone-landscape' && !state.wolf.dead;
      },
    });
  } catch {
    touchControls = null;
  }
}

loadTerrainAssets({
  onError(label) {
    writeStatus('Could not load ' + label);
  },
  onReady(images) {
    view = createTerrainView({
      ctx,
      statusEl: {
        set textContent(value) {
          writeStatus(value);
        },
      },
      images,
    });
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
  if (view) {
    view.setStatus(statusText(state));
    view.draw(state);
  }
  requestAnimationFrame(tick);
}

window.addEventListener('resize', applyPlayMode);
window.addEventListener('orientationchange', applyPlayMode);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', applyPlayMode);
}
applyPlayMode();
setupTouch();

window.addEventListener('keydown', (event) => {
  if (playMode === 'phone-portrait') return;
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
  if (playMode !== 'desktop') return;
  if (event.button !== 0) return;
  event.preventDefault();
  canvas.focus();
  startAttack(state);
});

restartBtn.addEventListener('click', restart);
touchRestartBtn.addEventListener('click', restart);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseHeldDirections();
});
window.addEventListener('pagehide', releaseHeldDirections);

window.__terrainTester = {
  restart,
  getState() {
    return getPublicState(state);
  },
};
