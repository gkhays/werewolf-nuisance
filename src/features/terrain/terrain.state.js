import { dist, facingToward } from '../../lib/geometry.js';
import {
  centerOf,
  createHunter,
  createPackWolf,
  createPilgrim,
  createWolf,
  randomPilgrimVariant,
  setAnim,
} from './actors.js';
import {
  bulletHitsTree,
  hasLineOfSight,
  hitsTrunk,
  resolveMove,
  treeCoversPlayer,
  tryStep,
} from './collision.js';
import {
  ALARM_KILLS,
  ALARM_PILGRIMS,
  ATTACK_FPS,
  BULLET_HIT_RADIUS,
  BULLET_SPEED,
  DEATH_FPS,
  GHOST_DURATION,
  GHOST_FPS,
  GRAY_PACK_CAP,
  HUNTER_AIM_TIME,
  HUNTER_BULLET_SPEED,
  HUNTER_HURT_TIME,
  HUNTER_KILLS,
  HUNTER_LOCK_RANGE,
  HUNTER_SPEED,
  IDLE_FPS,
  KEY_DIR,
  LOCK_RANGE,
  MAP_H,
  MAP_W,
  MELEE_FACING_SLACK,
  MELEE_RANGE,
  PACK_CAP,
  PACK_FOLLOW,
  PACK_HUNT_RANGE,
  PACK_SPACE,
  PACK_SPEED,
  PATROL,
  PILGRIM_SPEED,
  SHOOT_FPS,
  SPAWN_DELAY,
  SPAWN_GRACE,
  SPEED,
  SPRITE,
  STARTING_PILGRIMS,
  SUSPICION_KILLS,
  SUSPICIOUS_PILGRIMS,
  TRANSFORM_FPS,
  TREES,
  VIEW_SPAN_Y,
  WALK_FPS,
} from './constants.js';

export function createTerrainState() {
  const state = {
    wolf: createWolf(),
    pilgrims: [],
    pack: [],
    grays: [],
    hunter: null,
    hunterSummoned: false,
    bullets: [],
    pendingSpawns: [],
    camera: { x: 0, y: 0 },
    renderScale: 1,
    pilgrimKills: 0,
    lastTime: 0,
    paused: false,
  };
  state.pilgrims = [createOpeningPilgrim(state)];
  return state;
}

export function resetMatch(state) {
  Object.assign(state.wolf, createWolf());
  state.pack = [];
  state.grays = [];
  state.hunter = null;
  state.hunterSummoned = false;
  state.bullets.length = 0;
  state.pendingSpawns.length = 0;
  state.pilgrimKills = 0;
  state.lastTime = 0;
  state.paused = false;
  state.pilgrims = [createOpeningPilgrim(state)];
}

export function setMatchPaused(state, paused) {
  state.paused = !!paused;
}

function currentFacingFromKeys(wolf) {
  for (let i = wolf.dirStack.length - 1; i >= 0; i--) {
    const dir = KEY_DIR[wolf.dirStack[i]];
    if (dir) return dir;
  }
  return wolf.facing;
}

function movementVector(wolf) {
  let dx = 0;
  let dy = 0;
  if (wolf.keys.has('a')) dx -= 1;
  if (wolf.keys.has('d')) dx += 1;
  if (wolf.keys.has('w')) dy -= 1;
  if (wolf.keys.has('s')) dy += 1;
  if (dx !== 0 && dy !== 0) {
    const inv = Math.SQRT1_2;
    dx *= inv;
    dy *= inv;
  }
  return { dx, dy };
}

function livingOf(list) {
  return list.filter((member) => !member.dead);
}

function livingPack(state) {
  return livingOf(state.pack);
}

function livingGrays(state) {
  return livingOf(state.grays);
}

function playerFaction(state) {
  const wolves = [];
  if (!state.wolf.dead) wolves.push(state.wolf);
  livingPack(state).forEach((member) => wolves.push(member));
  return wolves;
}

function livingWolves(state) {
  return [...playerFaction(state), ...livingGrays(state)];
}

function isPlayerFaction(state, actor) {
  return actor === state.wolf || state.pack.includes(actor);
}

function isGray(state, actor) {
  return state.grays.includes(actor);
}

function grayIsPacked(state) {
  return livingGrays(state).length >= 2;
}

function grayAlpha(state) {
  return livingGrays(state)[0] || null;
}

function livingPilgrims(state) {
  return state.pilgrims.filter((pilgrim) => pilgrim.phase === 'alive');
}

function livingHunter(state) {
  return state.hunter && !state.hunter.dead ? state.hunter : null;
}

function nearestWolf(state, from) {
  let best = null;
  let bestDist = Infinity;
  livingWolves(state).forEach((candidate) => {
    if (!hasLineOfSight(centerOf(from), centerOf(candidate))) return;
    const d = dist(centerOf(from), centerOf(candidate));
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  });
  return best;
}

export function startAttack(state) {
  const { wolf } = state;
  if (wolf.attacking || wolf.dead) return;
  wolf.attacking = true;
  wolf.struckHunter = false;
  wolf.facing = currentFacingFromKeys(wolf);
  setAnim(wolf, 'attack');
}

function startPackAttack(member, prey) {
  if (member.attacking || member.dead) return;
  member.attacking = true;
  member.struckHunter = false;
  member.facing = facingToward(centerOf(member), centerOf(prey));
  setAnim(member, 'attack');
}

function startDeath(actor) {
  actor.dead = true;
  actor.attacking = false;
  actor.shooting = false;
  setAnim(actor, 'death');
}

export function desiredPilgrimCount(state) {
  if (state.pilgrimKills >= ALARM_KILLS) return ALARM_PILGRIMS;
  if (state.pilgrimKills >= SUSPICION_KILLS) return SUSPICIOUS_PILGRIMS;
  return STARTING_PILGRIMS;
}

function accountedPilgrims(state) {
  const active = state.pilgrims.filter(
    (pilgrim) =>
      pilgrim.phase === 'alive' ||
      pilgrim.phase === 'dying' ||
      pilgrim.phase === 'transform' ||
      pilgrim.phase === 'ghost',
  ).length;
  return active + state.pendingSpawns.length;
}

function queueReplacementSpawns(state) {
  const missing = desiredPilgrimCount(state) - accountedPilgrims(state);
  for (let i = 0; i < missing; i++) {
    state.pendingSpawns.push(SPAWN_DELAY);
  }
}

const SPAWN_SAMPLES = 32;

function cameraYForWolf(wolf) {
  const focusY = wolf.y + SPRITE / 2;
  return Math.max(0, Math.min(MAP_H - VIEW_SPAN_Y, focusY - VIEW_SPAN_Y / 2));
}

function isInViewSpawn(state, y) {
  const cameraY = cameraYForWolf(state.wolf);
  return y >= cameraY && y + SPRITE <= cameraY + VIEW_SPAN_Y;
}

function isWalkableSpawn(x, y) {
  return x >= 0 && y >= 0 && x <= MAP_W - SPRITE && y <= MAP_H - SPRITE && !hitsTrunk({ x, y });
}

function isUncoveredSpawn(x, y) {
  return !TREES.some((tree) => treeCoversPlayer({ x, y, dead: false }, tree));
}

function nearestThreatDistance(state, x, y) {
  const point = { x: x + SPRITE / 2, y: y + SPRITE / 2 };
  let nearest = Infinity;
  if (!state.wolf.dead) nearest = Math.min(nearest, dist(centerOf(state.wolf), point));
  livingPack(state).forEach((member) => {
    nearest = Math.min(nearest, dist(centerOf(member), point));
  });
  livingGrays(state).forEach((member) => {
    nearest = Math.min(nearest, dist(centerOf(member), point));
  });
  livingPilgrims(state).forEach((pilgrim) => {
    nearest = Math.min(nearest, dist(centerOf(pilgrim), point));
  });
  const hunter = livingHunter(state);
  if (hunter) nearest = Math.min(nearest, dist(centerOf(hunter), point));
  return nearest;
}

function nearestWaypoint(x, y) {
  let best = 0;
  let bestDist = Infinity;
  PATROL.forEach((spot, index) => {
    const gap = Math.hypot(spot.x - x, spot.y - y);
    if (gap < bestDist) {
      bestDist = gap;
      best = index;
    }
  });
  return best;
}

function considerSpawnCandidate(state, x, y, bag) {
  if (!isWalkableSpawn(x, y) || !isInViewSpawn(state, y) || !isUncoveredSpawn(x, y)) return;
  const score = nearestThreatDistance(state, x, y);
  if (score > bag.farthestScore) {
    bag.farthestScore = score;
    bag.farthest = { x, y };
  }
  if (score >= LOCK_RANGE) bag.candidates.push({ x, y });
}

function pickSpawnSpot(state) {
  const bag = { candidates: [], farthest: null, farthestScore: -1 };
  const cameraY = cameraYForWolf(state.wolf);
  const minY = cameraY;
  const maxY = Math.min(MAP_H - SPRITE, cameraY + VIEW_SPAN_Y - SPRITE);
  for (let i = 0; i < SPAWN_SAMPLES; i++) {
    considerSpawnCandidate(
      state,
      Math.random() * (MAP_W - SPRITE),
      minY + Math.random() * (maxY - minY),
      bag,
    );
  }
  if (!bag.farthest) {
    PATROL.forEach((spot) => considerSpawnCandidate(state, spot.x, spot.y, bag));
  }
  const pool = bag.candidates.length ? bag.candidates : bag.farthest ? [bag.farthest] : [PATROL[0]];
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return { x: chosen.x, y: chosen.y, waypoint: nearestWaypoint(chosen.x, chosen.y) };
}

function createOpeningPilgrim(state) {
  const spot = pickSpawnSpot(state);
  return createPilgrim(spot.x, spot.y, spot.waypoint, randomPilgrimVariant());
}

function spawnReplacementPilgrim(state) {
  if (livingPilgrims(state).length >= desiredPilgrimCount(state)) return;
  const spot = pickSpawnSpot(state);
  const spawned = createPilgrim(spot.x, spot.y, spot.waypoint, randomPilgrimVariant());
  spawned.spawnGrace = SPAWN_GRACE;
  state.pilgrims.push(spawned);
}

function incomingConverts(state, flag) {
  return state.pilgrims.filter(
    (pilgrim) => pilgrim[flag] && (pilgrim.phase === 'dying' || pilgrim.phase === 'transform'),
  ).length;
}

function packSlotsUsed(state) {
  return livingPack(state).length + incomingConverts(state, 'joinsPack');
}

function graySlotsUsed(state) {
  return livingGrays(state).length + incomingConverts(state, 'joinsGray');
}

function hitPilgrim(state, pilgrim) {
  if (pilgrim.phase !== 'alive' || pilgrim.spawnGrace > 0) return;
  if (packSlotsUsed(state) < PACK_CAP) {
    pilgrim.joinsPack = true;
  } else if (graySlotsUsed(state) < GRAY_PACK_CAP) {
    pilgrim.joinsGray = true;
  }
  pilgrim.phase = 'dying';
  state.pilgrimKills += 1;
  startDeath(pilgrim);
  maybeSummonHunter(state);
}

function maybeSummonHunter(state) {
  if (state.hunterSummoned || state.pilgrimKills < HUNTER_KILLS) return;
  const spot = pickSpawnSpot(state);
  const hunter = createHunter(spot.x, spot.y, randomPilgrimVariant());
  hunter.waypoint = spot.waypoint;
  hunter.spawnGrace = SPAWN_GRACE;
  state.hunter = hunter;
  state.hunterSummoned = true;
}

function meleeInWindow(attacker, victim) {
  if (attacker.dead || victim.dead) return false;
  if (attacker.anim !== 'attack' || attacker.frame < 1 || attacker.frame > 2) return false;
  const a = centerOf(attacker);
  const v = centerOf(victim);
  if (dist(a, v) > MELEE_RANGE) return false;
  if (attacker.facing === 'left' && v.x > a.x + MELEE_FACING_SLACK) return false;
  if (attacker.facing === 'right' && v.x < a.x - MELEE_FACING_SLACK) return false;
  if (attacker.facing === 'up' && v.y > a.y + MELEE_FACING_SLACK) return false;
  if (attacker.facing === 'down' && v.y < a.y - MELEE_FACING_SLACK) return false;
  return true;
}

function canMeleeVictim(state, attacker, victim) {
  if (victim === attacker) return false;
  if (state.hunter && victim === state.hunter) {
    return !victim.dead && victim.spawnGrace <= 0 && attacker !== state.hunter;
  }
  if (attacker === state.hunter) {
    return livingWolves(state).includes(victim);
  }
  if (state.pilgrims.includes(victim)) {
    return victim.phase === 'alive' && victim.spawnGrace <= 0;
  }
  if (isPlayerFaction(state, attacker)) {
    return isGray(state, victim) && !victim.dead;
  }
  if (isGray(state, attacker)) {
    if (isPlayerFaction(state, victim) && !victim.dead) return true;
    return isGray(state, victim) && !victim.dead && !grayIsPacked(state);
  }
  return false;
}

function hitHunter(state, hunter) {
  if (!hunter || hunter.dead || hunter.spawnGrace > 0) return;
  hunter.health -= 1;
  hunter.hurtTime = HUNTER_HURT_TIME;
  hunter.attacking = false;
  hunter.shooting = false;
  if (hunter.health <= 0) {
    hunter.health = 0;
    startDeath(hunter);
    return;
  }
  setAnim(hunter, 'hurt');
}

function tryMeleeHits(state, attacker) {
  if (attacker !== state.hunter) {
    livingPilgrims(state).forEach((pilgrim) => {
      if (canMeleeVictim(state, attacker, pilgrim) && meleeInWindow(attacker, pilgrim)) {
        hitPilgrim(state, pilgrim);
      }
    });
  }
  const hunter = livingHunter(state);
  if (
    hunter &&
    !attacker.struckHunter &&
    canMeleeVictim(state, attacker, hunter) &&
    meleeInWindow(attacker, hunter)
  ) {
    attacker.struckHunter = true;
    hitHunter(state, hunter);
  }
  livingWolves(state).forEach((victim) => {
    if (canMeleeVictim(state, attacker, victim) && meleeInWindow(attacker, victim)) {
      startDeath(victim);
    }
  });
}

function spawnBullet(state, shooter, target, speed = BULLET_SPEED, from = 'pilgrim') {
  const origin = centerOf(shooter);
  const to = centerOf(target);
  const dx = to.x - origin.x;
  const dy = to.y - origin.y;
  const len = Math.hypot(dx, dy) || 1;
  state.bullets.push({
    x: origin.x,
    y: origin.y,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    from,
  });
}

function bulletHitWolf(state, bullet) {
  return (
    livingWolves(state).find((candidate) => {
      const c = centerOf(candidate);
      return Math.hypot(bullet.x - c.x, bullet.y - c.y) < BULLET_HIT_RADIUS;
    }) || null
  );
}

function advanceDeath(actor, dt) {
  actor.frameTime += dt;
  const step = 1 / DEATH_FPS;
  while (actor.frameTime >= step && actor.frame < 3) {
    actor.frameTime -= step;
    actor.frame += 1;
  }
  return actor.frame >= 3;
}

function steerPilgrim(pilgrim, tx, ty, dt, speed = PILGRIM_SPEED) {
  const dx = tx - pilgrim.x;
  const dy = ty - pilgrim.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.001) return 0;
  const step = Math.min(len, speed * dt);
  const dirX = dx / len;
  const dirY = dy / len;
  const startX = pilgrim.x;
  const startY = pilgrim.y;
  const moved = tryStep(pilgrim, pilgrim.x + dirX * step, pilgrim.y + dirY * step);
  const progress = (pilgrim.x - startX) * dirX + (pilgrim.y - startY) * dirY;
  if (progress >= step * 0.45) {
    pilgrim.detour = 0;
    return moved;
  }
  pilgrim.x = startX;
  pilgrim.y = startY;

  const side = pilgrim.detour || 1;
  const perpX = -dirY;
  const perpY = dirX;
  const attempts = [
    [perpX * side, perpY * side, side],
    [-perpX * side, -perpY * side, -side],
    [dirX + perpX * side, dirY + perpY * side, side],
    [dirX - perpX * side, dirY - perpY * side, -side],
  ];
  for (const [ax, ay, nextSide] of attempts) {
    const mag = Math.hypot(ax, ay) || 1;
    const stepped = tryStep(pilgrim, pilgrim.x + (ax / mag) * step, pilgrim.y + (ay / mag) * step);
    if (stepped > 0.01) {
      pilgrim.detour = nextSide;
      return stepped;
    }
  }
  return 0;
}

function updateWolf(state, dt) {
  const { wolf } = state;
  if (wolf.dead) {
    advanceDeath(wolf, dt);
    return;
  }

  if (wolf.attacking) {
    wolf.frameTime += dt;
    const step = 1 / ATTACK_FPS;
    while (wolf.frameTime >= step) {
      wolf.frameTime -= step;
      wolf.frame += 1;
      tryMeleeHits(state, wolf);
      if (wolf.frame >= 4) {
        wolf.attacking = false;
        wolf.struckHunter = false;
        wolf.frame = 0;
        wolf.frameTime = 0;
        break;
      }
    }
    return;
  }

  const { dx, dy } = movementVector(wolf);
  if (dx !== 0 || dy !== 0) {
    wolf.facing = currentFacingFromKeys(wolf);
    const prevX = wolf.x;
    const prevY = wolf.y;
    wolf.x += dx * SPEED * dt;
    wolf.y += dy * SPEED * dt;
    resolveMove(wolf, prevX, prevY);
    setAnim(wolf, 'walk');
  } else {
    setAnim(wolf, 'idle');
  }

  wolf.frameTime += dt;
  const step = 1 / (wolf.anim === 'idle' ? IDLE_FPS : WALK_FPS);
  const length = wolf.anim === 'idle' ? 2 : 4;
  while (wolf.frameTime >= step) {
    wolf.frameTime -= step;
    wolf.frame = (wolf.frame + 1) % length;
  }
}

function followSlot(alpha, followers, member) {
  const living = followers.filter((entry) => !entry.dead);
  const index = Math.max(0, living.indexOf(member));
  const count = Math.max(1, living.length);
  const angle = -Math.PI / 2 + (index / count) * Math.PI * 2;
  const c = centerOf(alpha);
  return {
    x: c.x + Math.cos(angle) * PACK_FOLLOW,
    y: c.y + Math.sin(angle) * PACK_FOLLOW,
  };
}

function separateGroup(wolves, pinned) {
  for (let i = 0; i < wolves.length; i++) {
    for (let j = i + 1; j < wolves.length; j++) {
      const a = wolves[i];
      const b = wolves[j];
      const ca = centerOf(a);
      const cb = centerOf(b);
      let dx = cb.x - ca.x;
      let dy = cb.y - ca.y;
      let gap = Math.hypot(dx, dy);
      if (gap >= PACK_SPACE) continue;
      if (gap < 0.001) {
        dx = 1;
        dy = (j - i) * 0.35;
        gap = Math.hypot(dx, dy);
      }
      const aPinned = a === pinned;
      const bPinned = b === pinned;
      const push = (PACK_SPACE - gap) / (aPinned || bPinned ? 1 : 2);
      const nx = dx / gap;
      const ny = dy / gap;
      if (!aPinned) {
        const prevX = a.x;
        const prevY = a.y;
        a.x -= nx * push;
        a.y -= ny * push;
        resolveMove(a, prevX, prevY);
        const moved = Math.hypot(a.x - prevX, a.y - prevY);
        if (moved > 0.01 && a.anim !== 'attack' && a.anim !== 'death') setAnim(a, 'walk');
      }
      if (!bPinned) {
        const prevX = b.x;
        const prevY = b.y;
        b.x += nx * push;
        b.y += ny * push;
        resolveMove(b, prevX, prevY);
        const moved = Math.hypot(b.x - prevX, b.y - prevY);
        if (moved > 0.01 && b.anim !== 'attack' && b.anim !== 'death') setAnim(b, 'walk');
      }
    }
  }
}

function separatePack(state) {
  separateGroup(playerFaction(state), state.wolf);
  const alpha = grayAlpha(state);
  if (alpha) separateGroup(livingGrays(state), alpha);
}

function moveToward(actor, target, speed, dt) {
  const from = centerOf(actor);
  const to = target.x !== undefined && target.facing === undefined ? target : centerOf(target);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return 0;
  const prevX = actor.x;
  const prevY = actor.y;
  actor.x += (dx / len) * speed * dt;
  actor.y += (dy / len) * speed * dt;
  resolveMove(actor, prevX, prevY);
  const moved = Math.hypot(actor.x - prevX, actor.y - prevY);
  if (moved > 0.01) {
    actor.facing = facingToward(from, to);
    setAnim(actor, 'walk');
  }
  return moved;
}

function nearestVisible(from, candidates) {
  let best = null;
  let bestDist = Infinity;
  candidates.forEach((candidate) => {
    if (!hasLineOfSight(centerOf(from), centerOf(candidate))) return;
    const d = dist(centerOf(from), centerOf(candidate));
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  });
  return best;
}

function hostilesFor(state, member) {
  const hunter = livingHunter(state);
  if (isPlayerFaction(state, member)) {
    const hostiles = [...livingPilgrims(state), ...livingGrays(state)];
    if (hunter) hostiles.push(hunter);
    return hostiles;
  }
  const hostiles = [...livingPilgrims(state), ...playerFaction(state)];
  if (hunter) hostiles.push(hunter);
  if (!grayIsPacked(state)) {
    livingGrays(state).forEach((gray) => {
      if (gray !== member) hostiles.push(gray);
    });
  }
  return hostiles;
}

function updateNpcWolf(state, member, dt, alpha) {
  if (member.dead) {
    advanceDeath(member, dt);
    return;
  }

  if (member.attacking) {
    member.frameTime += dt;
    const step = 1 / ATTACK_FPS;
    while (member.frameTime >= step) {
      member.frameTime -= step;
      member.frame += 1;
      tryMeleeHits(state, member);
      if (member.frame >= 4) {
        member.attacking = false;
        member.struckHunter = false;
        member.frame = 0;
        member.frameTime = 0;
        break;
      }
    }
    return;
  }

  const prey = nearestVisible(member, hostilesFor(state, member));
  if (prey && dist(centerOf(member), centerOf(prey)) <= PACK_HUNT_RANGE) {
    const gap = dist(centerOf(member), centerOf(prey));
    if (gap <= MELEE_RANGE - 3) {
      startPackAttack(member, prey);
      return;
    }
    if (moveToward(member, prey, PACK_SPEED, dt) <= 0.01) setAnim(member, 'idle');
  } else if (alpha && !alpha.dead && member !== alpha) {
    const followers = isGray(state, member)
      ? state.grays.filter((gray) => gray !== alpha)
      : state.pack;
    const slot = followSlot(alpha, followers, member);
    const alphaGap = dist(centerOf(member), centerOf(alpha));
    const slotGap = dist(centerOf(member), slot);
    if (alphaGap > PACK_FOLLOW && slotGap >= 1) {
      if (moveToward(member, slot, PACK_SPEED, dt) <= 0.01) setAnim(member, 'idle');
    } else {
      setAnim(member, 'idle');
      member.facing = alpha.facing;
    }
  } else {
    setAnim(member, 'idle');
  }

  member.frameTime += dt;
  const fps = member.anim === 'idle' ? IDLE_FPS : WALK_FPS;
  const length = member.anim === 'idle' ? 2 : 4;
  while (member.frameTime >= 1 / fps) {
    member.frameTime -= 1 / fps;
    member.frame = (member.frame + 1) % length;
  }
}

function updatePilgrim(state, pilgrim, dt) {
  if (pilgrim.phase === 'dying') {
    if (advanceDeath(pilgrim, dt)) {
      if (pilgrim.joinsPack || pilgrim.joinsGray) {
        pilgrim.phase = 'transform';
        setAnim(pilgrim, 'transform');
      } else {
        pilgrim.phase = 'ghost';
        pilgrim.ghostTime = 0;
        pilgrim.frame = 0;
        pilgrim.frameTime = 0;
      }
    }
    return;
  }

  if (pilgrim.phase === 'ghost') {
    pilgrim.ghostTime += dt;
    pilgrim.frame = Math.min(3, Math.floor(pilgrim.ghostTime * GHOST_FPS));
    if (pilgrim.ghostTime >= GHOST_DURATION) {
      pilgrim.phase = 'skeleton';
      queueReplacementSpawns(state);
    }
    return;
  }

  if (pilgrim.phase === 'skeleton') return;

  if (pilgrim.phase === 'transform') {
    pilgrim.frameTime += dt;
    const step = 1 / TRANSFORM_FPS;
    while (pilgrim.frameTime >= step && pilgrim.frame < 3) {
      pilgrim.frameTime -= step;
      pilgrim.frame += 1;
    }
    if (pilgrim.frame >= 3 && pilgrim.frameTime >= step) {
      const wolf = createPackWolf(pilgrim.x, pilgrim.y, pilgrim.facing, pilgrim.variant ?? 'male');
      if (pilgrim.joinsPack) state.pack.push(wolf);
      else if (pilgrim.joinsGray) state.grays.push(wolf);
      pilgrim.phase = 'joined';
      queueReplacementSpawns(state);
    }
    return;
  }

  if (pilgrim.phase !== 'alive') return;

  pilgrim.spawnGrace = Math.max(0, pilgrim.spawnGrace - dt);
  pilgrim.cooldown = Math.max(0, pilgrim.cooldown - dt);
  const target = nearestWolf(state, pilgrim);
  pilgrim.target = target;
  const pilgrimCenter = centerOf(pilgrim);
  pilgrim.locked =
    !!target &&
    dist(centerOf(target), pilgrimCenter) <= LOCK_RANGE &&
    hasLineOfSight(pilgrimCenter, centerOf(target));

  if (pilgrim.shooting) {
    if (target) pilgrim.facing = facingToward(pilgrimCenter, centerOf(target));
    pilgrim.frameTime += dt;
    const step = 1 / SHOOT_FPS;
    while (pilgrim.frameTime >= step) {
      pilgrim.frameTime -= step;
      pilgrim.frame += 1;
      if (pilgrim.frame === 2 && !pilgrim.shotFired && target && !target.dead) {
        spawnBullet(state, pilgrim, target);
        pilgrim.shotFired = true;
      }
      if (pilgrim.frame >= 4) {
        pilgrim.shooting = false;
        pilgrim.shotFired = false;
        pilgrim.cooldown = 0.85;
        pilgrim.frame = 0;
        pilgrim.frameTime = 0;
        break;
      }
    }
    return;
  }

  if (pilgrim.locked && target) {
    pilgrim.facing = facingToward(pilgrimCenter, centerOf(target));
    setAnim(pilgrim, 'idle');
    pilgrim.aimTime += dt;
    if (pilgrim.cooldown <= 0 && pilgrim.aimTime >= 1.15) {
      pilgrim.shooting = true;
      pilgrim.shotFired = false;
      pilgrim.aimTime = 0;
      setAnim(pilgrim, 'shoot');
    }
  } else {
    pilgrim.aimTime = 0;
    const waypoint = PATROL[pilgrim.waypoint];
    const dx = waypoint.x - pilgrim.x;
    const dy = waypoint.y - pilgrim.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.75) {
      pilgrim.waypoint = (pilgrim.waypoint + 1) % PATROL.length;
      pilgrim.detour = 0;
    } else {
      const before = centerOf(pilgrim);
      const moved = steerPilgrim(pilgrim, waypoint.x, waypoint.y, dt);
      if (moved > 0.01) {
        pilgrim.facing = facingToward(before, centerOf(pilgrim));
        setAnim(pilgrim, 'walk');
      } else {
        setAnim(pilgrim, 'idle');
      }
    }
  }

  pilgrim.frameTime += dt;
  const fps = pilgrim.anim === 'idle' ? IDLE_FPS : WALK_FPS;
  const length = pilgrim.anim === 'idle' ? 2 : 4;
  while (pilgrim.frameTime >= 1 / fps) {
    pilgrim.frameTime -= 1 / fps;
    pilgrim.frame = (pilgrim.frame + 1) % length;
  }
}

function updateHunter(state, dt) {
  const hunter = state.hunter;
  if (!hunter) return;

  hunter.hurtTime = Math.max(0, hunter.hurtTime - dt);

  if (hunter.dead) {
    advanceDeath(hunter, dt);
    return;
  }

  hunter.spawnGrace = Math.max(0, hunter.spawnGrace - dt);
  hunter.cooldown = Math.max(0, hunter.cooldown - dt);

  if (hunter.attacking) {
    hunter.frameTime += dt;
    const step = 1 / ATTACK_FPS;
    while (hunter.frameTime >= step) {
      hunter.frameTime -= step;
      hunter.frame += 1;
      tryMeleeHits(state, hunter);
      if (hunter.frame >= 4) {
        hunter.attacking = false;
        hunter.frame = 0;
        hunter.frameTime = 0;
        break;
      }
    }
    return;
  }

  const target = nearestWolf(state, hunter);
  hunter.target = target;
  const hunterCenter = centerOf(hunter);
  const targetDist = target ? dist(centerOf(target), hunterCenter) : Infinity;
  hunter.locked =
    !!target && targetDist <= HUNTER_LOCK_RANGE && hasLineOfSight(hunterCenter, centerOf(target));

  if (hunter.shooting) {
    if (target) hunter.facing = facingToward(hunterCenter, centerOf(target));
    hunter.frameTime += dt;
    const step = 1 / SHOOT_FPS;
    while (hunter.frameTime >= step) {
      hunter.frameTime -= step;
      hunter.frame += 1;
      if (hunter.frame === 2 && !hunter.shotFired && target && !target.dead) {
        spawnBullet(state, hunter, target, HUNTER_BULLET_SPEED, 'hunter');
        hunter.shotFired = true;
      }
      if (hunter.frame >= 4) {
        hunter.shooting = false;
        hunter.shotFired = false;
        hunter.cooldown = 0.55;
        hunter.frame = 0;
        hunter.frameTime = 0;
        break;
      }
    }
    return;
  }

  if (target && targetDist <= MELEE_RANGE - 1) {
    hunter.attacking = true;
    hunter.facing = facingToward(hunterCenter, centerOf(target));
    setAnim(hunter, 'attack');
    return;
  }

  if (hunter.locked && target) {
    hunter.facing = facingToward(hunterCenter, centerOf(target));
    setAnim(hunter, 'idle');
    hunter.aimTime += dt;
    if (hunter.cooldown <= 0 && hunter.aimTime >= HUNTER_AIM_TIME) {
      hunter.shooting = true;
      hunter.shotFired = false;
      hunter.aimTime = 0;
      setAnim(hunter, 'shoot');
    }
  } else if (target) {
    hunter.aimTime = 0;
    if (moveToward(hunter, target, HUNTER_SPEED, dt) <= 0.01) setAnim(hunter, 'idle');
  } else {
    hunter.aimTime = 0;
    const waypoint = PATROL[hunter.waypoint];
    const dx = waypoint.x - hunter.x;
    const dy = waypoint.y - hunter.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.75) {
      hunter.waypoint = (hunter.waypoint + 1) % PATROL.length;
      hunter.detour = 0;
    } else {
      const before = centerOf(hunter);
      const moved = steerPilgrim(hunter, waypoint.x, waypoint.y, dt, HUNTER_SPEED);
      if (moved > 0.01) {
        hunter.facing = facingToward(before, centerOf(hunter));
        setAnim(hunter, 'walk');
      } else {
        setAnim(hunter, 'idle');
      }
    }
  }

  hunter.frameTime += dt;
  const fps = hunter.anim === 'idle' || hunter.anim === 'hurt' ? IDLE_FPS : WALK_FPS;
  const length = hunter.anim === 'idle' || hunter.anim === 'hurt' ? 2 : 4;
  while (hunter.frameTime >= 1 / fps) {
    hunter.frameTime -= 1 / fps;
    hunter.frame = (hunter.frame + 1) % length;
  }
}

function updateBullets(state, dt) {
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const bullet = state.bullets[i];
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (bulletHitsTree(bullet)) {
      state.bullets.splice(i, 1);
      continue;
    }
    const hit = bulletHitWolf(state, bullet);
    if (hit) {
      state.bullets.splice(i, 1);
      startDeath(hit);
      continue;
    }
    if (bullet.x < -4 || bullet.y < -4 || bullet.x > MAP_W + 4 || bullet.y > MAP_H + 4) {
      state.bullets.splice(i, 1);
    }
  }
}

export function updateTerrain(state, dt) {
  if (state.paused) return;
  updateWolf(state, dt);
  state.pack.forEach((member) => updateNpcWolf(state, member, dt, state.wolf));
  const alpha = grayIsPacked(state) ? grayAlpha(state) : null;
  state.grays.forEach((member) => updateNpcWolf(state, member, dt, alpha));
  separatePack(state);
  state.pilgrims.forEach((pilgrim) => updatePilgrim(state, pilgrim, dt));
  state.pilgrims = state.pilgrims.filter((pilgrim) => pilgrim.phase !== 'joined');
  updateHunter(state, dt);
  for (let i = state.pendingSpawns.length - 1; i >= 0; i--) {
    state.pendingSpawns[i] -= dt;
    if (state.pendingSpawns[i] <= 0) {
      state.pendingSpawns.splice(i, 1);
      spawnReplacementPilgrim(state);
    }
  }
  updateBullets(state, dt);
}

export function statusText(state) {
  const wolfState = state.wolf.dead ? 'dead' : `${state.wolf.anim} ${state.wolf.frame + 1}`;
  const livePilgrims = livingPilgrims(state).length;
  const livePack = livingPack(state).length;
  const liveGrays = livingGrays(state).length;
  const hunt = desiredPilgrimCount(state);
  const hunterStatus = !state.hunter
    ? ''
    : state.hunter.dead
      ? '  ·  Hunter: down'
      : `  ·  Hunter: ${state.hunter.health}`;
  return (
    `Wolf: ${state.wolf.x.toFixed(0)},${state.wolf.y.toFixed(0)} ${state.wolf.facing} ${wolfState}` +
    `  ·  Pack: ${livePack}  ·  Gray: ${liveGrays}  ·  Kills: ${state.pilgrimKills}  ·  Hunt: ${hunt}` +
    `  ·  Pilgrims: ${livePilgrims}  ·  Bullets: ${state.bullets.length}` +
    hunterStatus
  );
}

export function handleKeyDown(state, key) {
  if (!KEY_DIR[key] || state.wolf.dead) return false;
  state.wolf.keys.add(key);
  if (!state.wolf.dirStack.includes(key)) state.wolf.dirStack.push(key);
  if (!state.wolf.attacking) state.wolf.facing = KEY_DIR[key];
  return true;
}

export function handleKeyUp(state, key) {
  if (!KEY_DIR[key]) return false;
  state.wolf.keys.delete(key);
  state.wolf.dirStack = state.wolf.dirStack.filter((k) => k !== key);
  if (!state.wolf.attacking && !state.wolf.dead) {
    state.wolf.facing = currentFacingFromKeys(state.wolf);
  }
  return true;
}

export function getPublicState(state) {
  return {
    wolf: {
      x: state.wolf.x,
      y: state.wolf.y,
      facing: state.wolf.facing,
      anim: state.wolf.anim,
      frame: state.wolf.frame,
      attacking: state.wolf.attacking,
      dead: state.wolf.dead,
    },
    pack: state.pack.map((member) => ({
      x: member.x,
      y: member.y,
      facing: member.facing,
      anim: member.anim,
      frame: member.frame,
      attacking: member.attacking,
      dead: member.dead,
      variant: member.variant ?? 'male',
    })),
    grays: state.grays.map((member) => ({
      x: member.x,
      y: member.y,
      facing: member.facing,
      anim: member.anim,
      frame: member.frame,
      attacking: member.attacking,
      dead: member.dead,
      variant: member.variant ?? 'male',
    })),
    pilgrims: state.pilgrims.map((pilgrim) => ({
      x: pilgrim.x,
      y: pilgrim.y,
      facing: pilgrim.facing,
      anim: pilgrim.anim,
      frame: pilgrim.frame,
      shooting: pilgrim.shooting,
      locked: pilgrim.locked,
      dead: pilgrim.dead,
      phase: pilgrim.phase,
      joinsPack: pilgrim.joinsPack,
      joinsGray: pilgrim.joinsGray,
      ghostTime: pilgrim.ghostTime,
      variant: pilgrim.variant ?? 'male',
    })),
    bullets: state.bullets.map((b) => ({ x: b.x, y: b.y })),
    pendingSpawns: state.pendingSpawns.slice(),
    pilgrimKills: state.pilgrimKills,
    huntSize: desiredPilgrimCount(state),
    hunterSummoned: state.hunterSummoned,
    hunter: state.hunter
      ? {
          x: state.hunter.x,
          y: state.hunter.y,
          facing: state.hunter.facing,
          anim: state.hunter.anim,
          frame: state.hunter.frame,
          attacking: state.hunter.attacking,
          shooting: state.hunter.shooting,
          dead: state.hunter.dead,
          health: state.hunter.health,
          hurtTime: state.hunter.hurtTime,
          variant: state.hunter.variant ?? 'male',
        }
      : null,
    gameOver: state.wolf.dead,
    trees: TREES.map((tree) => ({ x: tree.x, y: tree.y, kind: tree.kind })),
  };
}
