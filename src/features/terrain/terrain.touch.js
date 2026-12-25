export function choosePlayMode({ coarsePointer, width, height }) {
  if (!coarsePointer) return 'desktop';
  if (height > width) return 'phone-portrait';
  return 'phone-landscape';
}

export const STICK_DEAD_ZONE = 0.2;

export function stickKeys(dx, dy, radius) {
  if (!(radius > 0)) return [];
  if (Math.hypot(dx, dy) < radius * STICK_DEAD_ZONE) return [];

  let angle = Math.atan2(dy, dx);
  if (angle < 0) angle += Math.PI * 2;
  const sector = Math.round(angle / (Math.PI / 4)) % 8;
  const table = [
    ['d'],
    ['s', 'd'],
    ['s'],
    ['s', 'a'],
    ['a'],
    ['w', 'a'],
    ['w'],
    ['w', 'd'],
  ];
  const snapped = table[sector];
  if (snapped.length < 2) return snapped.slice();

  const horizontal = dx < 0 ? 'a' : 'd';
  const vertical = dy < 0 ? 'w' : 's';
  if (Math.abs(dx) > Math.abs(dy)) return [vertical, horizontal];
  if (Math.abs(dy) > Math.abs(dx)) return [horizontal, vertical];
  return [vertical, horizontal];
}

export function createStickTracker({ onKeyDown, onKeyUp, canMove }) {
  let held = [];

  function releaseAll() {
    held.forEach((key) => onKeyUp(key));
    held = [];
  }

  function applyKeys(nextKeys) {
    if (!canMove()) {
      releaseAll();
      return;
    }
    const next = nextKeys.slice();
    const nextSet = new Set(next);
    held.forEach((key) => {
      if (!nextSet.has(key)) onKeyUp(key);
    });
    next.forEach((key) => {
      if (!held.includes(key)) onKeyDown(key);
    });
    held = next;
  }

  function heldKeys() {
    return held.slice();
  }

  return { applyKeys, releaseAll, heldKeys };
}
