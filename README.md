# Werewolf sprite proof of concept

Bipedal werewolf sprites for a three-quarter top-down game. Frames are 64×64 pixel art with a transparent background.

The source wolf drawing is `assets/simple-wolf.png`. The finished set lives in `assets/werewolf/`.

## Sprite set

Each direction has:

- 2 idle frames
- 4 walk frames
- 4 attack frames

Directions are down, up, left, and right. Individual frames are named like `idle-down-0.png`, `walk-left-2.png`, and `attack-up-3.png`.

The packed sheet is `assets/werewolf/werewolf-sheet.png` (640×256). It is 10 columns by 4 rows of 64×64 frames:

| Row | Direction |
| --- | --- |
| 1 | Down |
| 2 | Up |
| 3 | Left |
| 4 | Right |

Columns, left to right: idle 0–1, walk 0–3, attack 0–3.

A scaled overview is in `assets/werewolf/werewolf-sheet-preview.png`.

## Sprite tester

`test/sprite-tester.html` plays individual frames or a sliced spritesheet. Serve the project over HTTP so the page can load the PNG files.

### Start

From the project root:

```powershell
python3.13 -m http.server 8765
```

If `python3.13` is not on your PATH, use `python` or `py -3` instead.

Then open:

[http://127.0.0.1:8765/test/sprite-tester.html](http://127.0.0.1:8765/test/sprite-tester.html)

Leave that terminal running while you use the tester.

To review the werewolf sheet:

1. Set **Input Mode** to **Single Spritesheet**.
2. Choose `assets/werewolf/werewolf-sheet.png`.
3. Set **Frame Width** and **Frame Height** to `64`.
4. Leave **Max Frames** at `0` to load every frame, or set it to `10` to play one direction row at a time after re-slicing.

To review one animation, set **Input Mode** to **Individual Frame Images** and select the matching files, such as `walk-down-0.png` through `walk-down-3.png`.

Playback controls are in the **Playback** group: **Prev**, **Play** / **Pause**, and **Next**. Space also toggles play and pause. On a narrow window the controls sit above the sprite and may need scrolling.

### Stop

1. Pause playback if the animation is running.
2. Close the tester browser tab.
3. Stop the local server. In the server terminal, press `Ctrl+C`.

If the server is still running, stop whatever is listening on port 8765:

```powershell
Get-NetTCPConnection -LocalPort 8765 -State Listen |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

## Terrain tester

`test/terrain-tester.html` lets you walk the werewolf around the map. The canvas is 1280×720 and scales up or down to fill the browser window while keeping a 16:9 shape. The map uses a uniform scale that fills the full width of that frame. The tester draws `assets/terrain-hd.png`, a higher-resolution version of `assets/terrain.png`, so the ground stays sharp at that size. The camera follows the werewolf vertically, and the characters are drawn at their native 64×64 size. Pine trees stand on the map. Trunks block walking, and the canopy hides anyone standing behind a tree. A pilgrim cannot lock on or shoot through a tree, and pack werewolves only hunt a pilgrim they can see. Outside the map, the stage shows a static night scene with a stylized full moon over dark pine silhouettes.

### Start

Use the same local server as the sprite tester. From the project root:

```powershell
python3.13 -m http.server 8765
```

Then open:

[http://127.0.0.1:8765/test/terrain-tester.html](http://127.0.0.1:8765/test/terrain-tester.html)

Use:

- **W** walk up
- **S** walk down
- **A** walk left
- **D** walk right
- **Left click** on the map to attack

Holding two direction keys moves diagonally. The werewolf faces the last direction key pressed. Attack plays in the current facing direction and holds movement until it finishes. The character stops at the terrain edges.

A 17th-century pilgrim NPC patrols the map with a flintlock pistol. The pilgrim walks around tree trunks and plays the walk cycle only while moving. When a werewolf comes into range, the pilgrim locks on to the nearest living werewolf and fires a silver bullet. The bullet can be dodged. If it hits a werewolf, that werewolf plays a death animation and stays down. If the pilgrim kills you, the player werewolf, **Game Over** appears in block letters in the middle of the screen. Click **Restart** to play again.

A close-range left-click attack can drop a pilgrim. After the fall, the pilgrim plays a slower transformation and rises as a werewolf that joins your pack. The werewolf you control has a golden aura so you can pick it out of the pack. Pack werewolves follow you at a distance, spread out instead of stacking on top of each other, and attack nearby pilgrims. Any pack member can turn a fallen pilgrim, but the pack is capped at 5. Once the pack is full, a killed pilgrim does not transform. A ghost rises from the body into the heavens, and the corpse becomes a skeleton. Three seconds after a transformation or a ghost departure finishes, enough pilgrims spawn at patrol corners away from the fight to restore the hunt. The hunt starts with 1 pilgrim. After 3 pilgrim kills, the neighboring villagers become suspicious and send another pilgrim, so 2 pilgrims stay on the hunt. After 10 pilgrim kills, the villagers send 5 pilgrims, and 5 pilgrims stay on the hunt.

Click **Restart** in the header to reset the werewolf, pack, pilgrims, kill count, and bullets to the starting state so you can play again.

Pilgrim frames are in `assets/pilgrim/`. Transform frames are `assets/pilgrim/transform-0.png` through `transform-3.png`. Ghost frames are `assets/pilgrim/ghost-0.png` through `ghost-3.png`, converted from `assets/pilgrim-ghost.png`. The skeleton corpse is `assets/pilgrim/skeleton.png`, based on `assets/skeleton.JPEG` with the rounder skull from `assets/skull.JPEG`. Werewolf death frames are in `assets/werewolf/death-*.png`. Pine trees are in `assets/trees/`.

### Stop

1. Close the tester browser tab.
2. Stop the local server. In the server terminal, press `Ctrl+C`.

If the server is still running, use the same port 8765 stop command listed above.
