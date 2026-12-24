import { overlaps, pointInRect, segmentHitsRect } from '../../lib/geometry.js';
import { MAP_H, MAP_W, SPRITE, TREE_H, TREE_W, TREES } from './constants.js';

export function actorBox(actor) {
  return {
    x: actor.x + SPRITE * 0.28,
    y: actor.y + SPRITE * 0.42,
    w: SPRITE * 0.44,
    h: SPRITE * 0.5,
  };
}

export function treeTrunk(tree) {
  return {
    x: tree.x + TREE_W * 0.4,
    y: tree.y + TREE_H * 0.78,
    w: TREE_W * 0.2,
    h: TREE_H * 0.2,
  };
}

export function treeCover(tree) {
  return {
    x: tree.x + TREE_W * 0.1,
    y: tree.y + TREE_H * 0.06,
    w: TREE_W * 0.8,
    h: TREE_H * 0.78,
  };
}

export function clampActor(actor) {
  actor.x = Math.max(0, Math.min(MAP_W - SPRITE, actor.x));
  actor.y = Math.max(0, Math.min(MAP_H - SPRITE, actor.y));
}

export function hitsTrunk(actor) {
  const box = actorBox(actor);
  return TREES.some((tree) => overlaps(box, treeTrunk(tree)));
}

export function resolveMove(actor, prevX, prevY) {
  clampActor(actor);
  if (!hitsTrunk(actor)) return;
  const nextX = actor.x;
  const nextY = actor.y;
  actor.x = nextX;
  actor.y = prevY;
  clampActor(actor);
  if (!hitsTrunk(actor)) return;
  actor.x = prevX;
  actor.y = nextY;
  clampActor(actor);
  if (!hitsTrunk(actor)) return;
  actor.x = prevX;
  actor.y = prevY;
}

export function tryStep(actor, nx, ny) {
  const prevX = actor.x;
  const prevY = actor.y;
  actor.x = nx;
  actor.y = ny;
  resolveMove(actor, prevX, prevY);
  const moved = Math.hypot(actor.x - prevX, actor.y - prevY);
  if (moved <= 0.01) {
    actor.x = prevX;
    actor.y = prevY;
    return 0;
  }
  return moved;
}

export function hasLineOfSight(a, b) {
  return !TREES.some((tree) => segmentHitsRect(a, b, treeCover(tree)));
}

export function bulletHitsTree(bullet) {
  return TREES.some((tree) => pointInRect(bullet, treeCover(tree)));
}

export function treeCoversPlayer(wolf, tree) {
  if (wolf.dead) return false;
  return (
    overlaps(
      { x: wolf.x, y: wolf.y, w: SPRITE, h: SPRITE },
      { x: tree.x, y: tree.y, w: TREE_W, h: TREE_H },
    ) && wolf.y + SPRITE < tree.y + TREE_H
  );
}
