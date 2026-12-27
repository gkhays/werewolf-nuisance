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

export function createPackWolf(x, y, facing, variant = 'male') {
  return {
    x,
    y,
    variant,
    facing: facing || 'down',
    anim: 'idle',
    frame: 0,
    frameTime: 0,
    attacking: false,
    dead: false,
  };
}

export function randomPilgrimVariant() {
  return Math.random() < 0.5 ? 'female' : 'male';
}

export function createHunter(x = 18, y = 48, variant = 'male') {
  return {
    x,
    y,
    variant,
    facing: 'down',
    anim: 'idle',
    frame: 0,
    frameTime: 0,
    attacking: false,
    shooting: false,
    shotFired: false,
    cooldown: 0.4,
    aimTime: 0,
    waypoint: 1,
    dead: false,
    health: 3,
    hurtTime: 0,
    spawnGrace: 0,
    detour: 0,
    target: null,
    locked: false,
  };
}

export function createPilgrim(x = 18, y = 48, waypoint = 1, variant = 'male') {
  return {
    x,
    y,
    variant,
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
    joinsGray: false,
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
