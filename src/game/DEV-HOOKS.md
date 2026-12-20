# Dev hooks (dev builds only)

Set in `Game.tsx`, never in the published game.

- `window.__game`: the live sim state from `sim/game.ts` (mutable). Examples: `__game.powers.shield = 12`, `__game.stumble = 6`, `__game.safe = 99` (nothing can hit the fish), `__game.powerUps.push({ id: 1, kind: "magnet", lane: 1, d: __game.distance + 20 })`. The HUD only follows events, so a power set this way shows in the scene but not as a timer pill.
- `window.__reefAudio()`: peak and RMS on the master bus, music load state, audio context state.
- `[data-scene-ready]` on the game wrapper: set once the first frames have drawn.
