import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createTerrainState,
  handleKeyDown,
  handleKeyUp,
  startAttack,
} from '../../../src/features/terrain/terrain.state.js';
import {
  bindTouchControls,
  choosePlayMode,
  createStickTracker,
  stickKeys,
} from '../../../src/features/terrain/terrain.touch.js';

describe('choosePlayMode', () => {
  it('keeps a fine pointer in desktop mode even when the window is narrow', () => {
    assert.equal(choosePlayMode({ coarsePointer: false, width: 390, height: 844 }), 'desktop');
  });

  it('uses phone landscape when the coarse pointer is wider than tall', () => {
    assert.equal(
      choosePlayMode({ coarsePointer: true, width: 844, height: 390 }),
      'phone-landscape',
    );
  });

  it('uses phone portrait when the coarse pointer is taller than wide', () => {
    assert.equal(
      choosePlayMode({ coarsePointer: true, width: 390, height: 844 }),
      'phone-portrait',
    );
  });

  it('treats a square coarse viewport as landscape', () => {
    assert.equal(
      choosePlayMode({ coarsePointer: true, width: 500, height: 500 }),
      'phone-landscape',
    );
  });
});

describe('stickKeys', () => {
  const radius = 64;

  it('ignores a thumb inside the 20% dead zone', () => {
    assert.deepEqual(stickKeys(10, 0, radius), []);
    assert.deepEqual(stickKeys(0, 12, radius), []);
  });

  it('snaps to the four cardinal directions', () => {
    assert.deepEqual(stickKeys(40, 0, radius), ['d']);
    assert.deepEqual(stickKeys(-40, 0, radius), ['a']);
    assert.deepEqual(stickKeys(0, -40, radius), ['w']);
    assert.deepEqual(stickKeys(0, 40, radius), ['s']);
  });

  it('snaps to diagonals and presses the stronger axis last', () => {
    assert.deepEqual(stickKeys(40, -20, radius), ['w', 'd']);
    assert.deepEqual(stickKeys(20, -40, radius), ['d', 'w']);
    assert.deepEqual(stickKeys(-40, 20, radius), ['s', 'a']);
    assert.deepEqual(stickKeys(-20, 40, radius), ['a', 's']);
  });

  it('presses vertical then horizontal on a perfect diagonal', () => {
    assert.deepEqual(stickKeys(30, -30, radius), ['w', 'd']);
    assert.deepEqual(stickKeys(-30, 30, radius), ['s', 'a']);
  });

  it('returns no keys when radius is missing', () => {
    assert.deepEqual(stickKeys(40, 0, 0), []);
  });
});

describe('createStickTracker', () => {
  function setup(canMove = () => true) {
    const down = [];
    const up = [];
    const tracker = createStickTracker({
      onKeyDown(key) {
        down.push(key);
      },
      onKeyUp(key) {
        up.push(key);
      },
      canMove,
    });
    return { tracker, down, up };
  }

  it('presses newly needed keys and releases keys that are no longer held', () => {
    const { tracker, down, up } = setup();
    tracker.applyKeys(['d']);
    tracker.applyKeys(['d', 'w']);
    tracker.applyKeys(['w']);
    assert.deepEqual(down, ['d', 'w']);
    assert.deepEqual(up, ['d']);
    assert.deepEqual(tracker.heldKeys(), ['w']);
  });

  it('re-presses keys when a cardinal turns into a diagonal so the stronger axis is last', () => {
    const { tracker, down, up } = setup();
    tracker.applyKeys(['d']);
    tracker.applyKeys(['w', 'd']);
    assert.deepEqual(down, ['d', 'w', 'd']);
    assert.deepEqual(up, ['d']);
    assert.deepEqual(tracker.heldKeys(), ['w', 'd']);
    assert.equal(down.at(-1), 'd');
  });

  it('re-presses keys when the stronger axis of a diagonal flips', () => {
    const { tracker, down, up } = setup();
    tracker.applyKeys(['w', 'd']);
    tracker.applyKeys(['d', 'w']);
    assert.deepEqual(down, ['w', 'd', 'd', 'w']);
    assert.deepEqual(up, ['w', 'd']);
    assert.deepEqual(tracker.heldKeys(), ['d', 'w']);
  });

  it('does not re-press keys when the stick keeps the same key order', () => {
    const { tracker, down, up } = setup();
    tracker.applyKeys(['w', 'd']);
    tracker.applyKeys(['w', 'd']);
    assert.deepEqual(down, ['w', 'd']);
    assert.deepEqual(up, []);
    assert.deepEqual(tracker.heldKeys(), ['w', 'd']);
  });

  it('releases every held key on thumb lift', () => {
    const { tracker, up } = setup();
    tracker.applyKeys(['w', 'd']);
    tracker.releaseAll();
    assert.deepEqual(up, ['w', 'd']);
    assert.deepEqual(tracker.heldKeys(), []);
  });

  it('ignores stick input while the wolf cannot move', () => {
    let alive = true;
    const { tracker, down, up } = setup(() => alive);
    tracker.applyKeys(['d']);
    alive = false;
    tracker.applyKeys(['a']);
    assert.deepEqual(down, ['d']);
    assert.deepEqual(up, ['d']);
    assert.deepEqual(tracker.heldKeys(), []);
  });
});

describe('stick facing through handleKeyDown', () => {
  function setupFacing() {
    const state = createTerrainState();
    const tracker = createStickTracker({
      onKeyDown(key) {
        handleKeyDown(state, key);
      },
      onKeyUp(key) {
        handleKeyUp(state, key);
      },
      canMove: () => true,
    });
    return { state, tracker };
  }

  it('faces the stronger axis after a cardinal turns into a diagonal', () => {
    const { state, tracker } = setupFacing();
    tracker.applyKeys(['d']);
    assert.equal(state.wolf.facing, 'right');
    tracker.applyKeys(stickKeys(40, -20, 64));
    assert.deepEqual(tracker.heldKeys(), ['w', 'd']);
    assert.equal(state.wolf.facing, 'right');
    startAttack(state);
    assert.equal(state.wolf.facing, 'right');
  });

  it('faces the new stronger axis when a diagonal flips', () => {
    const { state, tracker } = setupFacing();
    tracker.applyKeys(stickKeys(40, -20, 64));
    assert.deepEqual(tracker.heldKeys(), ['w', 'd']);
    assert.equal(state.wolf.facing, 'right');
    tracker.applyKeys(stickKeys(20, -40, 64));
    assert.deepEqual(tracker.heldKeys(), ['d', 'w']);
    assert.equal(state.wolf.facing, 'up');
    startAttack(state);
    assert.equal(state.wolf.facing, 'up');
  });
});

describe('bindTouchControls Attack', () => {
  function fakeEl() {
    const listeners = new Map();
    return {
      style: {},
      captured: [],
      addEventListener(type, handler) {
        const list = listeners.get(type) || [];
        list.push(handler);
        listeners.set(type, list);
      },
      removeEventListener(type, handler) {
        const list = listeners.get(type) || [];
        listeners.set(
          type,
          list.filter((entry) => entry !== handler),
        );
      },
      setPointerCapture(pointerId) {
        this.captured.push(pointerId);
      },
      getBoundingClientRect() {
        return { left: 0, top: 0, right: 128, bottom: 128, width: 128, height: 128 };
      },
      dispatch(type, event) {
        (listeners.get(type) || []).forEach((handler) => handler(event));
      },
    };
  }

  function setupAttack() {
    const stickEl = fakeEl();
    const knobEl = fakeEl();
    const attackEl = fakeEl();
    const attacks = [];
    const controls = bindTouchControls({
      stickEl,
      knobEl,
      attackEl,
      onKeyDown() {},
      onKeyUp() {},
      onAttack() {
        attacks.push('attack');
      },
      canMove: () => true,
      canAttack: () => true,
    });
    return { attackEl, attacks, controls };
  }

  function pointerEvent(pointerId) {
    return {
      pointerId,
      preventDefault() {},
    };
  }

  it('captures the Attack pointer on press', () => {
    const { attackEl } = setupAttack();
    attackEl.dispatch('pointerdown', pointerEvent(7));
    assert.deepEqual(attackEl.captured, [7]);
  });

  it('accepts a later Attack press after lostpointercapture without pointerup', () => {
    const { attackEl, attacks } = setupAttack();
    attackEl.dispatch('pointerdown', pointerEvent(7));
    attackEl.dispatch('lostpointercapture', pointerEvent(7));
    attackEl.dispatch('pointerdown', pointerEvent(8));
    assert.deepEqual(attacks, ['attack', 'attack']);
  });

  it('clears the Attack pointer on cancel so a later press still attacks', () => {
    const { attackEl, attacks } = setupAttack();
    attackEl.dispatch('pointerdown', pointerEvent(7));
    attackEl.dispatch('pointercancel', pointerEvent(7));
    attackEl.dispatch('pointerdown', pointerEvent(8));
    assert.deepEqual(attacks, ['attack', 'attack']);
  });
});
