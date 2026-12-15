# D4 Health and Combat Integration

- The tested `HealthDomain` implementation is embedded locally inside the existing `player_combat.lua`.
- No custom ModuleScript ID or `require("health_domain")` remains.
- `combatHealth` is the only gameplay HP state and backs `JungleCombatHealth`.
- Existing `ApplyDamage(damage, position, kind)` and `GetHudState()` interfaces are preserved.
- Damage/healing validation, clamping, 0.6-second hit protection, one death transition, dead-state blocking, respawn restoration, one-second respawn protection, and duplicate initialization/respawn guards are retained.
- Script ID `75a853ab-2564-426b-bf15-07e4d5191036` remains bound exactly once.

Validation: official authoring read-back hash matched the candidate; Hunter WPrefab validation and build succeeded. Lua validation remains static because no `lua` or `luac` executable is installed.
