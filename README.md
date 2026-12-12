# Emberbound Deck

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Healer-18/makefun-roguelike-20261212/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Healer-18/makefun-roguelike-20261212/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

Entered in the make.fun bounty: https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600

A roguelike deckbuilder that plays offline in a desktop browser. Climb the
**Ashen Stair** room by room — battles, elites, rests, a coal merchant and
strange events branch upward to the **Cinder Warden**. Fight with a hand of
cards and 3 energy a turn, read enemy intents, stack Burn, draft one of
three rewards after every victory, and keep the deck lean enough to survive
the top floor.

## Play

Serve the `game/` folder with any static server and open `index.html`:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

No network requests, no build step, no external assets — art is CSS/SVG and
sound is synthesized with WebAudio.

## Controls

- **Mouse** — click a glowing room to travel; click a card, then a foe
- **1–5** — play a card from hand
- **Space** — end turn
- **D** deck view · **H** help · **M** sound · **Esc** close panel

## Features

- Branching room map (battle / elite / rest / shop / event / boss) that ends
  the run at the Warden — route choice is the strategy
- Full card combat: hand, 3-energy counter, draw/discard piles, enemy
  intents (attack / defend / strengthen with numbers), Block, Burn, Weak,
  Strength, powers and relics
- 18 original cards, 7 original foes, 5 relics, three-choice draft rewards,
  a shop, rest choices and random events
- Deterministic screenshot states (`?shot=map|battle|reward|boss&seed=N`)

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` (or
`$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
