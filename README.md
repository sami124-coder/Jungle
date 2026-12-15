# Jungle

The repository contains the complete AI World Creator project and a browser-based gameplay prototype.

## Play the development prototype

https://sami124-coder.github.io/Jungle/

The prototype lives in `prototype/`. We can develop and test gameplay mechanics in the browser, then port approved behavior into the Lua scripts under `scripts/`.

### Controls

- Move: `WASD` or arrow keys
- Sprint: hold `Shift`
- Collect nearby items: `E`
- Use speed potion: `1`
- Use invisibility potion: `2`
- Restart after defeat: `R`

## Development workflow

1. Implement and test a mechanic in `prototype/game.js`.
2. Push to `main`; GitHub Pages deploys automatically.
3. Review the live prototype.
4. Port the approved mechanic into the matching AI World Creator Lua scripts.
