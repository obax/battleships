# Pull requests

The work was split into four pull requests, each building on the one before it. All four are merged. Each one passes lint, type checks, tests and the client build on its own, so they can still be read in order.

| Order | Pull request                                                          | Branch                | Size   |
| ----- | --------------------------------------------------------------------- | --------------------- | ------ |
| 1     | [Checks and dependencies](https://github.com/obax/battleships/pull/1) | `ci-and-dependencies` | Small  |
| 2     | [Multiplayer game](https://github.com/obax/battleships/pull/2)        | `multiplayer-game`    | Large  |
| 3     | [Leaderboard](https://github.com/obax/battleships/pull/3)             | `leaderboard`         | Medium |
| 4     | [Demo recording](https://github.com/obax/battleships/pull/4)          | `demo-recording`      | Small  |

## 1. Run checks on every pull request and update dependencies

- GitHub Actions runs lint, type checks, tests and a client build on every pull request, and on `main`.
- Vite, Hono, its Node server and `ws` move to versions without known vulnerabilities. `npm audit` is clean.

**How to check:** `npm ci && npm run check`.

## 2. Let two to six people play in one game

- One invite link with a seat per person. The host starts once everyone is ready.
- Free-for-all turns with shared damage, public shots, and a skip for anyone idle for 30 seconds.
- Sudden Death for the last two. Knocked-out players secretly back a survivor and keep scoring, and everyone is ranked with an award.
- Quick and Classic modes, phone-first screens in Alecto's style, sound and animation.
- `PRODUCT.md` explains the rules and the design choices.

**Start reading at:** `server/src/game/game.ts` for the rules, `server/src/game/view.ts` for what each player may see, then `client/src/pages/screens/play.tsx`.

**Worth a close look**

- Player views must never reveal intact ships, tokens or secret picks.
- Requests finish reading their body before loading the game, so simultaneous moves cannot overwrite each other.
- Games saved by the two-player version cannot be opened any more.
- The "shoot again on hit" turn rule is gone. Every turn is one shot, or three in Sudden Death.

**How to check:** run `npm run dev`, then use **Test with 2** and **Test with 6** on the start screen.

## 3. Add an optional leaderboard

- An optional email adds a player's finished games to one shared board, ranked by wins, then points.
- Emails are stored only as a keyed hash and never returned by the API.
- A name or record changes only when a game finishes, in the same transaction that saves it.

**Worth a close look:** emails are not verified, and the hashing key sits in the same database. `PRODUCT.md` lists both as limitations, and suggests Postgres if the board becomes something people rely on.

**How to check:** finish a game with an email on at least one seat, then open `/leaderboard`.

## 4. Record a six-player demo

- `npm run demo` plays a whole game with six phones side by side and records a narrated Playwright trace. Adding `-- --video` makes an MP4 instead.
- The server accepts `PORT` and `DATABASE_PATH`, so the demo never touches a real database.
- Playwright (Apache 2.0) is a development dependency only.

**How to check:** `npx playwright install chromium`, then `npm run demo`.
