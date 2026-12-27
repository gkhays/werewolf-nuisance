export const MAP_W = 250;
export const MAP_H = 200;
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FRAME = 64;
export const SCALE = VIEW_W / MAP_W;
export const DRAW_SPRITE = FRAME;
export const SPRITE = DRAW_SPRITE / SCALE;
export const VIEW_SPAN_X = VIEW_W / SCALE;
export const VIEW_SPAN_Y = VIEW_H / SCALE;
export const SPEED = SPRITE * 2.25;
export const PACK_SPEED = SPRITE * 1.8;
export const PILGRIM_SPEED = SPRITE * 1.05;
export const BULLET_SPEED = SPRITE * 3.3;
export const LOCK_RANGE = 28;
export const MELEE_RANGE = SPRITE;
export const PACK_HUNT_RANGE = 32;
export const PACK_FOLLOW = 22;
export const PACK_SPACE = 16;
export const BULLET_HIT_RADIUS = 5;
export const MELEE_FACING_SLACK = 3;
export const SPAWN_GRACE = 1.8;
export const SPAWN_DELAY = 3;
export const IDLE_FPS = 3;
export const WALK_FPS = 8;
export const ATTACK_FPS = 8;
export const SHOOT_FPS = 8;
export const DEATH_FPS = 7;
export const TRANSFORM_FPS = 2;
export const PACK_CAP = 5;
export const GRAY_PACK_CAP = PACK_CAP;
export const SUSPICION_KILLS = 3;
export const ALARM_KILLS = 10;
export const HUNTER_KILLS = 20;
export const STARTING_PILGRIMS = 1;
export const SUSPICIOUS_PILGRIMS = 2;
export const ALARM_PILGRIMS = 5;
export const HUNTER_HEALTH = 3;
export const HUNTER_SPEED = SPRITE * 1.25;
export const HUNTER_LOCK_RANGE = 34;
export const HUNTER_AIM_TIME = 0.7;
export const HUNTER_BULLET_SPEED = SPRITE * 4.4;
export const HUNTER_HURT_TIME = 0.28;
export const GHOST_FPS = 6;
export const GHOST_DURATION = 1.8;
export const GHOST_RISE = 28;
export const DIR_ROW = { down: 0, up: 1, left: 2, right: 3 };
export const KEY_DIR = { w: 'up', s: 'down', a: 'left', d: 'right' };
export const PATROL = [
  { x: 18, y: 48 },
  { x: 200, y: 48 },
  { x: 200, y: 154 },
  { x: 18, y: 154 },
];
export const TREE_DRAW_W = 128;
export const TREE_DRAW_H = 192;
export const TREE_W = TREE_DRAW_W / SCALE;
export const TREE_H = TREE_DRAW_H / SCALE;
export const TREES = [
  { x: 40, y: 70, kind: 0 },
  { x: 86, y: 42, kind: 1 },
  { x: 132, y: 38, kind: 2 },
  { x: 176, y: 66, kind: 0 },
  { x: 214, y: 98, kind: 1 },
  { x: 52, y: 110, kind: 2 },
  { x: 100, y: 122, kind: 0 },
  { x: 150, y: 106, kind: 1 },
  { x: 188, y: 140, kind: 2 },
  { x: 28, y: 156, kind: 1 },
  { x: 72, y: 166, kind: 0 },
];

export const ASSET_PATHS = {
  terrain: './assets/terrain-hd.png',
  werewolf: './assets/werewolf/werewolf-sheet.png',
  werewolfDeath: './assets/werewolf/werewolf-death-sheet.png',
  werewolfGray: './assets/werewolf-gray/werewolf-gray-sheet.png',
  werewolfGrayDeath: './assets/werewolf-gray/werewolf-gray-death-sheet.png',
  werewolfFemale: './assets/werewolf-female/werewolf-female-sheet.png',
  werewolfFemaleDeath: './assets/werewolf-female/werewolf-female-death-sheet.png',
  pilgrim: './assets/pilgrim/pilgrim-sheet.png',
  pilgrimFemale: './assets/pilgrim-female/pilgrim-female-sheet.png',
  hunter: './assets/hunter/hunter-sheet.png',
  hunterDeath: './assets/hunter/hunter-death-sheet.png',
  hunterFemale: './assets/hunter-female/hunter-female-sheet.png',
  hunterFemaleDeath: './assets/hunter-female/hunter-female-death-sheet.png',
  transform: './assets/pilgrim/pilgrim-transform-sheet.png',
  transformFemale: './assets/pilgrim-female/pilgrim-female-transform-sheet.png',
  ghost: './assets/pilgrim/ghost-sheet.png',
  skeleton: './assets/pilgrim/skeleton.png',
};
