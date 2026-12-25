import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { choosePlayMode } from '../../../src/features/terrain/terrain.touch.js';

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
