import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { existsSync, readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, it } from 'node:test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const DIRECTIONS = ['down', 'up', 'left', 'right'];
const FRAME_NAMES = DIRECTIONS.flatMap((direction) => [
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

function furStats(pixels, width, height) {
  let satSum = 0;
  let coolSum = 0;
  let count = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      const a = pixels[i + 3];
      if (a === 0) continue;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum <= 28 || lum >= 168) continue;
      satSum += Math.max(r, g, b) - Math.min(r, g, b);
      coolSum += b - r;
      count += 1;
    }
  }
  assert.ok(count > 0, 'expected fur pixels');
  return { sat: satSum / count, cool: coolSum / count };
}

describe('gray werewolf sprites', () => {
  it('includes every brown werewolf animation frame at 64x64', () => {
    assert.equal(FRAME_NAMES.length, 56);
    for (const name of FRAME_NAMES) {
      const brownPath = join(ROOT, 'assets/werewolf', name);
      const grayPath = join(ROOT, 'assets/werewolf-gray', name);
      assert.equal(existsSync(brownPath), true, `missing brown ${name}`);
      assert.equal(existsSync(grayPath), true, `missing gray ${name}`);
      const gray = decodePngRgba(grayPath);
      assert.equal(gray.width, 64);
      assert.equal(gray.height, 64);
    }
  });

  it('keeps the brown werewolf silhouette on every gray frame', () => {
    for (const name of FRAME_NAMES) {
      const brown = decodePngRgba(join(ROOT, 'assets/werewolf', name));
      const gray = decodePngRgba(join(ROOT, 'assets/werewolf-gray', name));
      for (let i = 3; i < brown.pixels.length; i += 4) {
        assert.equal(gray.pixels[i], brown.pixels[i], `${name} alpha mismatch`);
      }
    }
  });

  it('recolors fur to a cooler, less saturated gray', () => {
    const brown = decodePngRgba(join(ROOT, 'assets/werewolf/idle-down-0.png'));
    const gray = decodePngRgba(join(ROOT, 'assets/werewolf-gray/idle-down-0.png'));
    const brownFur = furStats(brown.pixels, brown.width, brown.height);
    const grayFur = furStats(gray.pixels, gray.width, gray.height);
    assert.ok(brownFur.sat > 60, `brown fur should stay warm, sat ${brownFur.sat.toFixed(1)}`);
    assert.ok(grayFur.sat < 30, `gray fur should be muted, sat ${grayFur.sat.toFixed(1)}`);
    assert.ok(grayFur.cool > 4, `gray fur should read cool, b-r ${grayFur.cool.toFixed(1)}`);
  });

  it('packs gray sheets to the same layout as the brown werewolf', () => {
    assert.deepEqual(pngSize(join(ROOT, 'assets/werewolf-gray/werewolf-gray-sheet.png')), {
      width: 640,
      height: 256,
    });
    assert.deepEqual(pngSize(join(ROOT, 'assets/werewolf-gray/werewolf-gray-death-sheet.png')), {
      width: 256,
      height: 256,
    });
    assert.equal(
      existsSync(join(ROOT, 'assets/werewolf-gray/werewolf-gray-sheet-preview.png')),
      true,
    );
    assert.equal(
      existsSync(join(ROOT, 'assets/werewolf-gray/werewolf-gray-death-sheet-preview.png')),
      true,
    );
  });
});
