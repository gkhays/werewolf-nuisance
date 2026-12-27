import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { centerOf } from '../../../src/features/terrain/actors.js';
import { hitsTrunk, treeCoversPlayer } from '../../../src/features/terrain/collision.js';
import {
  LOCK_RANGE,
  MAP_H,
  MAP_W,
  PATROL,
  SPRITE,
  TREES,
  VIEW_SPAN_Y,
} from '../../../src/features/terrain/constants.js';
import { dist } from '../../../src/lib/geometry.js';
import {
  createTerrainState,
  desiredPilgrimCount,
  handleKeyDown,
  resetMatch,
  setMatchPaused,
  startAttack,
  updateTerrain,
} from '../../../src/features/terrain/terrain.state.js';

function spawnKey(pilgrim) {
  return `${pilgrim.x},${pilgrim.y}`;
}

function assertWalkableSpawn(pilgrim) {
  assert.ok(pilgrim.x >= 0);
  assert.ok(pilgrim.y >= 0);
  assert.ok(pilgrim.x <= MAP_W - SPRITE);
  assert.ok(pilgrim.y <= MAP_H - SPRITE);
  assert.equal(hitsTrunk(pilgrim), false);
}

function startingCameraY(wolf) {
  const focusY = wolf.y + SPRITE / 2;
  return Math.max(0, Math.min(MAP_H - VIEW_SPAN_Y, focusY - VIEW_SPAN_Y / 2));
}

function assertSpawnInView(pilgrim, wolf) {
  const cameraY = startingCameraY(wolf);
  assert.ok(pilgrim.y >= cameraY);
  assert.ok(pilgrim.y + SPRITE <= cameraY + VIEW_SPAN_Y);
}

function assertSpawnUncovered(pilgrim) {
  assert.equal(
    TREES.some((tree) => treeCoversPlayer(pilgrim, tree)),
    false,
  );
}

function livingPilgrim(state) {
  return state.pilgrims.find((pilgrim) => pilgrim.phase === 'alive');
}

function killLivingPilgrimAndWaitForSpawn(state) {
  const pilgrim = livingPilgrim(state);
  state.wolf.x = pilgrim.x;
  state.wolf.y = pilgrim.y;
  state.wolf.facing = 'right';
  startAttack(state);
  for (let i = 0; i < 200; i++) {
    updateTerrain(state, 0.05);
    const spawned = livingPilgrim(state);
    if (spawned && spawned.spawnGrace > 0) return spawned;
  }
  return null;
}

describe('terrain state', () => {
  it('starts with one pilgrim and an empty pack', () => {
    const state = createTerrainState();
    assert.equal(state.pilgrims.length, 1);
    assert.equal(state.pack.length, 0);
    assert.equal(state.grays.length, 0);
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
    state.grays.push({ dead: false });
    state.bullets.push({ x: 1, y: 1 });
    resetMatch(state);
    assert.equal(state.pilgrimKills, 0);
    assert.equal(state.pack.length, 0);
    assert.equal(state.grays.length, 0);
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

  it('does not always start the opening pilgrim on the same patrol corner', () => {
    const spots = new Set();
    for (let i = 0; i < 24; i++) {
      spots.add(spawnKey(createTerrainState().pilgrims[0]));
    }
    assert.ok(spots.size > 1);
    assert.equal(
      [...spots].every((spot) => spot === `${PATROL[0].x},${PATROL[0].y}`),
      false,
    );
  });

  it('starts the opening pilgrim on a walkable spot away from the wolf', () => {
    for (let i = 0; i < 16; i++) {
      const state = createTerrainState();
      const pilgrim = state.pilgrims[0];
      assertWalkableSpawn(pilgrim);
      assert.ok(dist(centerOf(pilgrim), centerOf(state.wolf)) >= LOCK_RANGE);
    }
  });

  it('starts the opening pilgrim inside the starting camera view', () => {
    for (let i = 0; i < 24; i++) {
      const state = createTerrainState();
      assertSpawnInView(state.pilgrims[0], state.wolf);
    }
  });

  it('restarts the opening pilgrim inside the starting camera view', () => {
    const state = createTerrainState();
    for (let i = 0; i < 24; i++) {
      resetMatch(state);
      assertSpawnInView(state.pilgrims[0], state.wolf);
    }
  });

  it('starts the opening pilgrim where a tree canopy does not hide them', () => {
    for (let i = 0; i < 24; i++) {
      assertSpawnUncovered(createTerrainState().pilgrims[0]);
    }
  });

  it('restarts the opening pilgrim where a tree canopy does not hide them', () => {
    const state = createTerrainState();
    for (let i = 0; i < 24; i++) {
      resetMatch(state);
      assertSpawnUncovered(state.pilgrims[0]);
    }
  });

  it('does not always restart the opening pilgrim on the same patrol corner', () => {
    const state = createTerrainState();
    const spots = new Set();
    for (let i = 0; i < 24; i++) {
      resetMatch(state);
      spots.add(spawnKey(state.pilgrims[0]));
    }
    assert.ok(spots.size > 1);
  });

  it('spawns a replacement pilgrim on a walkable spot away from the fight', () => {
    const spots = new Set();
    for (let i = 0; i < 8; i++) {
      const state = createTerrainState();
      const spawned = killLivingPilgrimAndWaitForSpawn(state);
      assert.ok(spawned);
      assertWalkableSpawn(spawned);
      spots.add(spawnKey(spawned));
      const threats = [
        state.wolf,
        ...state.pack.filter((member) => !member.dead),
        ...state.grays.filter((member) => !member.dead),
      ];
      threats.forEach((threat) => {
        assert.ok(dist(centerOf(spawned), centerOf(threat)) >= LOCK_RANGE);
      });
    }
    assert.ok(spots.size > 1);
    assert.equal(
      [...spots].every((spot) => PATROL.some((corner) => `${corner.x},${corner.y}` === spot)),
      false,
    );
  });
});
