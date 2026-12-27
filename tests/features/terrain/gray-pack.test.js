import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { centerOf, createPackWolf, createPilgrim } from '../../../src/features/terrain/actors.js';
import {
  GRAY_PACK_CAP,
  PACK_CAP,
  PACK_FOLLOW,
  SPRITE,
} from '../../../src/features/terrain/constants.js';
import { dist } from '../../../src/lib/geometry.js';
import {
  createTerrainState,
  getPublicState,
  resetMatch,
  startAttack,
  statusText,
  updateTerrain,
} from '../../../src/features/terrain/terrain.state.js';

function fillWolves(list, n, x, y) {
  for (let i = 0; i < n; i += 1) {
    list.push(createPackWolf(x, y, 'down'));
  }
}

function swingPlayer(state) {
  state.wolf.facing = 'right';
  startAttack(state);
}

function tick(state, seconds, step = 0.05) {
  const frames = Math.ceil(seconds / step);
  for (let i = 0; i < frames; i += 1) {
    updateTerrain(state, step);
  }
}

function waitUntil(state, predicate, seconds = 12) {
  const step = 0.05;
  const frames = Math.ceil(seconds / step);
  for (let i = 0; i < frames; i += 1) {
    updateTerrain(state, step);
    if (predicate(state)) return true;
  }
  return false;
}

function livingAtWolf(state) {
  const pilgrim = createPilgrim(state.wolf.x, state.wolf.y, 1, 'male');
  pilgrim.cooldown = 99;
  return pilgrim;
}

describe('gray pack conversion', () => {
  it('uses the same cap for the gray pack as the player pack', () => {
    assert.equal(PACK_CAP, 5);
    assert.equal(GRAY_PACK_CAP, PACK_CAP);
  });

  it('starts with an empty gray list and a pilgrim that is not joining gray', () => {
    const state = createTerrainState();
    assert.deepEqual(state.grays, []);
    assert.equal(state.pilgrims[0].joinsGray, false);
    assert.equal(getPublicState(state).grays.length, 0);
    assert.match(statusText(state), /Gray: 0/);
  });

  it('clears grays on reset', () => {
    const state = createTerrainState();
    state.grays.push(createPackWolf(1, 2, 'left'));
    resetMatch(state);
    assert.deepEqual(state.grays, []);
    assert.match(statusText(state), /Gray: 0/);
  });

  it('the first five converts join the player pack', () => {
    const state = createTerrainState();
    fillWolves(state.pack, 4, 8, 8);
    state.pilgrims = [livingAtWolf(state)];
    swingPlayer(state);
    assert.equal(
      waitUntil(state, () => state.pack.length === 5),
      true,
    );
    assert.equal(state.grays.length, 0);
  });

  it('the sixth convert joins the gray pack when the player pack is full', () => {
    const state = createTerrainState();
    fillWolves(state.pack, 5, 8, 8);
    state.pilgrims = [livingAtWolf(state)];
    swingPlayer(state);
    assert.equal(
      waitUntil(state, () => state.grays.length === 1),
      true,
    );
    assert.equal(state.pack.length, 5);
    assert.equal(state.grays[0].dead, false);
  });

  it('goes ghost then skeleton when both packs are full', () => {
    const state = createTerrainState();
    fillWolves(state.pack, 5, 8, 8);
    fillWolves(state.grays, 5, 8, 8);
    const pilgrim = livingAtWolf(state);
    state.pilgrims = [pilgrim];
    swingPlayer(state);
    assert.equal(
      waitUntil(state, () => pilgrim.phase === 'skeleton'),
      true,
    );
    assert.equal(state.pack.length, 5);
    assert.equal(state.grays.length, 5);
    assert.equal(pilgrim.joinsPack, false);
    assert.equal(pilgrim.joinsGray, false);
  });

  it('refills the player pack before the gray pack when a pack slot frees', () => {
    const state = createTerrainState();
    fillWolves(state.pack, 5, 8, 8);
    fillWolves(state.grays, 2, 8, 8);
    state.pack[0].dead = true;
    state.pilgrims = [livingAtWolf(state)];
    swingPlayer(state);
    const before = state.pack.length;
    assert.equal(
      waitUntil(state, () => state.pack.length === before + 1),
      true,
    );
    assert.equal(state.grays.length, 2);
  });

  it('fills a gray slot when the player pack is still full', () => {
    const state = createTerrainState();
    fillWolves(state.pack, 5, 8, 8);
    fillWolves(state.grays, 5, 200, 20);
    state.grays[0].dead = true;
    state.pilgrims = [livingAtWolf(state)];
    swingPlayer(state);
    const before = state.grays.length;
    assert.equal(
      waitUntil(state, () => state.grays.length === before + 1),
      true,
    );
    assert.equal(state.pack.filter((member) => !member.dead).length, 5);
    assert.equal(state.grays.filter((member) => !member.dead).length, 5);
  });

  it('reserves incoming pack and gray slots when two pilgrims drop in one swing', () => {
    const state = createTerrainState();
    fillWolves(state.pack, 4, 8, 8);
    const first = livingAtWolf(state);
    const second = livingAtWolf(state);
    state.pilgrims = [first, second];
    swingPlayer(state);
    tick(state, 0.4);
    assert.equal(first.phase, 'dying');
    assert.equal(second.phase, 'dying');
    assert.equal(first.joinsPack, true);
    assert.equal(first.joinsGray, false);
    assert.equal(second.joinsPack, false);
    assert.equal(second.joinsGray, true);
  });

  it('a female overflow convert still joins the gray list', () => {
    const state = createTerrainState();
    fillWolves(state.pack, 5, 8, 8);
    const pilgrim = createPilgrim(state.wolf.x, state.wolf.y, 1, 'female');
    pilgrim.cooldown = 99;
    state.pilgrims = [pilgrim];
    swingPlayer(state);
    assert.equal(
      waitUntil(state, () => state.grays.length === 1),
      true,
    );
    assert.equal(state.grays[0].variant, 'female');
  });
});

describe('gray pack combat', () => {
  it('player melee can kill a gray werewolf', () => {
    const state = createTerrainState();
    const gray = createPackWolf(state.wolf.x, state.wolf.y, 'left');
    state.grays.push(gray);
    state.pilgrims = [];
    swingPlayer(state);
    assert.equal(
      waitUntil(state, () => gray.dead),
      true,
    );
    assert.equal(state.wolf.dead, false);
  });

  it('a gray werewolf can melee-kill the player', () => {
    const state = createTerrainState();
    const gray = createPackWolf(state.wolf.x, state.wolf.y, 'right');
    state.grays.push(gray);
    state.pilgrims = [];
    assert.equal(
      waitUntil(state, () => state.wolf.dead, 8),
      true,
    );
    assert.equal(getPublicState(state).gameOver, true);
  });

  it('two living grays do not melee-kill each other', () => {
    const state = createTerrainState();
    const alpha = createPackWolf(state.wolf.x + 40, state.wolf.y + 40, 'right');
    const other = createPackWolf(alpha.x + 1, alpha.y, 'left');
    state.grays.push(alpha, other);
    state.pilgrims = [];
    alpha.attacking = true;
    alpha.anim = 'attack';
    alpha.frame = 0;
    alpha.frameTime = 0;
    tick(state, 0.8);
    assert.equal(alpha.dead, false);
    assert.equal(other.dead, false);
  });

  it('player pack members hunt a nearby gray', () => {
    const state = createTerrainState();
    const gray = createPackWolf(state.wolf.x + SPRITE * 0.2, state.wolf.y, 'left');
    const pack = createPackWolf(state.wolf.x, state.wolf.y, 'right');
    state.grays.push(gray);
    state.pack.push(pack);
    state.pilgrims = [];
    assert.equal(
      waitUntil(state, () => gray.dead, 8),
      true,
    );
  });
});

describe('gray pack follow', () => {
  it('a packed follower moves toward a slot around the oldest living gray', () => {
    const state = createTerrainState();
    const alpha = createPackWolf(state.wolf.x + 50, state.wolf.y + 50, 'down');
    const follower = createPackWolf(alpha.x, alpha.y + 28, 'down');
    state.grays.push(alpha, follower);
    state.pilgrims = [];
    const start = dist(centerOf(follower), centerOf(alpha));
    tick(state, 2);
    const gap = dist(centerOf(follower), centerOf(alpha));
    assert.ok(gap < start, `follower should close on the alpha, start ${start} gap ${gap}`);
    assert.ok(
      Math.abs(gap - PACK_FOLLOW) < 8,
      `follower should settle near follow distance, gap ${gap}`,
    );
  });
});
