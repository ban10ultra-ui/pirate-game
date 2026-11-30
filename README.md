[![make.fun](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=badge&utm_campaign=best-pirate-game-20261130-1000)
[![make.fun rank](https://make.fun/badge/best-pirate-game-20261130-1000/ban10ultra-ui/pirate-game/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=badge&utm_campaign=best-pirate-game-20261130-1000)
[![make.fun reward](https://make.fun/badge/best-pirate-game-20261130-1000/ban10ultra-ui/pirate-game/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=badge&utm_campaign=best-pirate-game-20261130-1000)

# SALT & SAIL — a pirate game

A complete original 2D pirate game for the make.fun bounty
[Make the best pirate game](https://make.fun/bounty/best-pirate-game-20261130-1000).
It runs in desktop Chrome from its own static files, offline, with no
network request. Every name, drawing and sound is original.

## The game

You are the captain of **The Crimson Gull**, a sloop on a charted sea.
Reach **1000 gold** to become Pirate Lord of the Salt Sea — or lose your
hull and the sea takes you.

- **Sail the wind.** The wind drifts in direction and strength; a beam
  reach is fast, sailing into the wind is slow, running before it is in
  between. Raise and lower sail (full, half, bare poles) to match it.
- **Trade.** Three ports — Rum Cay, Spice Atoll, Sugar Shoal — buy and
  sell Rum, Spice, Sugar and Silk at different prices. Cargo slows the
  ship and cramps the guns; crew costs wages but reloads the cannons
  faster. Powder costs gold.
- **Fight.** Raiders and King's Frigates sail in from the horizon, keep a
  firing ring and shoot back. Aim with the mouse — the dashed arc on the
  water shows where the shot will fall — and fire a three-ball broadside.
  Sinking a ship pays its bounty.
- **The sea itself.** Drifting storm cells with rain and gusts, reefs and
  shoals that grind the keel, wrecks to salvage, and a charted sea worth
  exploring in more than one direction.

## Controls

- **← → or A / D** steer · **↑ ↓ or W / S** raise and lower sail
- **Mouse** aims the cannon · **Click or Space** fires a broadside
- **E** docks at a port to trade · **1–4** buy, **Shift+1–4** sell,
  **5** buy powder, **6** hire crew
- **P** pause · **H** help · **R** restart · **M** mute

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

## Files

| File | Job |
| --- | --- |
| `game/index.html` | the page: canvas, status line, module script |
| `game/src/config.js` | the world, the ports, the goods, the tuning |
| `game/src/random.js` | the seeded random number generator |
| `game/src/sea.js` | the charted sea: water, swell, storms, rain |
| `game/src/ship.js` | one ship: sailing, turning, drawing, damage |
| `game/src/cannons.js` | cannonballs: flight, splashes, hits |
| `game/src/enemy.js` | enemy captains: raiders and frigates |
| `game/src/trade.js` | cargo, prices, wages, reload |
| `game/src/world.js` | the whole game state and one fixed step |
| `game/src/input.js` | keyboard and mouse |
| `game/src/audio.js` | WebAudio booms, splashes, clinks |
| `game/src/render.js` | every panel and the whole picture |
| `game/src/shots.js` | the staged scenes for the screenshots |
| `game/src/main.js` | the loop, the screens, the wiring |
| `serve.ts` | a tiny static server for local play |
| `main.ts` | the hand-in: copies `game/` + `screenshots/` to `/output` and writes `/output/dossier.json` |

## Screenshots

`shots.json` lists the four shots `?shot=cover|broadside|harbor|storm&seed=7`
stages in the running game: the cover shows the ship under sail, the
cargo panel, an enemy sail on the horizon and the cannon arc all at once;
the broadside shows a volley in flight; the harbor shows the trade panel
at Rum Cay; the storm shows the ship inside a storm cell.

## License

MIT — see `LICENSE`.
