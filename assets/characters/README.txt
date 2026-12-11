Sylvan Ranger - Free CC0 Sprite Sheets (SpriteCanvas Factory: birefnet)

A hooded woodland archer with a recurve bow and quiver: idle, run, shoot, dodge and hurt, facing right.

Sheets (8 frames per row, read left to right, top to bottom):
- forest-archer-idle.png: 10 frames, 256x256 cells, 8 fps, loop, pivot 128,224
- forest-archer-run.png: 8 frames, 256x256 cells, 12 fps, loop, pivot 128,224
- forest-archer-shoot.png: 8 frames, 256x256 cells, 14 fps, plays once, pivot 128,224
- forest-archer-dodge.png: 6 frames, 256x256 cells, 14 fps, plays once, pivot 128,224
- forest-archer-hurt.png: 6 frames, 256x256 cells, 14 fps, plays once, pivot 128,224

Engine setup:
- Phaser 3 / PixiJS 8: load each <sheet>.png + <sheet>.json with load.atlas / Assets.load (JSON Hash).
- Godot 4: unzip into your project and instance godot/character.tscn (uses godot/forest-archer_frames.tres; single-direction bundle layout vs. multi-direction character.tres workspace exports).

AI disclosure: generated in the SpriteCanvas workflow and matted cleanly onto transparent RGBA cells.
Make your own animated sprites: https://spritecanvas.com/2d-game-character-generator/?utm_source=itch&utm_medium=referral&utm_campaign=cc0_birefnet_2026
