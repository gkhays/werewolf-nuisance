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
  const table = [['d'], ['s', 'd'], ['s'], ['s', 'a'], ['a'], ['w', 'a'], ['w'], ['w', 'd']];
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

  function sameKeyOrder(left, right) {
    return left.length === right.length && left.every((key, index) => key === right[index]);
  }

  function applyKeys(nextKeys) {
    if (!canMove()) {
      releaseAll();
      return;
    }
    const next = nextKeys.slice();
    if (sameKeyOrder(held, next)) return;

    const nextSet = new Set(next);
    held.forEach((key) => {
      if (!nextSet.has(key)) onKeyUp(key);
    });

    const remaining = held.filter((key) => nextSet.has(key));
    const remainingKeepsOrder = remaining.every((key, index) => next[index] === key);
    if (!remainingKeepsOrder) {
      remaining.forEach((key) => onKeyUp(key));
      next.forEach((key) => onKeyDown(key));
    } else {
      next.forEach((key) => {
        if (!remaining.includes(key)) onKeyDown(key);
      });
    }
    held = next;
  }

  function heldKeys() {
    return held.slice();
  }

  return { applyKeys, releaseAll, heldKeys };
}

function padMetrics(stickEl) {
  const rect = stickEl.getBoundingClientRect();
  return {
    rect,
    cx: rect.left + rect.width / 2,
    cy: rect.top + rect.height / 2,
    radius: Math.min(rect.width, rect.height) / 2,
  };
}

function pointInside(rect, x, y) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

export function bindTouchControls({
  stickEl,
  knobEl,
  attackEl,
  onKeyDown,
  onKeyUp,
  onAttack,
  canMove,
  canAttack,
}) {
  const tracker = createStickTracker({ onKeyDown, onKeyUp, canMove });
  let stickPointerId = null;
  let attackPointerId = null;

  function setKnob(dx, dy, radius) {
    const max = Math.max(0, radius - 26);
    const dist = Math.hypot(dx, dy);
    const scale = dist > max && dist > 0 ? max / dist : 1;
    knobEl.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
  }

  function resetKnob() {
    knobEl.style.transform = 'translate(0px, 0px)';
  }

  function releaseStick() {
    stickPointerId = null;
    tracker.releaseAll();
    resetKnob();
  }

  function onStickDown(event) {
    if (stickPointerId !== null) return;
    event.preventDefault();
    stickPointerId = event.pointerId;
    stickEl.setPointerCapture(event.pointerId);
    onStickMove(event);
  }

  function onStickMove(event) {
    if (event.pointerId !== stickPointerId) return;
    const { rect, cx, cy, radius } = padMetrics(stickEl);
    if (!pointInside(rect, event.clientX, event.clientY)) {
      releaseStick();
      return;
    }
    const dx = event.clientX - cx;
    const dy = event.clientY - cy;
    setKnob(dx, dy, radius);
    tracker.applyKeys(stickKeys(dx, dy, radius));
  }

  function onStickUp(event) {
    if (event.pointerId !== stickPointerId) return;
    releaseStick();
  }

  function onAttackDown(event) {
    if (attackPointerId !== null) return;
    event.preventDefault();
    attackPointerId = event.pointerId;
    attackEl.setPointerCapture(event.pointerId);
    if (canAttack()) onAttack();
  }

  function onAttackUp(event) {
    if (event.pointerId !== attackPointerId) return;
    attackPointerId = null;
  }

  stickEl.addEventListener('pointerdown', onStickDown);
  stickEl.addEventListener('pointermove', onStickMove);
  stickEl.addEventListener('pointerup', onStickUp);
  stickEl.addEventListener('pointercancel', onStickUp);
  attackEl.addEventListener('pointerdown', onAttackDown);
  attackEl.addEventListener('pointerup', onAttackUp);
  attackEl.addEventListener('pointercancel', onAttackUp);
  attackEl.addEventListener('lostpointercapture', onAttackUp);

  function releaseAll() {
    releaseStick();
    attackPointerId = null;
  }

  function destroy() {
    releaseAll();
    stickEl.removeEventListener('pointerdown', onStickDown);
    stickEl.removeEventListener('pointermove', onStickMove);
    stickEl.removeEventListener('pointerup', onStickUp);
    stickEl.removeEventListener('pointercancel', onStickUp);
    attackEl.removeEventListener('pointerdown', onAttackDown);
    attackEl.removeEventListener('pointerup', onAttackUp);
    attackEl.removeEventListener('pointercancel', onAttackUp);
    attackEl.removeEventListener('lostpointercapture', onAttackUp);
  }

  return { releaseAll, destroy };
}
