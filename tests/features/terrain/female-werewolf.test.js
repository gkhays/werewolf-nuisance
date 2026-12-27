import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { existsSync, readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, it } from 'node:test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ASSET_PATHS } from '../../../src/features/terrain/constants.js';
import { createPackWolf, createPilgrim } from '../../../src/features/terrain/actors.js';
import {
  createTerrainState,
  startAttack,
  updateTerrain,
} from '../../../src/features/terrain/terrain.state.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const DIRECTIONS = ['down', 'up', 'left', 'right'];
const WOLF_FRAMES = DIRECTIONS.flatMap((direction) => [
  ...[0, 1].map((i) => `idle-${direction}-${i}.png`),
  ...[0, 1, 2, 3].map((i) => `walk-${direction}-${i}.png`),
  ...[0, 1, 2, 3].map((i) => `attack-${direction}-${i}.png`),
  ...[0, 1, 2, 3].map((i) => `death-${direction}-${i}.png`),
]);

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePngRgba(path) {
  const buf = readFileSync(path);
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat = [];
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }
  assert.equal(bitDepth, 8);
  assert.equal(colorType, 6);
  const inflated = inflateSync(Buffer.concat(idat));
  const bpp = 4;
  const stride = width * bpp;
  const pixels = Buffer.alloc(height * stride);
  let src = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = inflated[src];
    src += 1;
    const row = y * stride;
    const prev = (y - 1) * stride;
    for (let x = 0; x < stride; x += 1) {
      const raw = inflated[src + x];
      const left = x >= bpp ? pixels[row + x - bpp] : 0;
      const up = y > 0 ? pixels[prev + x] : 0;
      const upLeft = y > 0 && x >= bpp ? pixels[prev + x - bpp] : 0;
      let value = raw;
      if (filter === 1) value = (raw + left) & 255;
      else if (filter === 2) value = (raw + up) & 255;
      else if (filter === 3) value = (raw + Math.floor((left + up) / 2)) & 255;
      else if (filter === 4) value = (raw + paeth(left, up, upLeft)) & 255;
      pixels[row + x] = value;
    }
    src += stride;
  }
  return { width, height, pixels };
}

function pngSize(path) {
  const buf = readFileSync(path);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function opaqueCount(pixels) {
  let count = 0;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] > 0) count += 1;
  }
  return count;
}

function thinDetachedPixels(femalePixels, malePixels, width, height) {
  const opaque = (pixels, x, y) => pixels[(y * width + x) * 4 + 3] > 0;
  const male = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (opaque(malePixels, x, y)) male.push([x, y]);
    }
  }
  let thin = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!opaque(femalePixels, x, y) || opaque(malePixels, x, y)) continue;
      let nearest = width + height;
      for (const [mx, my] of male) {
        nearest = Math.min(nearest, Math.abs(mx - x) + Math.abs(my - y));
      }
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
          if (opaque(femalePixels, xx, yy)) neighbors += 1;
        }
      }
      if (nearest > 2 && neighbors <= 3) thin += 1;
    }
  }
  return thin;
}

function pixelDiff(a, b) {
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) {
      changed += 1;
    }
  }
  return changed;
}

function finishTransform(state) {
  const pilgrim = state.pilgrims[0];
  state.wolf.x = pilgrim.x;
  state.wolf.y = pilgrim.y;
  state.wolf.facing = 'right';
  startAttack(state);
  for (let i = 0; i < 240; i += 1) {
    updateTerrain(state, 0.05);
    if (state.pack.length > 0) return state.pack[0];
  }
  return null;
}

describe('female werewolf transformation', () => {
  it('points asset paths at female transform and werewolf sheets', () => {
    assert.equal(
      ASSET_PATHS.transformFemale,
      './assets/pilgrim-female/pilgrim-female-transform-sheet.png',
    );
    assert.equal(ASSET_PATHS.werewolfFemale, './assets/werewolf-female/werewolf-female-sheet.png');
    assert.equal(
      ASSET_PATHS.werewolfFemaleDeath,
      './assets/werewolf-female/werewolf-female-death-sheet.png',
    );
  });

  it('includes every male werewolf animation frame at 64x64', () => {
    assert.equal(WOLF_FRAMES.length, 56);
    for (const name of WOLF_FRAMES) {
      const malePath = join(ROOT, 'assets/werewolf', name);
      const femalePath = join(ROOT, 'assets/werewolf-female', name);
      assert.equal(existsSync(malePath), true, `missing male ${name}`);
      assert.equal(existsSync(femalePath), true, `missing female ${name}`);
      const female = decodePngRgba(femalePath);
      assert.equal(female.width, 64);
      assert.equal(female.height, 64);
      assert.ok(opaqueCount(female.pixels) > 40, `${name} looks empty`);
    }
  });

  it('keeps the side-view mane attached instead of flying strands', () => {
    const sideFrames = DIRECTIONS.filter((direction) => direction === 'left' || direction === 'right').flatMap(
      (direction) => [
        `idle-${direction}-0.png`,
        `walk-${direction}-0.png`,
        `attack-${direction}-2.png`,
      ],
    );
    for (const name of sideFrames) {
      const male = decodePngRgba(join(ROOT, 'assets/werewolf', name));
      const female = decodePngRgba(join(ROOT, 'assets/werewolf-female', name));
      const thin = thinDetachedPixels(female.pixels, male.pixels, female.width, female.height);
      assert.ok(thin < 8, `${name} has ${thin} flying mane pixels`);
    }
  });

  it('gives the female werewolf a distinct silhouette from the male', () => {
    for (const name of [
      'idle-down-0.png',
      'idle-up-0.png',
      'idle-left-0.png',
      'idle-right-0.png',
    ]) {
      const male = decodePngRgba(join(ROOT, 'assets/werewolf', name));
      const female = decodePngRgba(join(ROOT, 'assets/werewolf-female', name));
      assert.ok(
        pixelDiff(male.pixels, female.pixels) >= 24,
        `${name} should not be a copy of the male werewolf`,
      );
    }
  });

  it('packs female werewolf sheets to the same layout as the male', () => {
    assert.deepEqual(pngSize(join(ROOT, 'assets/werewolf-female/werewolf-female-sheet.png')), {
      width: 640,
      height: 256,
    });
    assert.deepEqual(
      pngSize(join(ROOT, 'assets/werewolf-female/werewolf-female-death-sheet.png')),
      {
        width: 256,
        height: 256,
      },
    );
    assert.equal(
      existsSync(join(ROOT, 'assets/werewolf-female/werewolf-female-sheet-preview.png')),
      true,
    );
    assert.equal(
      existsSync(join(ROOT, 'assets/werewolf-female/werewolf-female-death-sheet-preview.png')),
      true,
    );
  });

  it('includes four female transform frames and a packed sheet', () => {
    for (let i = 0; i < 4; i += 1) {
      const path = join(ROOT, `assets/pilgrim-female/transform-${i}.png`);
      assert.equal(existsSync(path), true, `missing female transform-${i}.png`);
      const frame = decodePngRgba(path);
      assert.equal(frame.width, 64);
      assert.equal(frame.height, 64);
      assert.ok(opaqueCount(frame.pixels) > 40, `female transform-${i} looks empty`);
      const male = decodePngRgba(join(ROOT, `assets/pilgrim/transform-${i}.png`));
      assert.ok(
        pixelDiff(male.pixels, frame.pixels) >= 24,
        `female transform-${i} should not copy the male transform`,
      );
    }
    assert.deepEqual(
      pngSize(join(ROOT, 'assets/pilgrim-female/pilgrim-female-transform-sheet.png')),
      {
        width: 256,
        height: 64,
      },
    );
    assert.equal(
      existsSync(join(ROOT, 'assets/pilgrim-female/pilgrim-female-transform-sheet-preview.png')),
      true,
    );
  });

  it('createPackWolf stores the pilgrim variant', () => {
    assert.equal(createPackWolf(1, 2, 'left', 'female').variant, 'female');
    assert.equal(createPackWolf(1, 2, 'left').variant, 'male');
  });

  it('a transformed female pilgrim joins the pack as a female werewolf', () => {
    const state = createTerrainState();
    state.pilgrims[0] = createPilgrim(state.pilgrims[0].x, state.pilgrims[0].y, 1, 'female');
    const member = finishTransform(state);
    assert.ok(member, 'expected the female pilgrim to join the pack');
    assert.equal(member.variant, 'female');
  });

  it('a transformed male pilgrim still joins the pack as a male werewolf', () => {
    const state = createTerrainState();
    state.pilgrims[0] = createPilgrim(state.pilgrims[0].x, state.pilgrims[0].y, 1, 'male');
    const member = finishTransform(state);
    assert.ok(member, 'expected the male pilgrim to join the pack');
    assert.equal(member.variant ?? 'male', 'male');
  });
});
