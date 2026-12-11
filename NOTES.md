# Notes for When the Mountain Calls

- Seeded pass: nine connected regions in a 3x3 arrangement, each a 28x16 ASCII grid
  with its own terrain flavour (pine shelf, glacial slopes, echoing cavern...).
  A mulberry32 RNG makes every seed reproduce the same pass, quest and clue.
- One quest per seed: recover a relic, break a curse, or drive out a beast, with the
  target in a far region. A true clue in an early region names the target region and
  the gear the route demands, and stays in the side panel once read.
- Gear gates danger: ice axe for steep ice, rope for chasms, lantern for dark caves.
  Each piece lies before the hazard it solves, so route choice is a gear decision.
- Tactical encounters are the core: enemies telegraph intent and danger tiles
  (bright red) before striking, so every turn is a real choice — sidestep, bump
  strike, F heavy strike on cooldown, B brace to halve damage and counter, or
  T throw a limited stone. The panel lists the options during a fight.
- The return changes the pass: avalanche rubble blocks a shortcut, wind pushes,
  stronger enemies appear; reaching the Base Camp exit after the quest wins, death
  ends the run, and the outcome screen reports quest, turns, regions and seed.
- Source split by job: rng.js (seeded RNG), world.js (pass generation), quest.js
  (quest + clue), combat.js (telegraphed intents and actions), render.js (map +
  panel), input.js (keys), shots.js (deterministic ?shot= scenes for screenshots),
  main.js (state and turn loop). Screenshots are real headless-Chrome renders of
  ?shot=encounter|quest|return|end at seed 7.
