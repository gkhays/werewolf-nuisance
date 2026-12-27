import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, it } from 'node:test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const DIRECTIONS = ['down', 'up', 'left', 'right'];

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

function footSilhouette(path, y0 = 50) {
  const { width, height, pixels } = decodePngRgba(path);
  let xmin = width;
  let xmax = -1;
  let count = 0;
  let sumX = 0;
  for (let y = y0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = pixels[(y * width + x) * 4 + 3];
      if (alpha === 0) continue;
      xmin = Math.min(xmin, x);
      xmax = Math.max(xmax, x);
      count += 1;
      sumX += x;
    }
  }
  assert.ok(count > 0, `${path} has no foot pixels`);
  return {
    width: xmax - xmin + 1,
    cx: sumX / count,
  };
}

function walkFrames(folder, direction) {
  return [0, 1, 2, 3].map((i) => footSilhouette(join(ROOT, folder, `walk-${direction}-${i}.png`)));
}

function pixelAt(pixels, width, x, y) {
  const i = (y * width + x) * 4;
  return [pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]];
}

function isLightStocking(px) {
  const [r, g, b, a] = px;
  return a > 0 && r > 160 && g > 150 && b > 140;
}

function isDarkShoe(px) {
  const [r, g, b, a] = px;
  return a > 0 && r < 55 && g < 55 && b < 55;
}

function columnXs(pixels, width, y, x0, x1, predicate) {
  const xs = [];
  for (let x = x0; x <= x1; x += 1) {
    if (predicate(pixelAt(pixels, width, x, y))) xs.push(x);
  }
  return xs;
}

function isContiguous(xs) {
  if (xs.length === 0) return false;
  for (let i = 1; i < xs.length; i += 1) {
    if (xs[i] - xs[i - 1] > 1) return false;
  }
  return true;
}

function centroid(xs) {
  return xs.reduce((sum, x) => sum + x, 0) / xs.length;
}

function backFootBox(direction) {
  return direction === 'right' ? { x0: 8, x1: 32 } : { x0: 31, x1: 55 };
}

function walkSign(direction) {
  return direction === 'right' ? 1 : -1;
}

describe('pilgrim walk sprites', () => {
  for (const variant of [
    { name: 'male', folder: 'assets/pilgrim' },
    { name: 'female', folder: 'assets/pilgrim-female' },
  ]) {
    it(`${variant.name} walk frames change foot stance in every direction`, () => {
      for (const direction of DIRECTIONS) {
        const frames = walkFrames(variant.folder, direction);
        const widths = frames.map((frame) => frame.width);
        const centers = frames.map((frame) => frame.cx);
        const widthSpan = Math.max(...widths) - Math.min(...widths);
        const centerSpan = Math.max(...centers) - Math.min(...centers);
        assert.ok(
          widthSpan >= 4 || centerSpan >= 1.5,
          `${variant.name} ${direction} walk feet barely move (width span ${widthSpan}, center span ${centerSpan.toFixed(2)})`,
        );
      }
    });
  }

  it('male side-view contact back feet keep a straight ankle and point with the walk', () => {
    for (const direction of ['left', 'right']) {
      for (const frame of [0, 2]) {
        const path = join(ROOT, 'assets/pilgrim', `walk-${direction}-${frame}.png`);
        const { width, pixels } = decodePngRgba(path);
        const { x0, x1 } = backFootBox(direction);
        const sign = walkSign(direction);
        const label = `walk-${direction}-${frame}`;

        const ankleRows = [51, 52, 53, 54].map((y) =>
          columnXs(pixels, width, y, x0, x1, isLightStocking),
        );
        for (let i = 0; i < ankleRows.length; i += 1) {
          assert.ok(
            isContiguous(ankleRows[i]),
            `${label} back stocking is split or missing at y=${51 + i} (${ankleRows[i].join(',')})`,
          );
        }

        for (let i = 1; i < ankleRows.length; i += 1) {
          const prev = ankleRows[i - 1];
          const next = ankleRows[i];
          const backwardJump =
            sign > 0
              ? Math.min(...prev) - Math.min(...next)
              : Math.max(...next) - Math.max(...prev);
          assert.ok(
            backwardJump <= 1,
            `${label} back ankle kinks backward between y=${50 + i} and y=${51 + i}`,
          );
          assert.ok(
            Math.abs(centroid(next) - centroid(prev)) <= 2.5,
            `${label} back stocking jumps at the ankle between y=${50 + i} and y=${51 + i}`,
          );
        }

        const shoeXs = [];
        for (let y = 55; y <= 61; y += 1) {
          shoeXs.push(...columnXs(pixels, width, y, x0, x1, isDarkShoe));
        }
        assert.ok(shoeXs.length > 0, `${label} has no back shoe pixels`);
        const ankle = centroid(ankleRows[3]);
        const toe = sign > 0 ? Math.max(...shoeXs) : Math.min(...shoeXs);
        const heel = sign > 0 ? Math.min(...shoeXs) : Math.max(...shoeXs);
        assert.ok(
          (toe - ankle) * sign >= 3,
          `${label} back shoe toe does not extend forward of the ankle`,
        );
        assert.ok(
          (ankle - heel) * sign <= 3,
          `${label} back shoe heel sticks out behind the ankle`,
        );
        assert.ok(
          (toe - heel) * sign >= 5,
          `${label} back shoe is too short to read as pointing with the walk`,
        );
      }
    }
  });
});
