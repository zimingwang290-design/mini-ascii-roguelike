# When the Mountain Calls: The ASCII Roguelike

[![make.fun - u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zimingwang290-design/mini-ascii-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zimingwang290-design/mini-ascii-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard)

An original ASCII roguelike: a seeded mountain pass of nine regions, one quest per seed
(recover a relic, break a curse, or drive out a beast), a true clue, gear that gates
danger (ice axe, rope, lantern), telegraphed tactical encounters, and a changed pass
on the way back.

## Play

Serve `game/` with any static server and open `index.html` (add `?seed=N` for a seed):

```bash
cd game && python3 -m http.server 8080
```

Controls: arrows/WASD move (bump to strike), F heavy strike, B/. brace,
T throw stone, R restart same seed, N new seed.

## Hand in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Art: original ASCII, no external assets. Code: built with Gemini CLI for make.fun.
