import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createPilgrim,
  randomPilgrimVariant,
} from '../../../src/features/terrain/actors.js';
import { createTerrainState } from '../../../src/features/terrain/terrain.state.js';

describe('pilgrim variants', () => {
  it('createPilgrim stores the variant', () => {
    const pilgrim = createPilgrim(1, 2, 0, 'female');
    assert.equal(pilgrim.variant, 'female');
  });

  it('randomPilgrimVariant returns both male and female', () => {
    const seen = new Set();
    for (let i = 0; i < 200; i += 1) {
      seen.add(randomPilgrimVariant());
    }
    assert.equal(seen.has('male'), true);
    assert.equal(seen.has('female'), true);
  });

  it('opening pilgrim has a valid variant', () => {
    const variant = createTerrainState().pilgrims[0].variant;
    assert.ok(variant === 'male' || variant === 'female');
  });
});