# tactics-game-20261214

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/jay8824188241-afk/tactics-game-20261214/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/jay8824188241-afk/tactics-game-20261214/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

## Emberfall Tactics

A complete turn-based tactics campaign in the browser: lead a five-hero squad — Ember Knight, Thorn Archer, Cinder Mage, Dawn Cleric and Ember Rider — across three hand-made maps (Cinderwood Crossing, The Sunken Wayfort, Vharok's Ember Throne) against the Ashen host.

- **Grid tactics that read at a glance**: blue tiles show exactly where a unit can move (terrain costs included), red tiles show its weapon range, and a dotted path previews the route.
- **Exact damage forecasts**: hover any foe in range to see damage, hit chance, terrain defence/evade, charge bonuses, lethality and the counter-attack before you commit — and the combat log explains every miss ("the cinderwood cover, 77% to hit").
- **Terrain changes the plan**: forests and wayforts protect (forts also heal), hills hit harder, rivers block except at road crossings.
- **Abilities that combine**: Shield Wall, Arrow Rain, Ember Nova (damage + pushback), Dawn Mend and Gallop/Charge, each on a 3-turn cooldown.
- **An enemy that thinks**: each Ashen unit scores every reachable tile and target — expected damage, kills, hunting your cleric/mage, counter risk and ending in cover — before it moves.
- Turn-order strip, unit cards, undo-move, keyboard play (arrows/WASD + Enter, Tab cycles units, Q ability, U undo, E end turn, H help, M sound), synthesised sound effects, damage numbers and victory/defeat screens with score.

### How to play

Click a blue unit, then a blue tile to move, then a red foe to attack (or use its ability / Wait). End your turn and the Ashen host answers. Rout the enemy on each map — on the third, bring down Vharok himself.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
# hand-in build: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=d1n6bjq8&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
