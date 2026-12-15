# Jungle Main Integration D4-D7

## Results

- Offline suite: 192/192 passed; original integrity errors: 0.
- Main-project integration suite: 10/10 passed.
- Hunter and Potion official validation: passed with no validation items and no debug hooks.
- Hunter and Potion official build/export: passed.
- Exported packages passed documented `authoring resource inspect`.
- `scene.data`, `project.json`, `world-config.json`, Player controller, both `prefab.json` files, hierarchy, bindings, and resource references were preserved.
- No Runtime Preview, Local Run, scene import, or scene save was performed.

## Known warnings and limitations

- Existing Hunter/Potion UI SVG files use `fill-opacity`/`stroke-opacity`; the official validator warns Runtime UI conversion may lose transparency. No UI files were changed. Check visually in Local Run.
- No Lua interpreter is installed. Tests are static/parity tests, not real Creator gameplay execution.
- The packages are ready to import, but the scene has intentionally not been changed.

## Manual editor import and Local Run

1. Keep the verified backup `backups/main-integration-d4-d7-20261129-165339` untouched.
2. In the authenticated Jungle editor, confirm the current scene is the intended saved Jungle scene and do not save unrelated in-memory changes.
3. Remove only the existing Hunter prefab root that the new Hunter package is intended to replace; do not import beside it.
4. Import `integration-staging/main-d4-d7/exports/hunter-wilds.wprefab` through the documented editor WPrefab import UI and verify one Hunter, one `player_combat.lua`, one `hunter_ai.lua`, and the existing HUD.
5. Only after Hunter import completes, remove only the existing Potion-pack root and import `integration-staging/main-d4-d7/exports/jungle-potion-pack.wprefab`; verify one Potion host, one UI, and the three potion types.
6. Do not save yet. Run Local Run manually and test damage, 0.6s invulnerability, death, blocked dead healing, respawn/one-second protection, health potion success/failure consumption, speed refresh/non-stacking, invisibility refresh, inventory/quick-bar synchronization, Hunter patrol/chase/attack/fly/land, movement/sprint/jump, and UI callbacks.
7. If any import or runtime check fails, stop without saving and restore/reload the last saved scene. Do not retry an import automatically.
8. Save the scene only after hierarchy inspection and all manual tests pass.
