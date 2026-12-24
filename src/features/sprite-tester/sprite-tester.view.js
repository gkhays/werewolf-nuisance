export function createSpriteTesterView(elements) {
  const { canvas, ctx, filmstrip, frameInfo, dimInfo, playBtn, fpsVal, zoomVal, stage } = elements;

  function buildFilmstrip(state, onSelect) {
    filmstrip.innerHTML = '';
    state.frames.forEach((frame, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'thumb' + (idx === state.currentFrame ? ' active' : '');
      const thumb = document.createElement('canvas');
      const scale = Math.min(36 / frame.width, 36 / frame.height, 3);
      thumb.width = Math.max(1, Math.round(frame.width * scale));
      thumb.height = Math.max(1, Math.round(frame.height * scale));
      const thumbCtx = thumb.getContext('2d');
      thumbCtx.imageSmoothingEnabled = false;
      thumbCtx.drawImage(frame, 0, 0, thumb.width, thumb.height);

      const label = document.createElement('span');
      label.textContent = idx + 1;
      wrap.appendChild(thumb);
      wrap.appendChild(label);
      wrap.onclick = () => onSelect(idx);
      filmstrip.appendChild(wrap);
    });
  }

  function updateFilmstripActive(state) {
    const thumbs = filmstrip.children;
    for (let i = 0; i < thumbs.length; i++) {
      thumbs[i].classList.toggle('active', i === state.currentFrame);
    }
  }

  function render(state, options) {
    playBtn.textContent = state.isPlaying ? 'Pause' : 'Play';
    fpsVal.textContent = String(options.fps);
    zoomVal.textContent = `${options.zoom}x`;

    if (!state.frames.length) {
      canvas.width = 0;
      canvas.height = 0;
      frameInfo.textContent = 'Frame: 0 / 0';
      dimInfo.textContent = 'Size: —';
      return;
    }

    const zoom = options.zoom;
    const frame = state.frames[state.currentFrame];
    const w = frame.width;
    const h = frame.height;

    canvas.width = w * zoom;
    canvas.height = h * zoom;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (options.onion && state.frames.length > 1) {
      const prevIdx = (state.currentFrame - 1 + state.frames.length) % state.frames.length;
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.drawImage(state.frames[prevIdx], 0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);

    if (options.grid && zoom >= 4) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < w; x++) {
        const px = x * zoom + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, canvas.height);
      }
      for (let y = 1; y < h; y++) {
        const py = y * zoom + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(canvas.width, py);
      }
      ctx.stroke();
    }

    if (options.crosshair) {
      ctx.strokeStyle = 'rgba(255, 80, 80, 0.75)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const cx = Math.floor(canvas.width / 2) + 0.5;
      const cy = Math.floor(canvas.height / 2) + 0.5;
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, canvas.height);
      ctx.moveTo(0, cy);
      ctx.lineTo(canvas.width, cy);
      ctx.stroke();
    }

    frameInfo.textContent = `Frame: ${state.currentFrame + 1} / ${state.frames.length}`;
    dimInfo.textContent = `Size: ${w}×${h}px (Display: ${canvas.width}×${canvas.height}px)`;
    updateFilmstripActive(state);
  }

  function setBackground(value) {
    stage.className = 'stage' + (value === 'checker' ? '' : ` bg-${value}`);
  }

  function setInputMode(isSheet, framesControls, sheetControls) {
    framesControls.style.display = isSheet ? 'none' : 'block';
    sheetControls.style.display = isSheet ? 'flex' : 'none';
  }

  return { buildFilmstrip, render, setBackground, setInputMode };
}
