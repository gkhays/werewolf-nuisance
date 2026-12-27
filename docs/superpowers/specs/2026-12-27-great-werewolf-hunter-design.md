# Great werewolf hunter

After 20 pilgrim kills, the villagers call in a great werewolf hunter. The hunter joins the alarm hunt as a unique boss. Killing the hunter does not end the match and does not summon a second hunter.

## Goal

The player still hunts pilgrims through the existing 1 / 2 / 5 waves. When the 20th pilgrim falls, one hunter arrives and fights beside those five pilgrims. The hunter is male or female at random, uses new sprites, and stays dead for the rest of the match.

Success means:

- No hunter appears before 20 pilgrim kills.
- At 20 kills, one hunter joins the hunt. Hunt size stays 5.
- The hunter shoots faster silver at range and swings in melee.
- The hunter attacks any living werewolf: the player, the player pack, and grays.
- Three melee hits drop the hunter, with a short hurt flash between hits.
- A dead hunter stays down. Later kills do not summon another hunter.
- Restart clears the hunter and the summoned flag.

## Decisions

- The hunter is a dedicated actor on `state.hunter`, not a pilgrim and not a match-mode change.
- The hunter does not count toward `desiredPilgrimCount()`.
- Killer identity does not matter. Player, pack, and gray melee can all wound the hunter.
- Spawn grace matches replacement pilgrims: the hunter cannot be hit during grace.
- Hunter silver uses `state.bullets` with `from: 'hunter'` and a faster speed. Pilgrim bullets stay unchanged.
- One silver hit or hunter melee hit still kills a werewolf. Player death is still the only Game Over.
- A dead hunter plays a death animation and remains a corpse. No transform, pack join, ghost, or skeleton.
- Hunter death does not increment `pilgrimKills` and does not queue a replacement pilgrim.
- Trees block hunter walking, line of sight, and shots, same as pilgrims.
- Hurt feedback is a short flash. Hits during the flash still count.
- `?wolf=gray` still recolors only the player.

## Arrival

`HUNTER_KILLS` is 20. When `hitPilgrim()` raises `pilgrimKills` to 20 or more and `hunterSummoned` is false:

1. Set `hunterSummoned` to true.
2. Pick a spawn with `pickSpawnSpot()`.
3. Create the hunter with a 50/50 male or female variant.
4. Set spawn grace to `SPAWN_GRACE`.

`updateTerrain()` updates a present hunter after pilgrims and before bullets. `resetMatch()` sets `hunter` to null, `hunterSummoned` to false, and `pilgrimKills` to 0.

## Combat

Hunter numbers:

- Health: 3
- Speed: faster than `PILGRIM_SPEED`, slower than the player
- Lock range: longer than `LOCK_RANGE`
- Aim time: shorter than the pilgrim 1.15s aim
- Bullet speed: faster than `BULLET_SPEED`
- Melee: same range, facing slack, and attack frames 1–2 as wolves

Each tick the living hunter chooses the nearest living werewolf with line of sight. If that wolf is in melee range, the hunter swings. Else if the wolf is in lock range, the hunter aims and fires. If no wolf is visible, the hunter walks the pilgrim patrol.

Pack and gray AI treat a living hunter as prey when the hunter is visible and inside hunt range. Spawn threat checks include a living hunter.

Player, pack, and gray swings that land on the hunter remove 1 health and start the hurt flash. At 0 health the hunter dies.

## Death, HUD, restart

At 0 health the hunter is `dead`, plays death frames, and stays as a corpse. The alarm hunt continues. `hunterSummoned` stays true.

`statusText()` adds `Hunter: 3`, `Hunter: 2`, or `Hunter: 1` while the hunter lives, and `Hunter: down` after death. Before summon, status text stays unchanged. `getPublicState()` exposes hunter health, variant, summoned flag, and dead flag.

## Art and drawing

`assets/hunter/` and `assets/hunter-female/` hold 64×64 frames for idle, walk, attack, shoot, hurt, and death in four directions. Runtime loads packed sheets through `ASSET_PATHS`. A tool under `tools/` may start from pilgrim frames, then the hunter look is made distinct: darker leather, a hunter hat or hood, and a clearer weapon silhouette.

The view y-sorts the hunter with other actors. Canopy cover still hides anyone behind a tree. While the hurt flash is active, the hunter sprite is tinted.

Sheet layout, left to right: idle 0–1, walk 0–3, attack 0–3, shoot 0–3. Death uses a separate 4-frame sheet. Hurt frames exist for the flash; the view may also tint.

## Code structure

- `src/features/terrain/actors.js` — `createHunter()`
- `src/features/terrain/constants.js` — `HUNTER_KILLS` and hunter combat numbers; hunter asset paths
- `src/features/terrain/terrain.state.js` — summon, update, melee, bullets, reset, status, public state
- `src/features/terrain/terrain.assets.js` — load hunter sheets
- `src/features/terrain/terrain.view.js` — draw and y-sort the hunter
- `README.md` — document the 20-kill hunter

## Testing

Unit tests in `tests/features/terrain/hunter.test.js` and hunter sprite checks:

- No hunter at 0, 3, 10, or 19 kills
- One hunter at 20 kills, hunt size still 5
- Variant is male or female
- Three melee hits to kill, with a hurt flash
- Hunter silver and melee can kill the player, pack, and gray wolves
- Trees block hunter sight and shots
- Hunter stays dead; later kills do not summon another
- Restart clears the hunter and summoned flag
- Male and female hunter assets exist

## Non-goals

- Win screen for killing the hunter
- Second hunter or hunter respawn
- Hunter conversion into a werewolf
- Changing the 3-kill and 10-kill pilgrim waves
