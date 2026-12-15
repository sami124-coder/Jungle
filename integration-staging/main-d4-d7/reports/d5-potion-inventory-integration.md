# D5 Potion and Inventory Integration

- Existing `JunglePotions`, UI registration, snapshots, callbacks, pickups, models, effects, audio, and UI resources are preserved.
- Inventory remains one table with a maximum stack of 99 for health, speed, and invisibility.
- `pendingUse` reserves delayed drink requests without reducing the visible/source-of-truth inventory.
- Effects are applied first and inventory is consumed only after confirmed success.
- Failed/missing providers, dead/full-health healing, or failed effect adapters release the reservation without consuming an item.
- Health uses the D4 `JungleCombatHealth` provider; speed remains 1.5x for 10 seconds and refreshes without stacking; invisibility remains 8 seconds and refreshes.

Validation: official authoring read-back hash matched the candidate; Potion WPrefab validation and build succeeded. Runtime behavior must still be confirmed by manual Local Run.
