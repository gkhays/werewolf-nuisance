# iPhone Play Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `terrain-tester.html` playable on an iPhone with a virtual stick and Attack button in landscape, a rotate screen in portrait, and unchanged WASD plus left-click play on desktop.

**Architecture:** Touch never moves the wolf directly. `terrain.touch.js` turns stick position into the same `w`/`a`/`s`/`d` keys the keyboard already uses, then `terrain.main.js` feeds those keys through `handleKeyDown` and `handleKeyUp`. Play mode is chosen from a coarse primary pointer plus viewport shape. Portrait pauses the match in `terrain.state.js`. Desktop keeps the current header, padded stage, and mouse attack, with touch overlays hidden.

**Tech Stack:** Vanilla HTML/CSS/JS ES modules, Node `node --test`, ESLint, Prettier. No bundler. Serve with `npm start` on port 8765.

**Spec:** `docs/superpowers/specs/2026-12-24-iphone-play-design.md`

## Global Constraints

- Full touch play is required. Layout-only changes are not enough.
- Play is landscape only.
- Portrait shows a rotate screen and waits.
- Desktop keeps keyboard and mouse. Touch controls are added for the phone.
- Movement uses a virtual stick. Attack uses a dedicated button.
- Overlay controls sit on top of a full-screen map.
- Phone mode is on when the primary pointer is coarse, as on an iPhone. A computer with a mouse stays in desktop mode, even if the window is narrow.
- Phone landscape uses 8px stage padding, plus the iPhone safe-area insets.
- Use the visible viewport height so Safari’s browser chrome does not clip the status or controls.
- Portrait copy is exactly “Rotate your phone” and “Turn the phone sideways to walk the woods.”
- Stick dead zone is 20% of the stick radius.
- Outside the dead zone, the stick snaps to the same 8 directions as WASD, including diagonals.
- On a phone, tapping the map does not attack.
- Keep game rules in `src/features/terrain/terrain.state.js`. Touch does not add a second movement system.
- Home remains a link back to `index.html`.
- Asset load failure still shows `Could not load …`.
- If touch setup fails on a computer, WASD and left click still work.
- Non-goals: analog stick movement, tap-to-walk or tap-to-attack on the map, portrait play, replacing desktop keyboard and mouse, on-screen D-pad.
- Out of scope: real-device farms, sprite-tester mobile work, and a home-page redesign.
- Do not change `index.html` or sprite-tester files.

## Locked implementation choices

These details are unspecified in the spec. Use these values so every task agrees.

- Play-mode helper lives in `terrain.touch.js` as `choosePlayMode({ coarsePointer, width, height })`.
- Coarse pointer is `window.matchMedia('(pointer: coarse)').matches`.
- Viewport size prefers `window.visualViewport` (`width`/`height`) and falls back to `window.innerWidth` / `window.innerHeight`.
- If phone mode is on and `height > width`, mode is `phone-portrait`. Otherwise phone mode is `phone-landscape`. Desktop is `desktop` whenever `coarsePointer` is false.
- Stick pad is 128×128 CSS pixels. Stick radius is half the pad’s smaller side.
- Attack button is 72×72 CSS pixels.
- Diagonal key order: press the weaker axis first and the stronger axis last, so facing follows the stronger direction. If `|dx| === |dy|`, press the vertical key first and the horizontal key last.
- Pause lives on match state as `state.paused`. `updateTerrain` returns immediately while paused. The animation loop still draws.
- Pointer Events (`pointerdown` / `pointermove` / `pointerup` / `pointercancel`) drive stick and Attack so two thumbs work.
- Sliding off the stick pad releases held directions. Do not keep moving after the thumb leaves the pad.
- Phone landscape hides the desktop `header` and `.statusbar`. Overlay Home, Restart, stick, Attack, and status replace them.
- `#touchStatus` and `#rotateStatus` mirror `#status`, including `Could not load …`.
- `terrain-tester.html` viewport meta becomes `width=device-width, initial-scale=1.0, viewport-fit=cover`.
- `body.terrain-tester` uses `height: 100dvh` with `height: 100vh` as the fallback line above it. Safe-area insets are applied on the stage padding and overlay positions, not as extra body padding.
- Keyboard still works in phone landscape. Portrait ignores movement keys.
- Square phone-mode viewports (`width === height`) count as landscape.

## File structure

- Create: `src/features/terrain/terrain.touch.js` — play-mode choice, stick math, held-key tracking, DOM pointer binding, release-all.
- Create: `tests/features/terrain/touch.test.js` — stick math, key tracking, dead-wolf ignore, play-mode choice.
- Modify: `src/features/terrain/terrain.state.js` — `paused` flag and early return in `updateTerrain`.
- Modify: `tests/features/terrain/state.test.js` — pause coverage; keep existing tests.
- Modify: `terrain-tester.html` — viewport-fit, rotate overlay, stick, Attack, phone top bar, phone status.
- Modify: `src/features/terrain/terrain.css` — overlay placement, stick, Attack, portrait screen, phone stage padding.
- Modify: `src/styles/global.css` — phone landscape/portrait chrome, `100dvh`, hidden desktop header/status.
- Modify: `src/features/terrain/terrain.main.js` — choose mode, wire touch, ignore map clicks on phone, pause/resume, release keys.
- Modify: `src/features/terrain/terrain.view.js` — no drawing changes; `fitCanvas` already reads stage padding. Call it after mode/layout changes from `main`.
- Modify: `eslint.config.js` — add browser globals used by the new code.
- Modify: `README.md` — document phone landscape controls and the portrait rotate screen.

---

### Task 1: Play-mode helper

**Files:**
- Create: `src/features/terrain/terrain.touch.js`
- Create: `tests/features/terrain/touch.test.js`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `choosePlayMode({ coarsePointer, width, height })` → `'desktop' | 'phone-landscape' | 'phone-portrait'`

- [ ] **Step 1: Write the failing test**

Create `tests/features/terrain/touch.test.js`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/features/terrain/touch.test.js`

Expected: FAIL with `Cannot find module` or `does not provide an export named 'choosePlayMode'`.

- [ ] **Step 3: Write minimal implementation**

Create `src/features/terrain/terrain.touch.js`:

```js
export function choosePlayMode({ coarsePointer, width, height }) {
  if (!coarsePointer) return 'desktop';
  if (height > width) return 'phone-portrait';
  return 'phone-landscape';
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/features/terrain/touch.test.js`

Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add tests/features/terrain/touch.test.js src/features/terrain/terrain.touch.js
git commit -m "Add play-mode choice for desktop, phone landscape, and phone portrait."
```

---

### Task 2: Stick dead zone and 8-direction snap

**Files:**
- Modify: `src/features/terrain/terrain.touch.js`
- Modify: `tests/features/terrain/touch.test.js`

**Interfaces:**
- Consumes: nothing from Task 1 besides the same module file
- Produces:
  - `STICK_DEAD_ZONE` = `0.2`
  - `stickKeys(dx, dy, radius)` → `string[]` of `'w' | 'a' | 's' | 'd'`, length 0, 1, or 2

- [ ] **Step 1: Write the failing tests**

Append to `tests/features/terrain/touch.test.js`:

```js
import { choosePlayMode, stickKeys } from '../../../src/features/terrain/terrain.touch.js';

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
```

Keep the existing `choosePlayMode` import by merging it into the single import shown above.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/features/terrain/touch.test.js`

Expected: FAIL with `does not provide an export named 'stickKeys'`.

- [ ] **Step 3: Write minimal implementation**

Add to `src/features/terrain/terrain.touch.js`:

```js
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
```

Sector table uses screen coordinates: `atan2(dy, dx)` is 0 to the right and increases downward. After choosing the sector, reorder diagonal keys so the stronger axis is last.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/features/terrain/touch.test.js`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add tests/features/terrain/touch.test.js src/features/terrain/terrain.touch.js
git commit -m "Snap the virtual stick to WASD directions outside a 20% dead zone."
```

---

### Task 3: Held-direction tracker

**Files:**
- Modify: `src/features/terrain/terrain.touch.js`
- Modify: `tests/features/terrain/touch.test.js`

**Interfaces:**
- Consumes: `stickKeys(dx, dy, radius)`
- Produces:
  - `createStickTracker({ onKeyDown, onKeyUp, canMove })`
  - tracker methods: `applyKeys(keys)`, `releaseAll()`, `heldKeys()`
  - `canMove` is `() => boolean`. When it returns false, `applyKeys` releases every held key and presses nothing.

- [ ] **Step 1: Write the failing tests**

Append to `tests/features/terrain/touch.test.js` and add `createStickTracker` to the import:

```js
import {
  choosePlayMode,
  createStickTracker,
  stickKeys,
} from '../../../src/features/terrain/terrain.touch.js';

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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/features/terrain/touch.test.js`

Expected: FAIL with `does not provide an export named 'createStickTracker'`.

- [ ] **Step 3: Write minimal implementation**

Add to `src/features/terrain/terrain.touch.js`:

```js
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/features/terrain/touch.test.js`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add tests/features/terrain/touch.test.js src/features/terrain/terrain.touch.js
git commit -m "Track virtual-stick keys and release them on lift or death."
```

---

### Task 4: Pause the match in portrait

**Files:**
- Modify: `src/features/terrain/terrain.state.js`
- Modify: `tests/features/terrain/state.test.js`

**Interfaces:**
- Consumes: existing `createTerrainState`, `handleKeyDown`, `updateTerrain`
- Produces:
  - `createTerrainState()` includes `paused: false`
  - `setMatchPaused(state, paused)` sets `state.paused` to the boolean
  - `updateTerrain(state, dt)` returns immediately when `state.paused` is true
  - `resetMatch(state)` sets `state.paused` back to `false`

- [ ] **Step 1: Write the failing tests**

In `tests/features/terrain/state.test.js`, add `setMatchPaused` and `updateTerrain` to the import from `terrain.state.js`, then append:

```js
  it('starts unpaused', () => {
    const state = createTerrainState();
    assert.equal(state.paused, false);
  });

  it('does not move the wolf while the match is paused', () => {
    const state = createTerrainState();
    handleKeyDown(state, 'd');
    setMatchPaused(state, true);
    const x = state.wolf.x;
    updateTerrain(state, 0.05);
    assert.equal(state.wolf.x, x);
    assert.equal(state.paused, true);
  });

  it('clears pause when the match resets', () => {
    const state = createTerrainState();
    setMatchPaused(state, true);
    resetMatch(state);
    assert.equal(state.paused, false);
  });
```

The import block should become:

```js
import {
  createTerrainState,
  desiredPilgrimCount,
  handleKeyDown,
  resetMatch,
  setMatchPaused,
  startAttack,
  updateTerrain,
} from '../../../src/features/terrain/terrain.state.js';
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/features/terrain/state.test.js`

Expected: FAIL with `does not provide an export named 'setMatchPaused'` or `state.paused` is `undefined`.

- [ ] **Step 3: Write minimal implementation**

In `createTerrainState()`, add `paused: false` next to `lastTime: 0`.

In `resetMatch(state)`, add `state.paused = false;` after `state.lastTime = 0;`.

Add:

```js
export function setMatchPaused(state, paused) {
  state.paused = !!paused;
}
```

At the start of `updateTerrain`:

```js
export function updateTerrain(state, dt) {
  if (state.paused) return;
  updateWolf(state, dt);
  state.pack.forEach((member) => updatePackMember(state, member, dt));
  separatePack(state);
  state.pilgrims.forEach((pilgrim) => updatePilgrim(state, pilgrim, dt));
  state.pilgrims = state.pilgrims.filter((pilgrim) => pilgrim.phase !== 'joined');
  for (let i = state.pendingSpawns.length - 1; i >= 0; i--) {
    state.pendingSpawns[i] -= dt;
    if (state.pendingSpawns[i] <= 0) {
      state.pendingSpawns.splice(i, 1);
      spawnReplacementPilgrim(state);
    }
  }
  updateBullets(state, dt);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/features/terrain/state.test.js`

Expected: PASS, including the three original tests.

Also run: `npm test`

Expected: PASS for geometry, collision, state, and touch tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/terrain/terrain.state.js tests/features/terrain/state.test.js
git commit -m "Pause terrain simulation so portrait mode can freeze the match."
```

---

### Task 5: Terrain page markup

**Files:**
- Modify: `terrain-tester.html`

**Interfaces:**
- Consumes: none
- Produces DOM ids later tasks query:
  - `#rotatePrompt`, `#rotateStatus`
  - `#touchHud`, `#touchRestartBtn`, `#stickPad`, `#stickKnob`, `#attackBtn`, `#touchStatus`
  - existing `#view`, `#restartBtn`, `#status`

- [ ] **Step 1: Update the viewport meta**

In `terrain-tester.html`, replace the viewport tag with:

```html
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
```

- [ ] **Step 2: Add overlays after the status bar**

Keep the existing header, stage, canvas, status bar, Home link, and `#restartBtn`. After `<div class="statusbar">...</div>` and before the module script, insert:

```html
    <div id="touchHud" class="touch-hud" hidden>
      <div class="touch-top">
        <a href="./index.html">Home</a>
        <button type="button" id="touchRestartBtn" class="primary">Restart</button>
      </div>
      <div id="touchStatus" class="touch-status">Loading…</div>
      <div id="stickPad" class="stick-pad" aria-label="Move">
        <div id="stickKnob" class="stick-knob"></div>
      </div>
      <button type="button" id="attackBtn" class="attack-btn">Attack</button>
    </div>

    <div id="rotatePrompt" class="rotate-prompt" hidden>
      <div class="rotate-phone" aria-hidden="true"></div>
      <p class="rotate-title">Rotate your phone</p>
      <p class="rotate-copy">Turn the phone sideways to walk the woods.</p>
      <a href="./index.html">Home</a>
      <p id="rotateStatus" class="rotate-status">Loading…</p>
    </div>
```

`hidden` keeps desktop markup inert until `terrain.main.js` chooses a phone mode.

- [ ] **Step 3: Confirm desktop markup is unchanged in meaning**

Open `terrain-tester.html` and verify these still exist exactly:

- `.hint` text `W up · S down · A left · D right · Left click attack`
- header link `Home` to `./index.html`
- `#restartBtn`
- `#view` canvas
- `#status` and `#help`

- [ ] **Step 4: Commit**

```bash
git add terrain-tester.html
git commit -m "Add terrain tester markup for the stick, Attack button, and rotate screen."
```

---

### Task 6: Phone landscape and portrait CSS

**Files:**
- Modify: `src/styles/global.css`
- Modify: `src/features/terrain/terrain.css`

**Interfaces:**
- Consumes: body classes `play-desktop`, `play-phone-landscape`, `play-phone-portrait` that Task 8 will set
- Produces: layout rules for those three classes. Desktop appearance stays the current header, 76/56/128 stage padding, and status bar.

- [ ] **Step 1: Make the terrain page fill the visible viewport**

In `src/styles/global.css`, after the existing `body { ... height: 100vh; ... }` rule, add:

```css
  body.terrain-tester {
    height: 100vh;
    height: 100dvh;
  }
```

Keep the original `body` rule so the home page and sprite tester stay unchanged.

- [ ] **Step 2: Hide desktop chrome in phone modes**

Append to `src/styles/global.css`:

```css
@layer utilities {
  body.play-phone-landscape header,
  body.play-phone-portrait header,
  body.play-phone-landscape .statusbar,
  body.play-phone-portrait .statusbar {
    display: none;
  }
}
```

If a `@layer utilities` block already exists, add these selectors inside it instead of creating a second utilities layer.

- [ ] **Step 3: Add overlay, stick, Attack, and rotate styles**

Append to `src/features/terrain/terrain.css` inside `@layer components`:

```css
  .terrain-tester.play-phone-landscape,
  .terrain-tester.play-phone-portrait {
    touch-action: none;
    user-select: none;
  }

  .terrain-tester.play-phone-landscape .stage,
  .terrain-tester.play-phone-portrait .stage {
    padding: calc(8px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right))
      calc(8px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));
  }

  .terrain-tester .touch-hud,
  .terrain-tester .rotate-prompt {
    display: none;
  }

  .terrain-tester.play-phone-landscape .touch-hud {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 4;
    pointer-events: none;
  }

  .terrain-tester .touch-top,
  .terrain-tester .stick-pad,
  .terrain-tester .attack-btn,
  .terrain-tester .touch-status,
  .terrain-tester .rotate-prompt a {
    pointer-events: auto;
  }

  .terrain-tester .touch-top {
    position: absolute;
    top: calc(8px + env(safe-area-inset-top));
    left: calc(8px + env(safe-area-inset-left));
    right: calc(8px + env(safe-area-inset-right));
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: 36px;
  }

  .terrain-tester .touch-status {
    position: absolute;
    left: 50%;
    bottom: calc(8px + env(safe-area-inset-bottom));
    transform: translateX(-50%);
    max-width: min(70vw, 520px);
    padding: 4px 8px;
    border-radius: var(--radius-md);
    background: rgba(16, 20, 28, 0.72);
    color: var(--muted);
    font-size: 11px;
    text-align: center;
    pointer-events: none;
  }

  .terrain-tester .stick-pad {
    position: absolute;
    left: calc(12px + env(safe-area-inset-left));
    bottom: calc(12px + env(safe-area-inset-bottom));
    width: 128px;
    height: 128px;
    border-radius: 50%;
    background: rgba(20, 26, 36, 0.45);
    border: 2px solid rgba(230, 233, 239, 0.35);
  }

  .terrain-tester .stick-knob {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 52px;
    height: 52px;
    margin: -26px 0 0 -26px;
    border-radius: 50%;
    background: rgba(230, 233, 239, 0.7);
  }

  .terrain-tester .attack-btn {
    position: absolute;
    right: calc(16px + env(safe-area-inset-right));
    bottom: calc(28px + env(safe-area-inset-bottom));
    width: 72px;
    height: 72px;
    border-radius: 50%;
    font-size: 14px;
    font-weight: 700;
  }

  .terrain-tester.play-phone-portrait .rotate-prompt {
    display: flex;
    position: fixed;
    inset: 0;
    z-index: 5;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: calc(24px + env(safe-area-inset-top)) 24px calc(24px + env(safe-area-inset-bottom));
    background: #070b14;
    text-align: center;
  }

  .terrain-tester .rotate-title {
    margin: 0;
    font-size: 28px;
    font-weight: 700;
  }

  .terrain-tester .rotate-copy,
  .terrain-tester .rotate-status {
    margin: 0;
    color: var(--muted);
  }

  .terrain-tester .rotate-phone {
    width: 42px;
    height: 72px;
    border: 3px solid var(--text);
    border-radius: 8px;
    transform: rotate(90deg);
    margin-bottom: 12px;
  }
```

Desktop rules must still hide `.touch-hud` and `.rotate-prompt` because those elements use `display: none` unless a phone class is present. The HTML `hidden` attribute is a second guard.

- [ ] **Step 4: Format the edited files**

Run: `npx prettier --write src/styles/global.css src/features/terrain/terrain.css terrain-tester.html`

Then run: `npm run format:check`

Expected: Prettier reports all matched files use Prettier code style.

- [ ] **Step 5: Commit**

```bash
git add src/styles/global.css src/features/terrain/terrain.css terrain-tester.html
git commit -m "Lay out phone landscape overlays and the portrait rotate screen."
```

---

### Task 7: Bind stick and Attack pointer events

**Files:**
- Modify: `src/features/terrain/terrain.touch.js`
- Modify: `eslint.config.js`

**Interfaces:**
- Consumes: `stickKeys`, `createStickTracker`
- Produces:
  - `bindTouchControls({ stickEl, knobEl, attackEl, onKeyDown, onKeyUp, onAttack, canMove, canAttack })` → `{ releaseAll, destroy }`
  - `canMove` / `canAttack` are `() => boolean`
  - Stick and Attack use separate `pointerId`s
  - `releaseAll()` clears stick keys and knob offset

- [ ] **Step 1: Add the DOM binder**

Add to `src/features/terrain/terrain.touch.js`:

```js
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
  }

  return { releaseAll, destroy };
}
```

`stickKeys` already returns `[]` in the dead zone, so a resting thumb recenters movement through `applyKeys([])`.

- [ ] **Step 2: Allow the new browser globals in ESLint**

In `eslint.config.js`, add these globals:

```js
        matchMedia: 'readonly',
        PointerEvent: 'readonly',
```

Keep the existing globals.

- [ ] **Step 3: Re-run unit tests and lint**

Run: `npm test`

Expected: PASS. DOM binder is not unit-tested; stick math tests still pass.

Run: `npm run lint`

Expected: no ESLint errors.

- [ ] **Step 4: Commit**

```bash
git add src/features/terrain/terrain.touch.js eslint.config.js
git commit -m "Bind pointer events for the virtual stick and Attack button."
```

---

### Task 8: Wire play modes in terrain.main.js

**Files:**
- Modify: `src/features/terrain/terrain.main.js`

**Interfaces:**
- Consumes:
  - `choosePlayMode`, `bindTouchControls` from `terrain.touch.js`
  - `handleKeyDown`, `handleKeyUp`, `startAttack`, `resetMatch`, `setMatchPaused`, `updateTerrain`, `statusText`
  - `fitCanvas`
  - DOM ids from Task 5
- Produces: a running terrain page that switches among `desktop`, `phone-landscape`, and `phone-portrait`

- [ ] **Step 1: Replace `terrain.main.js` with the wired version**

Write `src/features/terrain/terrain.main.js`:

```js
import { normalizeKey } from '../../lib/keys.js';
import { loadTerrainAssets } from './terrain.assets.js';
import {
  createTerrainState,
  getPublicState,
  handleKeyDown,
  handleKeyUp,
  resetMatch,
  setMatchPaused,
  startAttack,
  statusText,
  updateTerrain,
} from './terrain.state.js';
import { bindTouchControls, choosePlayMode } from './terrain.touch.js';
import { createTerrainView, fitCanvas } from './terrain.view.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const touchStatusEl = document.getElementById('touchStatus');
const rotateStatusEl = document.getElementById('rotateStatus');
const restartBtn = document.getElementById('restartBtn');
const touchRestartBtn = document.getElementById('touchRestartBtn');
const touchHud = document.getElementById('touchHud');
const rotatePrompt = document.getElementById('rotatePrompt');
const stickPad = document.getElementById('stickPad');
const stickKnob = document.getElementById('stickKnob');
const attackBtn = document.getElementById('attackBtn');

const state = createTerrainState();
let view = null;
let playMode = 'desktop';
let touchControls = null;

function viewportSize() {
  const viewport = window.visualViewport;
  if (viewport) return { width: viewport.width, height: viewport.height };
  return { width: window.innerWidth, height: window.innerHeight };
}

function coarsePointer() {
  return window.matchMedia('(pointer: coarse)').matches;
}

function writeStatus(text) {
  statusEl.textContent = text;
  if (touchStatusEl) touchStatusEl.textContent = text;
  if (rotateStatusEl) rotateStatusEl.textContent = text;
}

function releaseHeldDirections() {
  ['w', 'a', 's', 'd'].forEach((key) => handleKeyUp(state, key));
  if (touchControls) touchControls.releaseAll();
}

function applyPlayMode() {
  const size = viewportSize();
  playMode = choosePlayMode({
    coarsePointer: coarsePointer(),
    width: size.width,
    height: size.height,
  });

  document.body.classList.remove('play-desktop', 'play-phone-landscape', 'play-phone-portrait');
  document.body.classList.add('play-' + playMode);

  const phoneLandscape = playMode === 'phone-landscape';
  const phonePortrait = playMode === 'phone-portrait';
  touchHud.hidden = !phoneLandscape;
  rotatePrompt.hidden = !phonePortrait;

  if (phonePortrait) {
    releaseHeldDirections();
    setMatchPaused(state, true);
  } else {
    setMatchPaused(state, false);
  }

  fitCanvas(canvas, state);
}

function restart() {
  releaseHeldDirections();
  resetMatch(state);
  if (playMode === 'phone-portrait') setMatchPaused(state, true);
  canvas.focus();
}

function setupTouch() {
  try {
    touchControls = bindTouchControls({
      stickEl: stickPad,
      knobEl: stickKnob,
      attackEl: attackBtn,
      onKeyDown(key) {
        if (playMode !== 'phone-landscape') return;
        handleKeyDown(state, key);
      },
      onKeyUp(key) {
        handleKeyUp(state, key);
      },
      onAttack() {
        if (playMode !== 'phone-landscape') return;
        startAttack(state);
      },
      canMove() {
        return playMode === 'phone-landscape' && !state.wolf.dead;
      },
      canAttack() {
        return playMode === 'phone-landscape' && !state.wolf.dead;
      },
    });
  } catch {
    touchControls = null;
  }
}

loadTerrainAssets({
  onError(label) {
    writeStatus('Could not load ' + label);
  },
  onReady(images) {
    view = createTerrainView({
      ctx,
      statusEl: { set textContent(value) { writeStatus(value); } },
      images,
    });
    fitCanvas(canvas, state);
    canvas.focus();
    requestAnimationFrame(tick);
  },
});

function tick(now) {
  if (!state.lastTime) state.lastTime = now;
  const dt = Math.min(0.05, (now - state.lastTime) / 1000);
  state.lastTime = now;
  updateTerrain(state, dt);
  if (view) {
    view.setStatus(statusText(state));
    view.draw(state);
  }
  requestAnimationFrame(tick);
}

window.addEventListener('resize', applyPlayMode);
window.addEventListener('orientationchange', applyPlayMode);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', applyPlayMode);
}
applyPlayMode();
setupTouch();

window.addEventListener('keydown', (event) => {
  if (playMode === 'phone-portrait') return;
  const key = normalizeKey(event);
  if (!handleKeyDown(state, key)) return;
  event.preventDefault();
});

window.addEventListener('keyup', (event) => {
  const key = normalizeKey(event);
  if (!handleKeyUp(state, key)) return;
  event.preventDefault();
});

canvas.addEventListener('mousedown', (event) => {
  if (playMode !== 'desktop') return;
  if (event.button !== 0) return;
  event.preventDefault();
  canvas.focus();
  startAttack(state);
});

restartBtn.addEventListener('click', restart);
touchRestartBtn.addEventListener('click', restart);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseHeldDirections();
});
window.addEventListener('pagehide', releaseHeldDirections);

window.__terrainTester = {
  restart,
  getState() {
    return getPublicState(state);
  },
};
```

Notes for the implementer:

- `createTerrainView` writes status through `statusEl.textContent`. The setter object keeps `#status`, `#touchStatus`, and `#rotateStatus` in sync, including load errors if `onReady` never fires. `onError` already calls `writeStatus`.
- Phone map clicks are ignored because `mousedown` returns unless `playMode === 'desktop'`.
- Portrait keydown returns before `handleKeyDown`.
- `tick` still draws while paused so the frozen fight stays visible under the rotate screen if CSS ever fails; the rotate screen covers it in the normal portrait path.
- If `bindTouchControls` throws, `touchControls` stays `null` and desktop keyboard/mouse still work.

- [ ] **Step 2: Format, lint, and unit-test**

Run: `npx prettier --write src/features/terrain/terrain.main.js src/features/terrain/terrain.touch.js`

Run: `npm run lint`

Expected: no errors.

Run: `npm test`

Expected: PASS.

- [ ] **Step 3: Desktop browser check**

Run: `npm start`

Open `http://127.0.0.1:8765/terrain-tester.html` in a desktop browser with a mouse.

Confirm:

- Header, keyboard hint, padded stage, and status bar are visible.
- Stick, Attack, and rotate screen are hidden.
- WASD walks. Left click attacks. Restart resets the match.

- [ ] **Step 4: Commit**

```bash
git add src/features/terrain/terrain.main.js
git commit -m "Wire phone play modes, touch controls, and portrait pause into the terrain tester."
```

---

### Task 9: README and full verification

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: finished terrain tester behavior from Tasks 1–8
- Produces: README notes for phone play; a completed spec checklist

- [ ] **Step 1: Document phone play in the README**

In `README.md`, under **Terrain tester**, after the Restart paragraph, add:

```md
On an iPhone, turn the phone sideways. A stick on the bottom left walks in the same 8 directions as WASD. Attack on the bottom right swings. Home and Restart sit in a thin bar over the map. If the phone is upright, the page asks you to rotate it and the match pauses. A computer still uses WASD and left click.
```

Do not change the home-page or sprite-tester sections except if a sentence currently claims the terrain tester is keyboard-only. If such a sentence exists, add that iPhone landscape uses the stick and Attack.

- [ ] **Step 2: Run the automated checks**

Run:

```powershell
npm test
npm run lint
npm run format:check
```

Expected: all three succeed.

- [ ] **Step 3: Desktop browser checks**

With `npm start` running, open `http://127.0.0.1:8765/terrain-tester.html`.

- WASD walks, including diagonals.
- Left click attacks.
- Restart resets wolf, pack, pilgrims, kills, and bullets.
- Stick, Attack, and rotate screen stay hidden.
- Narrowing the desktop window does not show touch controls.

- [ ] **Step 4: iPhone-sized landscape checks**

Open Chrome DevTools, turn on the device toolbar, choose an iPhone preset, rotate to landscape, and reload `http://127.0.0.1:8765/terrain-tester.html`. In the console, confirm `matchMedia('(pointer: coarse)').matches === true`. Phone mode must come from that coarse-pointer match, not from window width. Confirm:

- Keyboard hints and the desktop header are hidden.
- The 16:9 map fills most of the screen with about 8px padding.
- Stick walks up, down, left, right, and diagonals.
- Attack swings in the facing direction.
- Stick and Attack work together.
- Tapping the map does not attack.
- Restart resets the match.
- Status remains readable and does not sit under Safari chrome.

- [ ] **Step 5: Portrait and rotate-back checks**

Rotate the emulated phone to portrait.

- Copy reads “Rotate your phone” and “Turn the phone sideways to walk the woods.”
- Home opens `index.html`.
- The wolf stops. Pilgrims do not keep attacking.
- Stick and Attack do nothing.

Rotate back to landscape.

- The rotate screen hides.
- Overlay controls return.
- Play resumes from the paused positions.

- [ ] **Step 6: Commit**

```bash
git add README.md
git commit -m "Document iPhone landscape play and the portrait rotate screen."
```

---

## Spec coverage

- Landscape stick + Attack: Tasks 2, 3, 5, 6, 7, 8
- Map large enough to see the fight: Task 6 phone padding and overlay layout
- Portrait rotate prompt, no play, pause: Tasks 4, 5, 6, 8
- Desktop WASD and left click, no overlay: Tasks 5, 6, 8, 9
- Coarse pointer vs mouse: Tasks 1, 8
- Safe-area and visible viewport: Tasks 5, 6, 8
- Dead zone, 8 directions, facing, thumb lift: Tasks 2, 3, 7
- Map tap does not attack on phone: Task 8
- Touch feeds existing key handlers: Tasks 3, 7, 8
- Release on cancel, portrait, page hide, Restart: Tasks 7, 8
- Dead wolf ignores stick and Attack: Tasks 3, 8
- Load error still visible: Tasks 5, 8
- Touch setup failure leaves desktop input working: Task 8
- Unit tests and browser checks: Tasks 1–4 and 9
