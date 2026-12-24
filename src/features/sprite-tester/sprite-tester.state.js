export function createSpriteTesterState() {
  return {
    frames: [],
    currentFrame: 0,
    isPlaying: true,
    lastSheetImg: null,
    lastTime: 0,
    accumulator: 0,
  };
}

export function setFrames(state, newFrames) {
  state.frames = newFrames;
  state.currentFrame = 0;
  state.accumulator = 0;
}

export function selectFrame(state, index) {
  if (!state.frames.length) return;
  state.currentFrame = index;
}

export function stepFrame(state, delta) {
  if (!state.frames.length) return;
  state.currentFrame = (state.currentFrame + delta + state.frames.length) % state.frames.length;
}

export function togglePlaying(state) {
  state.isPlaying = !state.isPlaying;
  return state.isPlaying;
}

export function pause(state) {
  state.isPlaying = false;
}

export function imageToCanvas(img) {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  return canvas;
}

export function sliceSheet(img, frameW, frameH, maxFrames) {
  const fw = Math.max(1, frameW || 1);
  const fh = Math.max(1, frameH || 1);
  const maxF = Math.max(0, maxFrames || 0);
  const cols = Math.floor(img.width / fw);
  const rows = Math.floor(img.height / fh);
  const out = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (maxF > 0 && out.length >= maxF) break;
      const off = document.createElement('canvas');
      off.width = fw;
      off.height = fh;
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;
      octx.drawImage(img, c * fw, r * fh, fw, fh, 0, 0, fw, fh);
      out.push(off);
    }
  }
  return out;
}

export function advancePlayback(state, dt, fps, loop) {
  if (!state.isPlaying || state.frames.length <= 1) return false;
  const step = 1 / fps;
  state.accumulator += dt;
  let changed = false;

  while (state.accumulator >= step) {
    state.accumulator -= step;
    if (state.currentFrame + 1 >= state.frames.length) {
      if (loop) {
        state.currentFrame = 0;
        changed = true;
      } else {
        state.isPlaying = false;
        state.accumulator = 0;
        changed = true;
        break;
      }
    } else {
      state.currentFrame += 1;
      changed = true;
    }
  }
  return changed;
}
