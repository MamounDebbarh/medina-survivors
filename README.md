# Medina Survivors

**A funny survivor-like game in a Moroccan medina at night. Throw slippers, pour tea, and stay alive until the rooster crows.**

**[Play it in the browser](https://medina-survivors.pages.dev/)** (computer or phone)

![The hero throws flaming slippers at a crowd of cats in the medina](docs/swarm.jpg)

The game rules are written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly. three.js draws the picture from the same memory. There is no game engine, no bundler and no image or sound file: code makes every model, icon, sound and song.

## Play

Play online at [medina-survivors.pages.dev](https://medina-survivors.pages.dev/), or run it on your computer.

You need Node.js 18 or later and a browser with WebGL 2. There is nothing to install.

```sh
npm start
```

This starts a local server and opens `http://localhost:5178/`. If that port is in use, the server takes the next free port and prints the address. Ctrl+C stops it.

| Input | Action |
|---|---|
| WASD, ZQSD or arrows | Move (weapons fire by themselves) |
| Thumb anywhere on a touch screen | Move with a virtual joystick |
| 1 2 3 4, arrows and Enter, mouse or tap | Choose a card |
| P or Esc, or the pause button | Pause |
| M, or the speaker button | Sound on or off |

A night lasts 6 minutes. If you defeat the last boss, dawn comes sooner.

## What waits in the medina

- **Crowds:** street cats in hundreds, a false guide, a carpet seller, a snake charmer, a monkey and a dealer with a smoke cloud.
- **Bosses:** a Petit Taxi with no brakes, and Aicha Kandicha, who comes from the river.
- **Weapons:** the babouche boomerang, the mint tea circle, the tagine lid and argan oil.
- **Upgrades:** 10 more, from Grandma's sellou to Jeha's nail. One of them is called Inchallah, and nobody knows what it does.

Bring a weapon to level 4 and carry its partner to get an evolution:

| Weapon | Partner | Evolution |
|---|---|---|
| Babouche boomerang | Ras el hanout | Mum's Fury |
| Mint tea circle | Grandma's sellou | Wedding Teapot |
| Tagine lid | Khamsa | Great Couscoussier |
| Argan oil | Jeha's donkey | Goat Stampede |

| | |
|---|---|
| ![Title screen with the medina skyline and the moon](docs/title.jpg) | ![All the evolutions at the same time](docs/evolutions.jpg) |
| ![Aicha Kandicha throws spirit orbs](docs/aicha.jpg) | <img src="docs/phone.jpg" alt="The game in portrait on a phone screen" height="420"> |

## How it works

```
sim/*.blood  --blood build-->  web/medina.wasm  --shared memory-->  three.js instanced meshes
      \--tools/build.mjs-->    web/layout.js (field offsets)
```

- **One struct is the whole game.** `sim/world.blood` holds the hero, enemies, shots, gems and events in one `@repr(C)` struct. JavaScript reads it in place, and copies no game objects.
- **The offsets cannot drift.** `tools/build.mjs` reads the structs and writes `web/layout.js`. The build stops if the size does not match the size in Blood.
- **Crowds are cheap.** Each kind of enemy is one instanced mesh. The vertex shader moves the legs, tails and ears.
- **Effects run on the GPU.** Particles, damage numbers and ground effects (`web/render/fx.js`) need one write when they start, and none after that.
- **Light is painted.** The lanterns are baked into a light map when the game loads. Fire, spirits and headlamps are added as moving lights.
- **The music is synthesized.** `web/audio.js` plays a 12/8 groove in a Hijaz scale with Web Audio.
- **A bot tests the balance.** It plays full nights without a screen, in a few seconds.

## Speed

Measured in Microsoft Edge on a desktop PC with an RTX 3060 and a 120 Hz screen:

| Test | Result |
|---|---|
| One full night, up to 224 enemies, 9,177 defeated | 119.7 fps average, 99% of frames in 8.5 ms or less |
| Stress test, about 480 enemies, 1.4 million triangles, 2560x1440 | 120 fps, 95% of frames in 8.5 ms or less |
| Phone-size screen, processor slowed 4 times, 323 enemies | 78 fps (this does not slow the graphics card) |

The first use of some effects can cause a short pause while the browser compiles them. The longest one in the full night was 217 ms. If the frame rate drops, the game lowers the picture resolution by itself.

## Change the rules

You need Blood 0.0.25 and Clang (`wasm-ld`) on the PATH.

```sh
npm run build               # sim/*.blood -> web/medina.wasm and web/layout.js
npm run bot -- 8            # plays 8 nights without a screen: finds traps, shows the balance
npm run bot -- 8 clumsy     # the same, with slow reactions
cd sim && blood test && blood check && blood lint
```

`web/medina.wasm` and `web/layout.js` are generated. They are in git so that `npm start` works without Blood.

`http://localhost:5178/?debug` puts the game objects in `window.game` for tests.

| Folder | Content |
|---|---|
| `sim/` | The rules in Blood, with tests |
| `web/` | The page, input, interface and audio. This folder is the full static site |
| `web/render/` | Models, town, light, particles and camera |
| `tools/` | Build, local server and bot |

## Deploy

The `web/` folder is static, so any static host works. The live copy is on Cloudflare Pages:

```sh
npx wrangler pages deploy web --project-name medina-survivors --branch main
```

## Credits

The characters, models, icons, texts, sounds and music are original and made in code.
Third-party files are in `web/vendor`: three.js (MIT) and the Lemonada font (SIL Open Font License).
