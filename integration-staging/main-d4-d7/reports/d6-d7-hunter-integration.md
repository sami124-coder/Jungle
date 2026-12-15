# D6/D7 Hunter Integration

- The approved D7 decision guards are embedded as a local `HunterDecision` namespace in the existing `hunter_ai.lua`.
- No `require("hunter_ai_domain")`, custom ModuleScript, second AI component, or extra binding exists.
- Original script ID `00211a05-c76c-4f69-b88c-8755329d8d77` remains bound exactly once.
- Original ground/aerial movement, `stepToward`, `stepAir`, probing, obstacle avoidance, animation, HUD reporting, attack timing, and `ApplyDamage` execution remain in the adapter.
- Preserved parameters: detect 30m, lose 50m, patrol 40m, melee 3.2m, cooldown 1.5s with strict `>`, search 3.5s, turn speed 7.
- Optional D6 FOV/LOS/Panic/Flee/recovery/navigation changes were not enabled.

Validation: D8-A2 parity tests passed, official read-back hash matched, Hunter WPrefab validation/build/export succeeded, and package inspection shows the existing ordinary script binding only.
