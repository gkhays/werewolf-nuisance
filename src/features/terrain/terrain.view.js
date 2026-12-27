import { treeCoversPlayer } from './collision.js';
import {
  DIR_ROW,
  DRAW_SPRITE,
  FRAME,
  GHOST_DURATION,
  GHOST_RISE,
  MAP_H,
  MAP_W,
  SCALE,
  SPRITE,
  TREE_DRAW_H,
  TREE_DRAW_W,
  TREE_H,
  TREES,
  VIEW_H,
  VIEW_SPAN_X,
  VIEW_SPAN_Y,
  VIEW_W,
} from './constants.js';

export function fitCanvas(canvas, state) {
  const stage = canvas.parentElement;
  const style = getComputedStyle(stage);
  const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
  const availW = Math.max(1, stage.clientWidth - padX);
  const availH = Math.max(1, stage.clientHeight - padY);
  const scale = Math.min(availW / VIEW_W, availH / VIEW_H);
  const cssW = Math.floor(VIEW_W * scale);
  const cssH = Math.floor(VIEW_H * scale);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(cssW * dpr));
  canvas.height = Math.max(1, Math.round(cssH * dpr));
  state.renderScale = canvas.width / VIEW_W;
}

export function createTerrainView({ ctx, statusEl, images }) {
  function drawSheetFrame(state, sheet, col, row, x, y) {
    ctx.drawImage(
      sheet,
      col * FRAME,
      row * FRAME,
      FRAME,
      FRAME,
      Math.round((x - state.camera.x) * SCALE),
      Math.round((y - state.camera.y) * SCALE),
      DRAW_SPRITE,
      DRAW_SPRITE,
    );
  }

  function wolfSheetCol(actor) {
    if (actor.anim === 'idle') return actor.frame;
    if (actor.anim === 'walk') return 2 + actor.frame;
    return 6 + actor.frame;
  }

  function pilgrimSheetCol(pilgrim) {
    if (pilgrim.anim === 'idle') return pilgrim.frame;
    if (pilgrim.anim === 'walk') return 2 + pilgrim.frame;
    return 6 + pilgrim.frame;
  }

  function hunterSheetCol(hunter) {
    if (hunter.anim === 'idle' || hunter.anim === 'hurt') return hunter.frame;
    if (hunter.anim === 'walk') return 2 + hunter.frame;
    if (hunter.anim === 'attack') return 6 + hunter.frame;
    return 10 + hunter.frame;
  }

  function drawHunter(state, hunter) {
    const female = (hunter.variant ?? 'male') === 'female';
    const flashing = hunter.hurtTime > 0 && !hunter.dead;
    if (flashing) {
      ctx.save();
      ctx.shadowColor = 'rgba(230, 48, 48, 0.95)';
      ctx.shadowBlur = 10;
    }
    if (hunter.anim === 'death' || hunter.dead) {
      drawSheetFrame(
        state,
        female ? images.hunterFemaleDeath : images.hunterDeath,
        hunter.frame,
        DIR_ROW[hunter.facing],
        hunter.x,
        hunter.y,
      );
    } else {
      drawSheetFrame(
        state,
        female ? images.hunterFemale : images.hunter,
        hunterSheetCol(hunter),
        DIR_ROW[hunter.facing],
        hunter.x,
        hunter.y,
      );
    }
    if (flashing) ctx.restore();
  }

  function drawTree(state, tree) {
    if (treeCoversPlayer(state.wolf, tree)) ctx.globalAlpha = 0.42;
    ctx.drawImage(
      images.trees[tree.kind],
      Math.round((tree.x - state.camera.x) * SCALE),
      Math.round((tree.y - state.camera.y) * SCALE),
      TREE_DRAW_W,
      TREE_DRAW_H,
    );
    ctx.globalAlpha = 1;
  }

  function wolfSheets(state, actor) {
    if (state.grays.includes(actor)) {
      return {
        sheet: images.werewolfGray,
        death: images.werewolfGrayDeath,
      };
    }
    const female = actor !== state.wolf && (actor.variant ?? 'male') === 'female';
    return {
      sheet: female ? images.werewolfFemale : images.werewolf,
      death: female ? images.werewolfFemaleDeath : images.werewolfDeath,
    };
  }

  function drawWolfSprite(state, actor) {
    const sheets = wolfSheets(state, actor);
    if (actor.anim === 'death') {
      drawSheetFrame(state, sheets.death, actor.frame, DIR_ROW[actor.facing], actor.x, actor.y);
    } else {
      drawSheetFrame(
        state,
        sheets.sheet,
        wolfSheetCol(actor),
        DIR_ROW[actor.facing],
        actor.x,
        actor.y,
      );
    }
  }

  function drawPlayerAura(state, actor) {
    const dx = Math.round((actor.x - state.camera.x) * SCALE);
    const dy = Math.round((actor.y - state.camera.y) * SCALE);
    const cx = dx + DRAW_SPRITE / 2;
    const cy = dy + DRAW_SPRITE * 0.68;
    const pulse = 0.86 + 0.14 * Math.sin(performance.now() / 340);
    const strength = actor.dead ? 0.45 : 1;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    const aura = ctx.createRadialGradient(cx, cy, DRAW_SPRITE * 0.08, cx, cy, DRAW_SPRITE * 0.72);
    aura.addColorStop(0, `rgba(255, 226, 120, ${0.52 * pulse * strength})`);
    aura.addColorStop(0.42, `rgba(255, 188, 52, ${0.3 * pulse * strength})`);
    aura.addColorStop(1, 'rgba(232, 148, 28, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy + 2,
      DRAW_SPRITE * 0.64 * pulse,
      DRAW_SPRITE * 0.42 * pulse,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
  }

  function drawWolfActor(state, actor) {
    if (actor === state.wolf) {
      drawPlayerAura(state, actor);
      ctx.save();
      ctx.shadowColor = actor.dead ? 'rgba(255, 196, 72, 0.5)' : 'rgba(255, 210, 80, 0.98)';
      ctx.shadowBlur = actor.dead ? 10 : 18;
      drawWolfSprite(state, actor);
      drawWolfSprite(state, actor);
      ctx.restore();
    }
    drawWolfSprite(state, actor);
  }

  function drawPilgrim(state, pilgrim) {
    if (pilgrim.phase === 'skeleton') {
      ctx.drawImage(
        images.skeleton,
        Math.round((pilgrim.x - state.camera.x) * SCALE),
        Math.round((pilgrim.y - state.camera.y) * SCALE),
        DRAW_SPRITE,
        DRAW_SPRITE,
      );
    } else if (
      pilgrim.phase === 'dying' ||
      (pilgrim.anim === 'death' && pilgrim.phase !== 'ghost')
    ) {
      const female = (pilgrim.variant ?? 'male') === 'female';
      const deathFrames = female ? images.pilgrimFemaleDeath : images.pilgrimDeath;
      const frame = deathFrames[pilgrim.frame];
      ctx.drawImage(
        frame,
        Math.round((pilgrim.x - state.camera.x) * SCALE),
        Math.round((pilgrim.y - state.camera.y) * SCALE),
        DRAW_SPRITE,
        DRAW_SPRITE,
      );
    } else if (pilgrim.phase === 'transform') {
      const female = (pilgrim.variant ?? 'male') === 'female';
      drawSheetFrame(
        state,
        female ? images.transformFemale : images.transform,
        pilgrim.frame,
        0,
        pilgrim.x,
        pilgrim.y,
      );
    } else if (pilgrim.phase !== 'ghost') {
      const female = (pilgrim.variant ?? 'male') === 'female';
      drawSheetFrame(
        state,
        female ? images.pilgrimFemale : images.pilgrim,
        pilgrimSheetCol(pilgrim),
        DIR_ROW[pilgrim.facing],
        pilgrim.x,
        pilgrim.y,
      );
    }
  }

  function drawGhost(state, pilgrim) {
    const rise = Math.min(1, pilgrim.ghostTime / GHOST_DURATION) * GHOST_RISE;
    const fade = Math.max(0, 1 - pilgrim.ghostTime / GHOST_DURATION);
    ctx.globalAlpha = 0.7 + fade * 0.3;
    drawSheetFrame(state, images.ghost, pilgrim.frame, 0, pilgrim.x, pilgrim.y - rise);
    ctx.globalAlpha = 1;
  }

  function updateCamera(state) {
    const focusX = state.wolf.x + SPRITE / 2;
    const focusY = state.wolf.y + SPRITE / 2;
    state.camera.x = Math.max(0, Math.min(MAP_W - VIEW_SPAN_X, focusX - VIEW_SPAN_X / 2));
    state.camera.y = Math.max(0, Math.min(MAP_H - VIEW_SPAN_Y, focusY - VIEW_SPAN_Y / 2));
  }

  function drawGameOver(state) {
    if (!state.wolf.dead) return;
    ctx.save();
    ctx.setTransform(state.renderScale, 0, 0, state.renderScale, 0, 0);
    ctx.font = '900 96px "Arial Black", Impact, Haettenschweiler, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#140808';
    ctx.fillStyle = '#f3efe4';
    ctx.strokeText('Game Over', VIEW_W / 2, VIEW_H / 2);
    ctx.fillText('Game Over', VIEW_W / 2, VIEW_H / 2);
    ctx.restore();
  }

  function draw(state) {
    updateCamera(state);
    ctx.setTransform(state.renderScale, 0, 0, state.renderScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#111216';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, VIEW_H);
    ctx.clip();
    const texScaleX = images.terrain.width / MAP_W;
    const texScaleY = images.terrain.height / MAP_H;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      images.terrain,
      state.camera.x * texScaleX,
      state.camera.y * texScaleY,
      VIEW_SPAN_X * texScaleX,
      VIEW_SPAN_Y * texScaleY,
      0,
      0,
      VIEW_W,
      VIEW_H,
    );
    ctx.imageSmoothingEnabled = false;

    const actors = [
      { y: state.wolf.y + SPRITE, draw: () => drawWolfActor(state, state.wolf) },
      ...state.pack.map((member) => ({
        y: member.y + SPRITE,
        draw: () => drawWolfActor(state, member),
      })),
      ...state.grays.map((member) => ({
        y: member.y + SPRITE,
        draw: () => drawWolfActor(state, member),
      })),
      ...state.pilgrims
        .filter((pilgrim) => pilgrim.phase !== 'ghost')
        .map((pilgrim) => ({ y: pilgrim.y + SPRITE, draw: () => drawPilgrim(state, pilgrim) })),
      ...(state.hunter
        ? [{ y: state.hunter.y + SPRITE, draw: () => drawHunter(state, state.hunter) }]
        : []),
      ...TREES.map((tree) => ({ y: tree.y + TREE_H, draw: () => drawTree(state, tree) })),
    ].sort((a, b) => a.y - b.y);
    actors.forEach((actor) => actor.draw());
    state.pilgrims
      .filter((pilgrim) => pilgrim.phase === 'ghost')
      .forEach((pilgrim) => drawGhost(state, pilgrim));

    ctx.fillStyle = '#d9dee8';
    ctx.strokeStyle = '#7f8ea3';
    state.bullets.forEach((bullet) => {
      const x = Math.round((bullet.x - state.camera.x) * SCALE);
      const y = Math.round((bullet.y - state.camera.y) * SCALE);
      ctx.fillRect(x - 3, y - 2, 6, 4);
      ctx.strokeRect(x - 3.5, y - 2.5, 7, 5);
    });
    ctx.restore();
    drawGameOver(state);
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  return { draw, setStatus };
}
