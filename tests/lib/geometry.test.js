import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  dist,
  facingToward,
  overlaps,
  pointInRect,
  segmentHitsRect,
  segmentsIntersect,
} from '../../src/lib/geometry.js';

describe('geometry', () => {
  it('measures distance between points', () => {
    assert.equal(dist({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  });

  it('detects overlapping rectangles', () => {
    assert.equal(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 4, h: 4 }), true);
    assert.equal(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 4, h: 4 }), false);
  });

  it('tests whether a point sits inside a rectangle', () => {
    const rect = { x: 2, y: 2, w: 4, h: 4 };
    assert.equal(pointInRect({ x: 3, y: 3 }, rect), true);
    assert.equal(pointInRect({ x: 0, y: 0 }, rect), false);
  });

  it('detects crossing segments', () => {
    assert.equal(
      segmentsIntersect({ x: 0, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }, { x: 4, y: 0 }),
      true,
    );
    assert.equal(
      segmentsIntersect({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 2 }, { x: 1, y: 2 }),
      false,
    );
  });

  it('detects a segment hitting a rectangle', () => {
    const rect = { x: 2, y: 2, w: 2, h: 2 };
    assert.equal(segmentHitsRect({ x: 0, y: 3 }, { x: 6, y: 3 }, rect), true);
    assert.equal(segmentHitsRect({ x: 0, y: 0 }, { x: 1, y: 0 }, rect), false);
  });

  it('chooses a facing from the dominant axis', () => {
    assert.equal(facingToward({ x: 0, y: 0 }, { x: 4, y: 1 }), 'right');
    assert.equal(facingToward({ x: 0, y: 0 }, { x: -4, y: 1 }), 'left');
    assert.equal(facingToward({ x: 0, y: 0 }, { x: 1, y: -4 }), 'up');
    assert.equal(facingToward({ x: 0, y: 0 }, { x: 1, y: 4 }), 'down');
  });
});
