# Dawn Courier — 黎明信使

![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261219-1200/gengwong633/dawn-courier/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261219-1200/gengwong633/dawn-courier/reward.svg)

Entered in the make.fun bounty [Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200).

You fly a little brass-and-canvas mail plane at dawn over a chain of harbour
islands, delivering the post before the town wakes. One sortie, three jobs:

1. **Ring run** — take off from the home strip and thread five glowing rings
   in order. Centre hits pay a bonus; clipping a frame tears canvas.
2. **Mail drop** — carry the parcel to the lighthouse mark and release it
   with `SPACE`. It keeps your motion and falls under a parachute, so lead
   the target. Scored by distance from the mark.
3. **Come home** — return and land on the strip: aligned, gentle sink rate,
   below stall. Greased, firm or hard — the grade pays accordingly.

Throttle, pitch and bank trade speed for height. Banked turns sink unless you
add power; slow and steep stalls with a nose-drop; fast and steep buffets.
Fuel burns faster wide open, the crosswind pushes you on final approach
(Calm or Gusty, chosen on the title screen), and hull damage from hard
arrivals, ring clips and rough fields can end the sortie. Win, crash, ditch
and out-of-fuel each get their own ending, and the debrief grades the flight
S/A/B/C/D with a full flight log.

## How to play

| Key | Action |
| --- | --- |
| `W` / `S` or mouse wheel | throttle up / down |
| `↑` / `↓` | pitch (climb / descend) |
| `←` / `→` or `A` / `D` | bank and turn |
| mouse | steer toward the cursor |
| `SPACE` | release the mail parcel |
| `B` | wheel brake |
| `C` | chase / cockpit camera |
| `M` | mute |
| `P` | pause / help |
| `R` | restart sortie |
| `1` / `2` on title | Calm / Gusty wind |

Rotate at 108 km/h. The instrument strip shows altitude, airspeed and
heading as brass gauges with needles and big digits, plus throttle, fuel,
hull, sink rate and a wind arrow. Engine, wind, ring chime, landing thud
and crash sounds are synthesized with WebAudio — nothing is loaded.

## Run it

Static files, no build step, no network. Serve `game/` with any static
server, or use the bundled one:

```sh
node serve.ts          # http://localhost:8419/
```

`node main.ts` hands the entry in: it copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` via
`vendor/makefun-game.ts`, the kit library copied unchanged.

## Layout

- `game/index.html` — canvas shell
- `game/src/config.js` — palette, flight envelope, world, scoring
- `game/src/random.js` — seeded RNG so the harbour is always the same
- `game/src/terrain.js` — islands, pines, town, lighthouse rock, ground height
- `game/src/state.js` — one sortie's state, phases, current target
- `game/src/flight-model.js` — throttle/pitch/bank energy model, stall, touchdown
- `game/src/missions.js` — rings, parcel drop, scoring, debrief grade
- `game/src/input.js` — keyboard and mouse snapshot
- `game/src/audio.js` — WebAudio engine, wind and effects
- `game/src/camera.js` — chase camera and projection
- `game/src/render-sky.js` — dawn sky, sun, clouds, glittering sea
- `game/src/render-terrain.js` — islands, runway, town, lighthouse, boats
- `game/src/render-rings.js` — target rings, parcel, wheel dust
- `game/src/render-plane.js` — the mail plane, its shadow, cockpit frame
- `game/src/instruments.js` — brass gauges, huge ALT/SPD/HDG digits
- `game/src/hud.js` — mission banner, target arrow, warnings
- `game/src/screens.js` — title, pause/help, debrief, loss screens
- `game/src/shots.js` — staged screenshot states (`#shot1`..`#shot4`)
- `game/src/main.js` — game loop wiring it all together
- `main.ts`, `serve.ts` — hand-in program and local static server
- `screenshots/` — four real renders of the game

MIT licensed; see `LICENSE`.
