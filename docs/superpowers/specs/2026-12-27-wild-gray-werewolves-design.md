# Wild gray werewolves

When the player pack is full, overflow kills become wild gray werewolves instead of ghosts. A lone gray attacks everyone. Two or more form a rival pack. After five living grays, further kills go ghost then skeleton. Dead wolves free slots.

## Goal

The player can still turn up to five pilgrims into pack werewolves. A sixth convert (and later overflow while the player pack stays full) rises as a gray werewolf. Grays are a rival faction. After five living grays, overflow uses the old ghost and skeleton path. Killing a pack or gray wolf opens that faction’s slot again.

Success means:

- Converts 1–5 join the player pack, same as today.
- Convert 6 (player pack full) becomes a wild gray werewolf.
- One living gray hunts pilgrims, the player, the player pack, and other grays.
- Two or more living grays pack: they hunt pilgrims and the player faction, follow the oldest living gray, and do not damage each other.
- Convert 11 (both packs full) is ghost then skeleton.
- A dead pack wolf makes the next convert join the player pack first. A dead gray, with the player pack still full, makes the next convert gray.

## Decisions

- Killer identity does not matter. Slot checks are global and always prefer the player pack, then the gray pack, then ghost.
- Incoming dying or transforming pilgrims reserve the matching slot so two hits in one swing cannot overfill a pack.
- Gray wolves reuse pack movement numbers: speed, hunt range, follow distance, spacing, melee window, line of sight.
- Female overflow uses the male gray sheet. There is no female-gray art in this change.
- `?wolf=gray` still recolors only the player. Wild grays always use the gray sheets.
- No alpha marker. Gold aura is the player; brown or female is the player pack; gray is the rival pack.

## Conversion chain

On a melee kill of an alive pilgrim:

1. If living player-pack wolves plus incoming `joinsPack` pilgrims is under `PACK_CAP` (5), set `joinsPack`.
2. Else if living grays plus incoming `joinsGray` pilgrims is under 5, set `joinsGray`.
3. Else neither flag: after the death animation, ghost, then skeleton.

Death still plays first. `joinsPack` and `joinsGray` both use the existing transform animation. Then:

- `joinsPack` pushes `createPackWolf` onto `state.pack` (male or female sheets from pilgrim variant).
- `joinsGray` pushes `createPackWolf` onto `state.grays` (always drawn with gray sheets).
- Neither flag: ghost rises, corpse becomes a skeleton, replacement pilgrims spawn as today.

Dead wolves do not occupy slots. Player-pack slots refill before gray slots.

## Factions and melee

Melee uses the same range, facing slack, and attack frames (1–2) as pilgrim hits. Wolves can now hit wolves.

- Player and player pack hit pilgrims and grays. They never hit each other.
- A lone gray (fewer than 2 living grays) hits pilgrims, the player, the player pack, and other grays.
- Packed grays (2+ living) hit pilgrims, the player, and the player pack. They do not hit other grays. This is checked on each attack frame so a loner swing cannot finish-kill an ally after a second gray exists.
- A gray that dies plays the werewolf death animation and frees a gray slot.
- Game over is still only player death.
- Pilgrim bullets hit every living wolf, including grays.
- Replacement spawns treat grays as threats, same as the player and pack.

Player-pack AI hunts the nearest visible pilgrim or gray in hunt range. Grays hunt their hostile list the same way.

## Gray AI

`state.grays` is a second NPC wolf list. Actors use the same shape as pack wolves.

- **0–1 living gray:** wild. Chase the nearest hostile. Do not follow anyone.
- **2+ living grays:** packed. The oldest living gray (first living entry in `state.grays`) is the alpha and hunts. Others follow and spread around the alpha using the existing follow-slot and separate pattern.
- Separate only inside a faction. Do not separate player wolves from grays, or they cannot close to melee. Pin the player in the player group and the alpha in the gray group.
- If the alpha dies, the next oldest living gray becomes alpha. If the count drops to 1, that survivor is wild again.

## Code structure

- `src/features/terrain/actors.js` — `joinsGray: false` on pilgrims.
- `src/features/terrain/constants.js` — keep `PACK_CAP = 5`; gray pack uses the same cap (`GRAY_PACK_CAP = PACK_CAP`).
- `src/features/terrain/terrain.state.js` — `state.grays`, slot helpers, conversion, faction melee, gray update, reset, `getPublicState`, status `Gray: n`.
- `src/features/terrain/terrain.assets.js` — always load gray sheets. `?wolf=gray` swaps only the player sheet.
- `src/features/terrain/terrain.view.js` — draw `state.grays` in the y-sorted list with gray sheets.
- `README.md` — document overflow, packing at 2, ghost after 5 grays, and slot freeing.

## Testing

Unit tests in `tests/features/terrain/gray-pack.test.js`:

- Converts 1–5 join `state.pack`; the 6th joins `state.grays`; with both packs full the next kill is ghost/skeleton.
- Killing a pack member then a pilgrim refills the player pack, not gray.
- Killing a gray while the player pack is full makes the next convert gray.
- Incoming transforms reserve slots (two pilgrims hit in one swing).
- Two living grays do not melee-kill each other.
- Player melee can kill a gray; a gray melee can kill the player (`gameOver`).
- With 2+ grays, a follower moves toward an alpha follow slot.
- Reset and opening state include an empty `state.grays`.

Existing female transform tests stay valid: they still fill the player pack first.

## Non-goals

- Female gray sprites or a gray feminize/recolor tool
- Changing `PACK_CAP`, suspicion/alarm kills, or pilgrim spawn rates
- A visible gray-alpha aura
