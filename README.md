# Werewolf Nuisance

A set of sprites and proof of concept.

Vanilla HTML/CSS/JS proof of concept for a three-quarter top-down werewolf game. Frames are 64×64 pixel art with a transparent background.

The source wolf drawing is `assets/concept/simple-wolf.png`. The finished set lives in `assets/werewolf/`.

This repo is a zero-build static app. Pages live at the root and load ES modules from `src/`. Serve the folder over HTTP; `file://` cannot load modules or image assets reliably.

## Layout

```
index.html                 Home page and entry links
sprite-tester.html         Sprite animation tester
terrain-tester.html        Playable terrain tester
src/styles/                Reset, tokens, and shared layout
src/features/              Sprite tester and terrain game modules
src/lib/                   Pure helpers (geometry, keys, asset URLs)
assets/                    Runtime sprites, terrain, and trees
tools/                     Python scripts that build the art
tests/                     Unit tests for lib and terrain state
```

Game state lives in `src/features/terrain/terrain.state.js`. Canvas drawing lives in `src/features/terrain/terrain.view.js`. Sprite playback state lives in `src/features/sprite-tester/sprite-tester.state.js`.

## Run locally

From the project root:

```powershell
npm start
```

Or, without npm scripts:

```powershell
python -m http.server 8765
```

Then open:

- [http://127.0.0.1:8765/](http://127.0.0.1:8765/)
- [http://127.0.0.1:8765/terrain-tester.html](http://127.0.0.1:8765/terrain-tester.html)
- [http://127.0.0.1:8765/sprite-tester.html](http://127.0.0.1:8765/sprite-tester.html)

Leave the server running while you use a page. Stop it with `Ctrl+C`.

If something is still listening on port 8765:

```powershell
Get-NetTCPConnection -LocalPort 8765 -State Listen |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

## Scripts

```powershell
npm test
npm run lint
npm run format
npm run format:check
```

## Sprite set

Each direction has:

- 2 idle frames
- 4 walk frames
- 4 attack frames

Directions are down, up, left, and right. Individual frames are named like `idle-down-0.png`, `walk-left-2.png`, and `attack-up-3.png`.

The packed sheet is `assets/werewolf/werewolf-sheet.png` (640×256). It is 10 columns by 4 rows of 64×64 frames:

| Row | Direction |
| --- | --------- |
| 1   | Down      |
| 2   | Up        |
| 3   | Left      |
| 4   | Right     |

Columns, left to right: idle 0–1, walk 0–3, attack 0–3.

A scaled overview is in `assets/werewolf/werewolf-sheet-preview.png`.

A matching gray werewolf set lives in `assets/werewolf-gray/`. It uses the same frame names, directions, and sheet layout. Preview it in the terrain tester with [http://127.0.0.1:8765/terrain-tester?wolf=gray](http://127.0.0.1:8765/terrain-tester?wolf=gray). Rebuild the gray set from the brown frames with Store Python: `python tools/recolor_werewolf_gray.py`.

A female werewolf set lives in `assets/werewolf-female/`. Pack members that rose from a female pilgrim use this sheet. Rebuild it from the brown frames with Store Python: `python tools/feminize_werewolf.py`.

## Sprite tester

`sprite-tester.html` plays individual frames or a sliced spritesheet.

To review the werewolf sheet:

1. Set **Input Mode** to **Single Spritesheet**.
2. Choose `assets/werewolf/werewolf-sheet.png`.
3. Set **Frame Width** and **Frame Height** to `64`.
4. Leave **Max Frames** at `0` to load every frame, or set it to `10` to play one direction row at a time after re-slicing.

To review one animation, set **Input Mode** to **Individual Frame Images** and select the matching files, such as `walk-down-0.png` through `walk-down-3.png`.

Playback controls are in the **Playback** group: **Prev**, **Play** / **Pause**, and **Next**. Space also toggles play and pause. On a narrow window the controls sit above the sprite and may need scrolling.

## Terrain tester

`terrain-tester.html` lets you walk the werewolf around the map. The canvas is 1280×720 and scales up or down to fill the browser window while keeping a 16:9 shape. The map uses a uniform scale that fills the full width of that frame. The tester draws `assets/terrain-hd.png`, a higher-resolution version of `assets/terrain.png`, so the ground stays sharp at that size. The camera follows the werewolf vertically, and the characters are drawn at their native 64×64 size. Pine trees stand on the map. Trunks block walking, and the canopy hides anyone standing behind a tree. A pilgrim cannot lock on or shoot through a tree, and pack werewolves only hunt a pilgrim they can see. Outside the map, the stage shows a static night scene with a stylized full moon over dark pine silhouettes.

Use:

- **W** walk up
- **S** walk down
- **A** walk left
- **D** walk right
- **Left click** on the map to attack

Holding two direction keys moves diagonally. The werewolf faces the last direction key pressed. Attack plays in the current facing direction and holds movement until it finishes. The character stops at the terrain edges.

A 17th-century pilgrim NPC patrols the map with a flintlock pistol. Each spawn is independently either a male pilgrim or a female pilgrim (coif, apron, and skirt) with equal chance; both use the same behavior and shared ghost and skeleton art. The female pilgrim has her own death, transform, and werewolf sprites. The pilgrim walks around tree trunks and plays the walk cycle only while moving. When a werewolf comes into range, the pilgrim locks on to the nearest living werewolf and fires a silver bullet. The bullet can be dodged. If it hits a werewolf, that werewolf plays a death animation and stays down. If the pilgrim kills you, the player werewolf, **Game Over** appears in block letters in the middle of the screen. Click **Restart** to play again.

A close-range left-click attack can drop a pilgrim. After the fall, the pilgrim plays a slower transformation and rises as a werewolf that joins your pack. The werewolf you control has a golden aura so you can pick it out of the pack. Pack werewolves follow you at a distance, spread out instead of stacking on top of each other, and attack nearby pilgrims and gray werewolves. Any pack member can turn a fallen pilgrim, but the pack is capped at 5. Once the pack is full, the next kill transforms into a wild gray werewolf. A lone gray attacks pilgrims, you, your pack, and other grays. When two or more grays are alive they form a rival pack around the oldest living gray: they hunt you, your pack, and pilgrims, and they stop fighting each other. After five living grays, further kills do not join any pack. A ghost rises from the body into the heavens, and the corpse becomes a skeleton. If a pack or gray wolf dies, that slot opens again; new converts still fill your pack first, then the gray pack. Three seconds after a transformation or a ghost departure finishes, enough pilgrims spawn at random walkable spots away from the fight to restore the hunt. The hunt starts with 1 pilgrim at a random walkable spot away from the wolf. After 3 pilgrim kills, the neighboring villagers become suspicious and send another pilgrim, so 2 pilgrims stay on the hunt. After 10 pilgrim kills, the villagers send 5 pilgrims, and 5 pilgrims stay on the hunt. After 20 pilgrim kills, the villagers call in a great werewolf hunter. The hunter is male or female at random, joins the 5-pilgrim hunt, shoots faster silver, and swings in melee. Any living werewolf can wound the hunter. Three melee hits drop the hunter, with a short hurt flash between hits. The hunter stays dead, the hunt continues, and no second hunter arrives until Restart. Overflow gray werewolves always use the gray sheets, including female converts. Preview the player as gray with [http://127.0.0.1:8765/terrain-tester?wolf=gray](http://127.0.0.1:8765/terrain-tester?wolf=gray); that query only recolors you.

Click **Restart** in the header to reset the werewolf, pack, pilgrims, hunter, kill count, and bullets to the starting state so you can play again.

On an iPhone, turn the phone sideways. A stick on the bottom left walks in the same 8 directions as WASD. Attack on the bottom right swings. Home and Restart sit in a thin bar over the map. If the phone is upright, the page asks you to rotate it and the match pauses. A computer still uses WASD and left click.

Pilgrim frames are in `assets/pilgrim/` and `assets/pilgrim-female/`. Transform frames are `assets/pilgrim/transform-0.png` through `transform-3.png` and `assets/pilgrim-female/transform-0.png` through `transform-3.png`. Ghost frames are `assets/pilgrim/ghost-0.png` through `ghost-3.png`. The skeleton corpse is `assets/pilgrim/skeleton.png`. Werewolf death frames are in `assets/werewolf/death-*.png` and `assets/werewolf-female/death-*.png`. Hunter frames are in `assets/hunter/` and `assets/hunter-female/`. Pine trees are in `assets/trees/`. Rebuild the female transform strip with Store Python: `python tools/assemble_female_transform.py`. Rebuild the hunter set from the pilgrim frames with Store Python: `python tools/assemble_hunter_sprites.py`.
