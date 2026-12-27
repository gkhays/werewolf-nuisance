# Graph Report - D:\Users\ghays\poc\werewolf-poc  (2026-12-27)

## Corpus Check
- Corpus is ~36,785 words - fits in a single context window. You may not need a graph.

## Summary
- 636 nodes · 1399 edges · 46 communities (44 shown, 2 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 54 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Combat Sprite Assembly
- Terrain Game Constants
- Sprite Tester UI
- Tree Collision Geometry
- Terrain Tester Main Loop
- Pack and Gray Actors
- Combat Targeting Helpers
- Female Werewolf Feminize
- Sprite Sheet Builder
- Werewolf Outline Normalize
- Package Lint Scripts
- Movement and Combat
- Gray Werewolf Recolor
- Touch Stick Controls
- Sprite Conversion Pipeline
- Female Attack Transform
- Walk Sprite Foot Tests
- Wild Gray Werewolves
- iPhone Play Pages
- Phone Play Modes
- Gameplay README Concepts
- CI and Project Overview
- Female Pilgrim Art
- Sprite Tester Pages
- HD Terrain Builder
- Sprite Set Fixes
- Idle Down Drawing
- Spawn and Patrol
- Gray Sprite Tests
- Ghost Skeleton Builder
- Idle Down Downscale
- Sprite Playback State
- Sprite Frame Loading
- Touch Keyboard Mapping
- Virtual Stick Design
- Sprite Tester Render
- Pine Tree Builder
- Idle Sprite Cleanup
- Ghost Frame Convert
- Asset Path Loading
- Gray Pack Rules
- Prettier Config
- Keyboard Helpers

## God Nodes (most connected - your core abstractions)
1. `updateTerrain()` - 20 edges
2. `Werewolf sprite proof of concept` - 17 edges
3. `iPhone Play Implementation Plan` - 17 edges
4. `centerOf()` - 16 edges
5. `startAttack()` - 16 edges
6. `Werewolf Terrain Tester page` - 14 edges
7. `updateNpcWolf()` - 13 edges
8. `updatePilgrim()` - 13 edges
9. `Terrain tester` - 13 edges
10. `hitsTrunk()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `Terrain tester Restart` --references--> `resetMatch()`  [INFERRED]
  terrain-tester.html → src/features/terrain/terrain.state.js
- `Suspicion and alarm pilgrim waves` --references--> `desiredPilgrimCount()`  [INFERRED]
  README.md → src/features/terrain/terrain.state.js
- `Pixel-Art Sprite Animation Tester page` --references--> `createDemoSpriteFrames()`  [INFERRED]
  sprite-tester.html → src/features/sprite-tester/sprite-tester.demo.js
- `Pixel-Art Sprite Animation Tester page` --references--> `createSpriteTesterView()`  [INFERRED]
  sprite-tester.html → src/features/sprite-tester/sprite-tester.view.js
- `Player pack` --references--> `createPackWolf()`  [INFERRED]
  README.md → src/features/terrain/actors.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **iPhone touch play flow** — docs_superpowers_specs_2026_12_24_iphone_play_design_play_modes, docs_superpowers_specs_2026_12_24_iphone_play_design_virtual_stick, docs_superpowers_specs_2026_12_24_iphone_play_design_attack_button, docs_superpowers_specs_2026_12_24_iphone_play_design_match_pause, terrain_tester_touch_hud, terrain_tester_rotate_prompt, src_features_terrain_terrain_touch_chooseplaymode, src_features_terrain_terrain_touch_bindtouchcontrols, src_features_terrain_terrain_state_handlekeydown, src_features_terrain_terrain_state_startattack, src_features_terrain_terrain_state_setmatchpaused [EXTRACTED 1.00]
- **Gray conversion chain and rival factions** — docs_superpowers_specs_2026_12_27_wild_gray_werewolves_design_conversion_chain, docs_superpowers_specs_2026_12_27_wild_gray_werewolves_design_joinspack, docs_superpowers_specs_2026_12_27_wild_gray_werewolves_design_joinsgray, docs_superpowers_specs_2026_12_27_wild_gray_werewolves_design_pack_cap, docs_superpowers_specs_2026_12_27_wild_gray_werewolves_design_lone_gray, docs_superpowers_specs_2026_12_27_wild_gray_werewolves_design_packed_grays, docs_superpowers_specs_2026_12_27_wild_gray_werewolves_design_gray_alpha, docs_superpowers_specs_2026_12_27_wild_gray_werewolves_design_state_grays, src_features_terrain_actors_createpackwolf, src_features_terrain_constants_gray_pack_cap [EXTRACTED 1.00]
- **Static app page navigation** — index, sprite_tester, terrain_tester, test_sprite_tester, test_terrain_tester [EXTRACTED 1.00]

## Communities (46 total, 2 thin omitted)

### Community 0 - "Combat Sprite Assembly"
Cohesion: 0.08
Nodes (61): _aligned_stamp_x(), breath_from(), build_pilgrim_female(), _clear_foot_box(), convert_fit(), _drop_isolates(), _fill_stocking_holes(), _is_brown() (+53 more)

### Community 1 - "Terrain Game Constants"
Cohesion: 0.09
Nodes (43): ALARM_KILLS, ALARM_PILGRIMS, ATTACK_FPS, BULLET_HIT_RADIUS, BULLET_SPEED, DEATH_FPS, DIR_ROW, DRAW_SPRITE (+35 more)

### Community 2 - "Sprite Tester UI"
Cohesion: 0.06
Nodes (30): bgSelect, canvas, crosshairToggle, ctx, dimInfo, filmstrip, fpsSlider, fpsVal (+22 more)

### Community 3 - "Tree Collision Geometry"
Cohesion: 0.16
Nodes (23): Pine trees, actorBox(), bulletHitsTree(), clampActor(), hasLineOfSight(), hitsTrunk(), treeCover(), treeCoversPlayer() (+15 more)

### Community 4 - "Terrain Tester Main Loop"
Cohesion: 0.10
Nodes (26): applyPlayMode(), attackBtn, canvas, coarsePointer(), ctx, getState(), onError(), onReady() (+18 more)

### Community 5 - "Pack and Gray Actors"
Cohesion: 0.15
Nodes (22): Female overflow uses male gray sheet, joinsGray, Grays reuse pack movement numbers, state.grays, createPackWolf(), createPilgrim(), createWolf(), randomPilgrimVariant() (+14 more)

### Community 6 - "Combat Targeting Helpers"
Cohesion: 0.15
Nodes (23): bulletHitWolf(), canMeleeVictim(), grayAlpha(), grayIsPacked(), graySlotsUsed(), hitPilgrim(), hostilesFor(), incomingConverts() (+15 more)

### Community 7 - "Female Werewolf Feminize"
Cohesion: 0.26
Nodes (20): _add_mane(), _bbox(), feminize_frame(), _head_box(), _is_feature(), _is_outline(), _luma(), main() (+12 more)

### Community 8 - "Sprite Sheet Builder"
Cohesion: 0.30
Nodes (18): attack_frame(), blank(), blit(), breath(), compose(), contact_sheet(), extract_and_clear(), load_rgba() (+10 more)

### Community 9 - "Werewolf Outline Normalize"
Cohesion: 0.30
Nodes (18): darken_edges(), edge_stats(), is_outline_pixel(), main(), neighbor_fur(), normalize(), normalize_file(), opaque_mask() (+10 more)

### Community 10 - "Package Lint Scripts"
Cohesion: 0.11
Nodes (17): eslint, @eslint/js, description, devDependencies, eslint, @eslint/js, prettier, name (+9 more)

### Community 11 - "Movement and Combat"
Cohesion: 0.23
Nodes (18): centerOf(), setAnim(), resolveMove(), tryStep(), advanceDeath(), followSlot(), movementVector(), moveToward() (+10 more)

### Community 12 - "Gray Werewolf Recolor"
Cohesion: 0.24
Nodes (16): keep_feature_mask(), _luma(), main(), pack_death_sheet(), pack_main_sheet(), ndarray, Path, Recolor the brown werewolf set into a matching cool-gray variant. (+8 more)

### Community 13 - "Touch Stick Controls"
Cohesion: 0.21
Nodes (11): Diagonal stick key order, Pointer Events for two thumbs, Touch setup failure fallback, bindTouchControls(), createStickTracker(), STICK_DEAD_ZONE, stickKeys(), fakeEl() (+3 more)

### Community 14 - "Sprite Conversion Pipeline"
Cohesion: 0.28
Nodes (15): content_bbox(), convert(), detect_grid(), edge_alignment_score(), fit_to_canvas(), is_background(), load_rgb(), main() (+7 more)

### Community 15 - "Female Attack Transform"
Cohesion: 0.16
Nodes (10): Attack button, startAttack(), Attack button markup, decodePngRgba(), DIRECTIONS, finishTransform(), paeth(), ROOT (+2 more)

### Community 16 - "Walk Sprite Foot Tests"
Cohesion: 0.17
Nodes (8): columnXs(), decodePngRgba(), DIRECTIONS, footSilhouette(), paeth(), pixelAt(), ROOT, walkFrames()

### Community 17 - "Wild Gray Werewolves"
Cohesion: 0.15
Nodes (14): Wild gray werewolves design, Pilgrim conversion chain, Faction melee rules, joinsPack, Lone wild gray, PACK_CAP, Slot preference order, Incoming transform slot reservation (+6 more)

### Community 18 - "iPhone Play Pages"
Cohesion: 0.26
Nodes (13): iPhone Play Implementation Plan, Locked iPhone implementation choices, Visible viewport height, iPhone play design, Rotate your phone screen, Werewolf Nuisance home page, Walk the woods. Grow a pack., Play link to terrain tester (+5 more)

### Community 19 - "Phone Play Modes"
Cohesion: 0.18
Nodes (13): iPhone play plan goal, Coarse primary pointer, Desktop play mode, Full touch play required, iPhone touch play, Landscape-only phone play, Portrait match pause, iPhone play non-goals (+5 more)

### Community 20 - "Gameplay README Concepts"
Cohesion: 0.18
Nodes (13): Home how to play, Female werewolf set, Game Over, Night scene with full moon, Pack cap of 5, 17th-century pilgrim NPC, Player pack, Silver bullet (+5 more)

### Community 21 - "CI and Project Overview"
Cohesion: 0.21
Nodes (12): CI workflow, CI check job, Node.js 22, npm ci, npm run format:check, npm run lint, npm test, Werewolf Nuisance (+4 more)

### Community 22 - "Female Pilgrim Art"
Cohesion: 0.27
Nodes (10): feminize_file(), feminize_rgb(), _luma(), ndarray, Path, Derive female pilgrim art from male sources (coif, skirt, apron cues)., Paint bonnet, bodice, skirt flare, and apron on a white-background RGB source., _sprite_bbox() (+2 more)

### Community 23 - "Sprite Tester Pages"
Cohesion: 0.22
Nodes (11): Sprite tester link, Werewolf sprite set, Sprite tester, werewolf-sheet.png, Pixel-Art Sprite Animation Tester page, Sprite tester display overlays, Sprite tester filmstrip, Sprite tester input mode (+3 more)

### Community 24 - "HD Terrain Builder"
Cohesion: 0.50
Nodes (8): cobble_texture(), grass_mask(), grass_texture(), main(), ndarray, Build a higher-resolution terrain from the 250x200 source map., smooth_mask(), value_noise()

### Community 25 - "Sprite Set Fixes"
Cohesion: 0.39
Nodes (8): breath(), components(), drop_small_islands(), main(), pack_sheet(), ndarray, Fix breath frames and remove detached leftovers from the werewolf set., Lift the upper body one pixel and keep the legs connected.

### Community 26 - "Idle Down Drawing"
Cohesion: 0.39
Nodes (7): ImageDraw, add_outline(), draw_body(), main(), paint_details(), Image, Draw a clean 64x64 down-facing werewolf idle sprite.

### Community 27 - "Spawn and Patrol"
Cohesion: 0.32
Nodes (8): PATROL, cameraYForWolf(), considerSpawnCandidate(), isInViewSpawn(), isWalkableSpawn(), nearestThreatDistance(), nearestWaypoint(), pickSpawnSpot()

### Community 28 - "Gray Sprite Tests"
Cohesion: 0.29
Nodes (5): decodePngRgba(), DIRECTIONS, FRAME_NAMES, paeth(), ROOT

### Community 29 - "Ghost Skeleton Builder"
Cohesion: 0.54
Nodes (7): draw_ghost(), draw_skeleton(), fill_ellipse(), main(), put(), Image, Draw pilgrim ghost frames and a skeleton corpse.

### Community 30 - "Idle Down Downscale"
Cohesion: 0.50
Nodes (7): feature_downscale(), is_background(), main(), neighbor_count(), ndarray, Build the 64x64 down-facing idle werewolf from the generated source art., recover_pixels()

### Community 31 - "Sprite Playback State"
Cohesion: 0.33
Nodes (6): Sprite tester playback controls, createSpriteTesterState(), imageToCanvas(), pause(), stepFrame(), togglePlaying()

### Community 32 - "Sprite Frame Loading"
Cohesion: 0.29
Nodes (6): createDemoSpriteFrames(), applyFrames(), currentSlice(), loadDemoSprite(), selectFrame(), setFrames()

### Community 33 - "Touch Keyboard Mapping"
Cohesion: 0.47
Nodes (6): Touch feeds existing WASD keys, No second movement system, setupTouch(), currentFacingFromKeys(), handleKeyDown(), handleKeyUp()

### Community 34 - "Virtual Stick Design"
Cohesion: 0.33
Nodes (6): 8-direction stick snap, Overlay touch controls, Phone landscape mode, Stick dead zone 20%, Virtual stick, Stick pad and knob

### Community 35 - "Sprite Tester Render"
Cohesion: 0.33
Nodes (5): displayOptions(), render(), tick(), advancePlayback(), createSpriteTesterView()

### Community 36 - "Pine Tree Builder"
Cohesion: 0.60
Nodes (5): draw_tree(), fill_triangle(), main(), put(), Draw pixel-art pine trees for the terrain tester.

### Community 37 - "Idle Sprite Cleanup"
Cohesion: 0.53
Nodes (5): is_gray(), main(), neighbor_count(), ndarray, Clean speckles and restore eyes on the down-facing idle sprite.

### Community 38 - "Ghost Frame Convert"
Cohesion: 0.53
Nodes (5): fit_sprite(), frame_from_base(), main(), Image, Convert the cleaned pilgrim ghost into 64x64 animation frames.

### Community 39 - "Asset Path Loading"
Cohesion: 0.50
Nodes (3): ASSET_PATHS, assetUrl(), loadImageFromFile()

### Community 40 - "Gray Pack Rules"
Cohesion: 0.50
Nodes (4): Separate only inside a faction, Oldest living gray as alpha, No gray alpha marker, Packed rival gray pack

## Ambiguous Edges - Review These
- `iPhone landscape play` → `Home how to play`  [AMBIGUOUS]
  index.html · relation: conceptually_related_to

## Knowledge Gaps
- **80 isolated node(s):** `printWidth`, `singleQuote`, `name`, `private`, `type` (+75 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `iPhone landscape play` and `Home how to play`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `Werewolf sprite proof of concept` connect `CI and Project Overview` to `Terrain Tester Main Loop`, `Pack and Gray Actors`, `Wild Gray Werewolves`, `iPhone Play Pages`, `Gameplay README Concepts`, `Sprite Tester Pages`, `Sprite Playback State`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Why does `createTerrainState()` connect `Pack and Gray Actors` to `Terrain Game Constants`, `Tree Collision Geometry`, `Terrain Tester Main Loop`, `Touch Stick Controls`, `Female Attack Transform`, `CI and Project Overview`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Why does `iPhone Play Implementation Plan` connect `iPhone Play Pages` to `Touch Keyboard Mapping`, `Terrain Tester Main Loop`, `Pack and Gray Actors`, `Touch Stick Controls`, `Female Attack Transform`, `Phone Play Modes`, `CI and Project Overview`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `Werewolf sprite proof of concept` (e.g. with `npm run format:check` and `npm run lint`) actually correct?**
  _`Werewolf sprite proof of concept` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `startAttack()` (e.g. with `WASD and left-click controls` and `Attack button markup`) actually correct?**
  _`startAttack()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `printWidth`, `singleQuote`, `name` to the rest of the system?**
  _80 weakly-connected nodes found - possible documentation gaps or missing edges._