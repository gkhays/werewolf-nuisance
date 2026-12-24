import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createWolf } from '../../../src/features/terrain/actors.js';
import { hasLineOfSight, hitsTrunk, treeTrunk } from '../../../src/features/terrain/collision.js';
import { TREES } from '../../../src/features/terrain/constants.js';

describe('terrain collision', () => {
  it('treats the spawn point as walkable', () => {
    const wolf = createWolf();
    assert.equal(hitsTrunk(wolf), false);
  });

  it('blocks an actor standing in a tree trunk', () => {
    const tree = TREES[0];
    const trunk = treeTrunk(tree);
    const wolf = createWolf();
    wolf.x = trunk.x;
    wolf.y = trunk.y;
    assert.equal(hitsTrunk(wolf), true);
  });

  it('reports blocked line of sight through a canopy', () => {
    const tree = TREES[0];
    const from = { x: tree.x, y: tree.y };
    const to = { x: tree.x + 20, y: tree.y + 20 };
    assert.equal(hasLineOfSight(from, to), false);
  });
});
