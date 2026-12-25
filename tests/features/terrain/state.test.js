import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createTerrainState,
  desiredPilgrimCount,
  handleKeyDown,
  resetMatch,
  setMatchPaused,
  startAttack,
  updateTerrain,
} from '../../../src/features/terrain/terrain.state.js';

describe('terrain state', () => {
  it('starts with one pilgrim and an empty pack', () => {
    const state = createTerrainState();
    assert.equal(state.pilgrims.length, 1);
    assert.equal(state.pack.length, 0);
    assert.equal(desiredPilgrimCount(state), 1);
  });

  it('faces the last movement key and starts an attack', () => {
    const state = createTerrainState();
    handleKeyDown(state, 'd');
    assert.equal(state.wolf.facing, 'right');
    startAttack(state);
    assert.equal(state.wolf.attacking, true);
    assert.equal(state.wolf.anim, 'attack');
  });

  it('resets kills, pack, and bullets', () => {
    const state = createTerrainState();
    state.pilgrimKills = 10;
    state.pack.push({ dead: false });
    state.bullets.push({ x: 1, y: 1 });
    resetMatch(state);
    assert.equal(state.pilgrimKills, 0);
    assert.equal(state.pack.length, 0);
    assert.equal(state.bullets.length, 0);
    assert.equal(desiredPilgrimCount(state), 1);
  });

  it('starts unpaused', () => {
    const state = createTerrainState();
    assert.equal(state.paused, false);
  });

  it('does not move the wolf while the match is paused', () => {
    const state = createTerrainState();
    handleKeyDown(state, 'd');
    setMatchPaused(state, true);
    const x = state.wolf.x;
    updateTerrain(state, 0.05);
    assert.equal(state.wolf.x, x);
    assert.equal(state.paused, true);
  });

  it('clears pause when the match resets', () => {
    const state = createTerrainState();
    setMatchPaused(state, true);
    resetMatch(state);
    assert.equal(state.paused, false);
  });
});
