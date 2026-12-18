# The Ninth Lantern — a card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hanhk112023-jpg/lantern-ninth-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hanhk112023-jpg/lantern-ninth-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original card game built for the [make.fun](https://make.fun) bounty
"Make the best card game". Eight lanterns burn over the harbour; the ninth
belongs to whoever wins the duel against **the Lantern Keeper**.

You and the Keeper each guard **30 life** behind **four lanes**. Every round
your **lantern-light** grows by one (up to 10) — spend it on a 30-card deck
drawn from four suits: 🔥 **Ember** aggression, 🌊 **Tide** draw and shields,
🌿 **Thorn** sturdy guards, ✦ **Star** swift, draining spirits. Cards show
their cost, attack and health at a glance; **Bulwark** creatures must be
answered first, **Swift** creatures strike the turn they arrive, and
**Drain** creatures mend their hero. The Keeper plays its dearest cards
first, finishes wounded threats with spells, trades up when it pays, and
goes for your life when it can.

Three difficulties (Gentle Glow, Keeper's Duel, Eclipse), a title screen
with the rules, a full table showing both hands, life totals, light, decks
and a duel log, floating damage numbers, gentle WebAudio chimes (mutable),
and win/loss screens with a score breakdown.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Static files only — `game/index.html` plays offline in a desktop browser.
Mouse: click a card, then a lane or target; click a glowing creature, then
what it attacks. Keyboard: **1–8** select a card, **Enter** ends the turn,
**Esc** cancels. Add `?seed=N` to replay the same duel; `?shot=start|play|win|loss`
stages the screenshot scenes through the real rules.

## Layout

- `game/` — the game (`index.html`, `style.css`, `src/cards.js`, `src/main.js`)
- `screenshots/` — real renders of the game (title, mid-duel, victory, defeat)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes the dossier with the kit's `vendor/makefun-game.ts`

MIT licensed. All names, cards and art direction are original to this entry.
