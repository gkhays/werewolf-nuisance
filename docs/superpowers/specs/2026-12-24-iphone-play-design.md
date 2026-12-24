# iPhone play design

Make the terrain tester playable on an iPhone with touch only. Desktop play stays on WASD and left click.

## Goal

A player on an iPhone can walk, attack, restart, and see the fight using only touch. The home page and sprite tester are out of scope.

Success means:

- Landscape iPhone play works with a virtual stick and an Attack button.
- The map is large enough to see the fight.
- Portrait shows a rotate prompt and does not allow play.
- A computer still uses WASD and left click, with no touch overlay.

## Decisions

- Full touch play is required. Layout-only changes are not enough.
- Play is landscape only.
- Portrait shows a rotate screen and waits.
- Desktop keeps keyboard and mouse. Touch controls are added for the phone.
- Movement uses a virtual stick. Attack uses a dedicated button.
- Overlay controls sit on top of a full-screen map.

## Play modes

The terrain page has three modes.

Phone mode is on when the primary pointer is coarse, as on an iPhone. A computer with a mouse stays in desktop mode, even if the window is narrow.

**Desktop.** Phone mode is off. Show the current header, keyboard hints, padded stage, and status bar. WASD walks. Left click attacks. Stick and Attack stay hidden.

**Phone landscape.** Phone mode is on and width is greater than height. Hide keyboard hints. Use 8px stage padding, plus the iPhone safe-area insets, so the 16:9 map fills most of the screen and controls stay clear of the notch and home indicator. Use the visible viewport height so Safari’s browser chrome does not clip the status or controls. Show overlay controls: a thin top bar with Home and Restart, a stick at the bottom left, Attack at the bottom right, and a small status overlay.

**Phone portrait.** Phone mode is on and height is greater than width. Show a full-screen rotate prompt: “Rotate your phone” and “Turn the phone sideways to walk the woods.” Home stays available. The stick, Attack, map input, and movement keys do nothing. The match simulation pauses, so pilgrims cannot attack while the phone is upright.

If orientation is unclear, a taller-than-wide phone-mode screen is portrait and a wider-than-tall phone-mode screen is landscape.

## Landscape layout

Use overlay controls.

- The map fills the landscape screen.
- Home and Restart sit in a thin top bar over the map.
- The stick sits on the bottom-left corner.
- Attack sits on the bottom-right corner.
- Status stays visible as a small overlay.

Thumbs may cover the map corners. Map size matters more than keeping those corners clear.

## Portrait screen

The rotate screen covers play. Copy is “Rotate your phone” and “Turn the phone sideways to walk the woods.” A simple landscape-phone cue is enough. Home remains a link back to `index.html`.

Rotating to landscape starts or resumes play with overlay controls. Rotating back to portrait shows the rotate screen again, releases any held directions, and pauses the match.

## Touch controls

**Stick.** The left pad is a virtual stick. A dead zone of 20% of the stick radius ignores a resting thumb. Outside the dead zone, the stick snaps to the same 8 directions as WASD, including diagonals. Facing follows the stick the same way it follows the last direction key. Lifting the thumb, or sliding off the pad, stops the wolf.

**Attack.** The right button calls the same `startAttack` path as a left click. The wolf attacks in the facing direction, and movement waits until the swing finishes. Stick and Attack work together on two thumbs. On a phone, tapping the map does not attack.

**Other controls.** Restart resets the match. Home returns to the landing page.

**Desktop.** Touch overlay controls stay hidden. Map click still attacks.

## Code structure

Keep game rules in `src/features/terrain/terrain.state.js`. Touch does not add a second movement system. It feeds the same direction keys the keyboard already uses.

- `terrain-tester.html` gains the rotate overlay, stick, and Attack button. Home and Restart stay.
- `src/features/terrain/terrain.touch.js` owns stick tracking, the dead zone, 8-direction snapping, Attack presses, and releasing held directions.
- `src/features/terrain/terrain.main.js` chooses the play mode, wires touch into `handleKeyDown`, `handleKeyUp`, and `startAttack`, and ignores map clicks on a touch phone.
- `src/features/terrain/terrain.css` and `src/styles/global.css` handle phone landscape padding, overlay placement, hidden keyboard hints, and the portrait screen.
- `src/features/terrain/terrain.view.js` still scales the 16:9 canvas. Phone landscape uses the smaller padding. Resize or orientation change refits the canvas and shows or hides the rotate screen.

## Data flow

1. The page chooses desktop, phone landscape, or phone portrait.
2. The stick reports a thumb position.
3. The touch module converts that into at most two direction keys, such as `w` and `d` for up-right. It presses newly needed keys and releases keys that are no longer held.
4. Those keys go through `handleKeyDown` and `handleKeyUp`. Existing state code updates facing, walking, and tree collision.
5. Attack calls `startAttack`. Restart calls the existing reset.
6. Each animation frame updates and draws as it does today.
7. Orientation or resize refits the canvas and switches the rotate screen. Returning to portrait releases every held direction and pauses the match. Returning to landscape resumes the match.

## Error handling

- Thumb lift, slide-off, touch cancel, portrait rotate, page hide, or Restart releases every held direction.
- Stick and Attack track separate fingers.
- A dead wolf ignores stick movement and Attack, matching keyboard rules. Game Over still uses Restart.
- Asset load failure still shows `Could not load …`. Touch controls do not hide that message.
- If touch setup fails on a computer, WASD and left click still work.

## Testing

**Unit tests.** Cover stick math without a browser: dead zone, 8 directions, diagonals, key release on thumb lift, and ignored input while the wolf is dead. Keep the existing terrain state tests.

**Browser checks.**

- Desktop: WASD, left click, and Restart still work. Stick and Attack stay hidden.
- iPhone-sized landscape: the map fills most of the screen, the stick walks in 8 directions, Attack swings, and Restart resets the match.
- Portrait: the rotate screen appears, the wolf stops, and Home still works.
- Rotate back to landscape: play resumes.

**Out of scope.** Real-device farms, sprite-tester mobile work, and a home-page redesign.

## Non-goals

- Analog stick movement
- Tap-to-walk or tap-to-attack on the map
- Portrait play
- Replacing desktop keyboard and mouse
- On-screen D-pad
