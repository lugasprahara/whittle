# whittle

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/lugasprahara/whittle/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/lugasprahara/whittle/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Whittle is a word game played backwards: instead of building words up, you carve them down. Snip one letter off a seven-letter log, rearrange what is left into a shorter real word, and keep whittling — PLANETS → PLANTS → PLANT → PANT → ANT → AT — scoring the square of each word you carve, with a +50 bonus for reaching a nub of two letters or fewer. A made-up word costs one of three hearts. Three logs a round; the game's small dictionary is a hand-written hoard of about 1,500 common words, and every log is known to whittle all the way down.

## Run it

```sh
python3 -m http.server 8080 --directory game   # then open http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts            # the hand-in: writes game/, screenshots/ and dossier.json to out/
```

---
<sub>Entered on [make.fun](https://make.fun/?ref=aes5np1n&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
