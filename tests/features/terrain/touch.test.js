import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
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
    tracker.applyKeys(['w', 'd']);
    tracker.applyKeys(['w']);
    assert.deepEqual(down, ['d', 'w']);
    assert.deepEqual(up, ['d']);
    assert.deepEqual(tracker.heldKeys(), ['w']);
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
