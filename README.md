# Borrowed Pull

A puzzle game: fourteen Hiếus are adrift in fourteen universes. Throw a ship to fetch each of them, on gravity borrowed from planets, neutron stars and black holes. (I am Hiếu.)

**[Play now](https://nguyenthienhieu71.github.io/borrowed-pull/)** · Mobile and desktop · English and Vietnamese

![The main screen, with fourteen astronauts from fourteen universes](docs/1.jpg)

## How to play

Pull back from where you want to go, then let go. While the ship is flying, press and hold to slow time down, then drag and release to burn whatever fuel is left. Collect all three crystals if you want a challenge.

- **14 levels**, each adding one idea: swinging past a moving planet to gain speed as Voyager did, wormholes, antimatter, a black hole that makes the ship's clock run slower than the one at home.
- **Today's universe**: a new level every day, the same one for everybody.

| The dragon universe | The awakened universe |
|---|---|
| ![](docs/2.jpg) | ![](docs/3.jpg) |

## Inside

The dotted preview and the real flight run the same code on a fixed time step, so the same pull gives the same flight on every machine.

Every level can be solved. A program tried a great many throws to find the solutions, and the tests fly each one again after every change. The daily level is checked the same way on your own device before it appears.

| File | What it does |
|---|---|
| `src/sim.ts` | The physics of the flight |
| `src/search.ts` | Finds a solution to a level |
| `src/daily.ts`, `src/daily.worker.ts` | Builds the level of the day |
| `src/paint.ts`, `src/sound.ts` | Drawing and sound, with no audio files |
| `tools/design.ts` | Level design tool: `node tools/design.ts [level name]` |

## What is not real

Gravity follows the inverse square law, but sizes and masses are adjusted to fit the screen. The wormholes, and the push in the antimatter universe, are there for fun: real antimatter falls down just like ordinary matter.

## Run it locally

```bash
npm install
npm run dev      # opens at http://localhost:5173
npm test
npm run build    # writes static files to dist
```

You need Node 22.18 or newer. Every push to `main` runs the tests on GitHub Actions, builds, and deploys to GitHub Pages.

The astronaut pictures come from [my portfolio](https://nguyenthienhieu71.github.io). Fonts: Anybody and Be Vietnam Pro, under the SIL Open Font License. Code: [MIT](LICENSE).
