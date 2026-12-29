# Medina Survivors

A funny survivor-like game set in a Moroccan medina at night. Stay alive until the rooster crows.
The rules are written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly. three.js draws the picture.

## Play

You need Node.js 18 or later and a browser with WebGL 2. There is nothing to install.

```sh
npm start
```

This starts a local server and opens `http://localhost:5178/`. If that port is in use, the server takes the next free port and prints the address. Ctrl+C stops it.

| Key | Action |
|---|---|
| WASD, ZQSD or arrows | Move (weapons fire by themselves) |
| 1 2 3 4, or arrows and Enter, or the mouse | Choose a card |
| P or Esc | Pause |
| M | Sound on or off |

A night lasts 6 minutes. If you defeat the last boss, dawn comes sooner.

## Change the rules

You need Blood 0.0.25 and Clang (`wasm-ld`) on the PATH.

```sh
npm run build               # sim/*.blood -> web/medina.wasm and web/layout.js
npm run bot -- 8            # plays 8 nights without a screen: finds traps, shows the balance
npm run bot -- 8 clumsy     # the same, with slow reactions
cd sim && blood check && blood lint
```

`web/medina.wasm` and `web/layout.js` are generated, and they are in git so that `npm start` works without Blood.

## How it works

- `sim/world.blood`: the state. One `@repr(C)` struct in wasm memory holds the hero, enemies, shots, gems and events.
- `sim/foes.blood`, `hero.blood`, `weapons.blood`, `director.blood`, `game.blood`: the rules, and the exports that JavaScript calls.
- `tools/build.mjs` reads the structs in `world.blood` and writes the field offsets to `web/layout.js`. It stops if the size does not match the size in Blood.
- `web/sim.js`: the bridge. `web/render/actors.js` reads the entities in place and fills instanced meshes.
- `web/render/fx.js`: particles, damage numbers and ground effects, animated on the GPU.
- `web/audio.js`: all sounds and music, made with Web Audio. There are no recordings.

`http://localhost:5178/?debug` puts the game objects in `window.game` for tests.

## Credits

The characters, models, icons, texts, sounds and music are original and made in code.
Third-party files are in `web/vendor`: three.js (MIT) and the Lemonada font (SIL Open Font License).
