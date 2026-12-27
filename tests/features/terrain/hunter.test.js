import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createHunter,
  createPackWolf,
  createPilgrim,
} from '../../../src/features/terrain/actors.js';
import {
  HUNTER_HEALTH,
  HUNTER_KILLS,
  HUNTER_LOCK_RANGE,
  SPRITE,
  TREES,
} from '../../../src/features/terrain/constants.js';
import {
  createTerrainState,
  getPublicState,
  resetMatch,
  startAttack,
  statusText,
  updateTerrain,
} from '../../../src/features/terrain/terrain.state.js';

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

function swingPlayer(state) {
  state.wolf.facing = 'right';
  startAttack(state);
}

function placeHunter(state, x, y) {
  const hunter = createHunter(x, y, 'male');
  hunter.spawnGrace = 0;
  hunter.cooldown = 0;
  state.hunter = hunter;
  state.hunterSummoned = true;
  state.pilgrims = [];
  return hunter;
}

function finishPlayerSwing(state) {
  const hunter = state.hunter;
  state.wolf.dead = false;
  state.wolf.attacking = false;
  if (hunter) {
    hunter.x = state.wolf.x + SPRITE * 0.2;
    hunter.y = state.wolf.y;
    hunter.attacking = false;
    hunter.shooting = false;
  }
  swingPlayer(state);
  for (let i = 0; i < 40; i += 1) {
    if (hunter) {
      hunter.attacking = false;
      hunter.shooting = false;
      hunter.x = state.wolf.x + SPRITE * 0.2;
      hunter.y = state.wolf.y;
    }
    updateTerrain(state, 0.05);
    if (!state.wolf.attacking) break;
  }
  state.wolf.dead = false;
  state.wolf.attacking = false;
}

describe('great werewolf hunter', () => {
  it('createHunter starts alive with full health and the given variant', () => {
    const hunter = createHunter(10, 20, 'female');
    assert.equal(hunter.x, 10);
    assert.equal(hunter.y, 20);
    assert.equal(hunter.variant, 'female');
    assert.equal(hunter.health, HUNTER_HEALTH);
    assert.equal(hunter.dead, false);
  });

  it('starts with no hunter and hunterSummoned false', () => {
    const state = createTerrainState();
    assert.equal(state.hunter, null);
    assert.equal(state.hunterSummoned, false);
    assert.equal(getPublicState(state).hunter, null);
    assert.equal(getPublicState(state).hunterSummoned, false);
  });

  it('does not summon a hunter before 20 kills', () => {
    const state = createTerrainState();
    for (const kills of [0, 3, 10, 19]) {
      state.pilgrimKills = kills;
      updateTerrain(state, 0.05);
      assert.equal(state.hunter, null);
      assert.equal(state.hunterSummoned, false);
    }
  });

  it('summons one hunter when the 20th pilgrim falls and keeps hunt size 5', () => {
    const state = createTerrainState();
    state.pilgrimKills = HUNTER_KILLS - 1;
    state.pilgrims = [livingAtWolf(state)];
    swingPlayer(state);
    const summoned = waitUntil(state, (s) => s.hunterSummoned && s.hunter);
    assert.equal(summoned, true);
    assert.equal(state.pilgrimKills, 20);
    assert.equal(state.hunter.dead, false);
    assert.equal(state.hunter.health, HUNTER_HEALTH);
    assert.ok(state.hunter.variant === 'male' || state.hunter.variant === 'female');
    assert.equal(getPublicState(state).huntSize, 5);
    assert.equal(getPublicState(state).hunterSummoned, true);
  });

  it('clears the hunter and summoned flag on reset', () => {
    const state = createTerrainState();
    state.hunter = createHunter(8, 8, 'male');
    state.hunterSummoned = true;
    state.pilgrimKills = 20;
    resetMatch(state);
    assert.equal(state.hunter, null);
    assert.equal(state.hunterSummoned, false);
    assert.equal(state.pilgrimKills, 0);
    assert.equal(getPublicState(state).hunter, null);
  });

  it('takes three player melee hits to drop and flashes hurt after the first hit', () => {
    const state = createTerrainState();
    const hunter = placeHunter(state, state.wolf.x + SPRITE * 0.2, state.wolf.y);
    swingPlayer(state);
    const flashed = waitUntil(
      state,
      () => hunter.health === HUNTER_HEALTH - 1 && hunter.hurtTime > 0,
      2,
    );
    assert.equal(flashed, true);
    waitUntil(state, (s) => !s.wolf.attacking || s.wolf.dead, 2);
    assert.equal(hunter.health, HUNTER_HEALTH - 1);
    assert.equal(hunter.dead, false);
    hunter.x = state.wolf.x + SPRITE * 0.2;
    hunter.y = state.wolf.y;
    finishPlayerSwing(state);
    assert.equal(hunter.health, HUNTER_HEALTH - 2);
    assert.equal(hunter.dead, false);
    hunter.x = state.wolf.x + SPRITE * 0.2;
    hunter.y = state.wolf.y;
    finishPlayerSwing(state);
    assert.equal(hunter.health, 0);
    assert.equal(hunter.dead, true);
  });

  it('lets a pack wolf and a gray wolf wound the hunter', () => {
    const packState = createTerrainState();
    const packHunter = placeHunter(packState, packState.wolf.x + 40, packState.wolf.y);
    packState.pack.push(createPackWolf(packHunter.x, packHunter.y, 'right'));
    packState.wolf.x = 8;
    packState.wolf.y = 8;
    assert.equal(
      waitUntil(packState, () => packHunter.health < HUNTER_HEALTH, 8),
      true,
    );

    const grayState = createTerrainState();
    const grayHunter = placeHunter(grayState, grayState.wolf.x + 40, grayState.wolf.y);
    grayState.grays.push(createPackWolf(grayHunter.x, grayHunter.y, 'right'));
    grayState.wolf.x = 8;
    grayState.wolf.y = 8;
    assert.equal(
      waitUntil(grayState, () => grayHunter.health < HUNTER_HEALTH, 8),
      true,
    );
  });

  it('hunter melee can kill the player, a pack wolf, and a gray wolf', () => {
    const playerState = createTerrainState();
    placeHunter(playerState, playerState.wolf.x, playerState.wolf.y);
    assert.equal(
      waitUntil(playerState, (s) => s.wolf.dead, 8),
      true,
    );
    assert.equal(getPublicState(playerState).gameOver, true);

    const packState = createTerrainState();
    const packWolf = createPackWolf(packState.wolf.x + 40, packState.wolf.y, 'left');
    packState.pack.push(packWolf);
    placeHunter(packState, packWolf.x, packWolf.y);
    packState.wolf.x = 8;
    packState.wolf.y = 8;
    assert.equal(
      waitUntil(packState, () => packWolf.dead, 8),
      true,
    );

    const grayState = createTerrainState();
    const gray = createPackWolf(grayState.wolf.x + 40, grayState.wolf.y, 'left');
    grayState.grays.push(gray);
    placeHunter(grayState, gray.x, gray.y);
    grayState.wolf.x = 8;
    grayState.wolf.y = 8;
    assert.equal(
      waitUntil(grayState, () => gray.dead, 8),
      true,
    );
  });

  it('hunter silver can kill a werewolf at lock range', () => {
    const state = createTerrainState();
    const hunter = placeHunter(state, state.wolf.x + HUNTER_LOCK_RANGE - 4, state.wolf.y);
    hunter.cooldown = 0;
    assert.equal(
      waitUntil(state, (s) => s.wolf.dead || s.bullets.some((b) => b.from === 'hunter'), 8),
      true,
    );
    assert.equal(
      waitUntil(state, (s) => s.wolf.dead, 8),
      true,
    );
  });

  it('trees block hunter sight and silver shots', () => {
    const tree = TREES[0];
    const state = createTerrainState();
    state.wolf.x = tree.x - SPRITE;
    state.wolf.y = tree.y + 8;
    const hunter = placeHunter(state, tree.x + 18, tree.y + 8);
    hunter.cooldown = 0;
    ticklessWait(state, 2);
    assert.equal(state.wolf.dead, false);
    assert.equal(
      state.bullets.some((bullet) => bullet.from === 'hunter'),
      false,
    );
  });

  it('shows hunter health in status and public state', () => {
    const state = createTerrainState();
    assert.doesNotMatch(statusText(state), /Hunter:/);
    const hunter = placeHunter(state, 20, 20);
    hunter.health = 2;
    assert.match(statusText(state), /Hunter: 2/);
    assert.equal(getPublicState(state).hunter.health, 2);
    hunter.health = 0;
    hunter.dead = true;
    assert.match(statusText(state), /Hunter: down/);
    assert.equal(getPublicState(state).hunter.dead, true);
  });

  it('keeps a dead hunter down and does not summon another', () => {
    const state = createTerrainState();
    const hunter = placeHunter(state, 20, 20);
    hunter.health = 0;
    hunter.dead = true;
    hunter.anim = 'death';
    hunter.frame = 3;
    state.pilgrimKills = 24;
    state.pilgrims = [livingAtWolf(state)];
    swingPlayer(state);
    waitUntil(state, (s) => s.pilgrimKills >= 25, 4);
    assert.equal(state.hunter, hunter);
    assert.equal(state.hunter.dead, true);
    assert.equal(state.hunterSummoned, true);
  });
});

function ticklessWait(state, seconds) {
  const step = 0.05;
  const frames = Math.ceil(seconds / step);
  for (let i = 0; i < frames; i += 1) {
    updateTerrain(state, step);
  }
}
