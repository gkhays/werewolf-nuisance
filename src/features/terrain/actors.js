import { MAP_W, SPRITE } from './constants.js';

export function createWolf() {
  return {
    x: (MAP_W - SPRITE) / 2,
    y: 96,
    facing: 'down',
    anim: 'idle',
    frame: 0,
    frameTime: 0,
    attacking: false,
    dead: false,
    keys: new Set(),
    dirStack: [],
  };
}

export function createPackWolf(x, y, facing) {
  return {
    x,
    y,
    facing: facing || 'down',
    anim: 'idle',
    frame: 0,
    frameTime: 0,
    attacking: false,
    dead: false,
  };
}

export function createPilgrim(x = 18, y = 48, waypoint = 1) {
  return {
    x,
    y,
    facing: 'right',
    anim: 'walk',
    frame: 0,
    frameTime: 0,
    shooting: false,
    shotFired: false,
    cooldown: 0.7,
    aimTime: 0,
    waypoint,
    dead: false,
    locked: false,
    phase: 'alive',
    target: null,
    spawnGrace: 0,
    joinsPack: false,
    ghostTime: 0,
    detour: 0,
  };
}

export function centerOf(actor, sprite = SPRITE) {
  return { x: actor.x + sprite / 2, y: actor.y + sprite / 2 };
}

export function setAnim(actor, next) {
  if (actor.anim !== next) {
    actor.anim = next;
    actor.frame = 0;
    actor.frameTime = 0;
  }
}
