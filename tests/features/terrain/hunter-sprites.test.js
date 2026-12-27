import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ASSET_PATHS } from '../../../src/features/terrain/constants.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const DIRECTIONS = ['down', 'up', 'left', 'right'];
const FRAME_NAMES = DIRECTIONS.flatMap((direction) => [
  ...[0, 1].map((i) => `idle-${direction}-${i}.png`),
  ...[0, 1, 2, 3].map((i) => `walk-${direction}-${i}.png`),
  ...[0, 1, 2, 3].map((i) => `attack-${direction}-${i}.png`),
  ...[0, 1, 2, 3].map((i) => `shoot-${direction}-${i}.png`),
  ...[0, 1].map((i) => `hurt-${direction}-${i}.png`),
  ...[0, 1, 2, 3].map((i) => `death-${direction}-${i}.png`),
]);

function pngSize(path) {
  const buf = readFileSync(path);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe('hunter sprites', () => {
  it('includes male and female hunter frames at 64x64', () => {
    for (const folder of ['assets/hunter', 'assets/hunter-female']) {
      for (const name of FRAME_NAMES) {
        const path = join(ROOT, folder, name);
        assert.equal(existsSync(path), true, `missing ${folder}/${name}`);
        assert.deepEqual(pngSize(path), { width: 64, height: 64 });
      }
    }
  });

  it('packs hunter sheets for idle, walk, attack, and shoot', () => {
    assert.equal(ASSET_PATHS.hunter, './assets/hunter/hunter-sheet.png');
    assert.equal(ASSET_PATHS.hunterFemale, './assets/hunter-female/hunter-female-sheet.png');
    assert.deepEqual(pngSize(join(ROOT, 'assets/hunter/hunter-sheet.png')), {
      width: 896,
      height: 256,
    });
    assert.deepEqual(pngSize(join(ROOT, 'assets/hunter-female/hunter-female-sheet.png')), {
      width: 896,
      height: 256,
    });
    assert.deepEqual(pngSize(join(ROOT, 'assets/hunter/hunter-death-sheet.png')), {
      width: 256,
      height: 256,
    });
    assert.deepEqual(pngSize(join(ROOT, 'assets/hunter-female/hunter-female-death-sheet.png')), {
      width: 256,
      height: 256,
    });
  });
});
