# Battleships

A two-player, server-authoritative game of Battleships. One player creates a
game and sends the other a link; the server keeps each fleet secret and
referees every shot.

## Running it

Requires Node 22.13 or later. No database server, Docker or environment
variables.

```bash
npm install
npm run dev
```

Then open <http://localhost:5173>.

- `npm run dev` starts the API on port 8787 and the Vite dev server on 5173
  (which proxies `/api`).
- `npm test` runs every test (engine, API, client).
- `npm run typecheck`, `npm run lint`, `npm run lint:fix` (Biome).
- `npm run check` runs lint, typecheck and tests together.

The SQLite database is created at `server/data/battleships.db` on first run.
Delete it to start fresh.

To serve a production build from one process: `npm run build -w client`
then `npm start -w server` and open <http://localhost:8787>.

## Playing

1. Click **New game** in the lobby. You get two links, one per player.
2. Open one yourself and send the other to your opponent. Opening the second
   link starts the game. For a real two-player game on one machine, open the
   second link in a private window.
3. Place your fleet (click to place, **R** to rotate, **Randomise** if you
   are in a hurry), then **Ready**.
4. Take turns firing at the target grid until one fleet is sunk.
5. The post-game screen shows the scores and the running series between the
   two players. **Rematch** starts the next game on the same links, with the
   loser firing first.

**Play both sides:** the lobby's _Play both sides_ button opens `/dev/:id`,
which shows both players' views in two panes so one person can play a
whole game. Handy for development and demos.

### Rules

- 10×10 board; fleet of Carrier (5), Battleship (4), Cruiser (3),
  Submarine (3), Destroyer (2).
- Ships may touch but not overlap.
- Players alternate shots. (The engine also supports "shoot again on a hit",
  see `turnRule` in `GameConfig`.)
- A ship is announced as sunk on the shot that hits its last square. The game
  ends when a whole fleet is sunk.

## How it is built

```
server/
  src/game/     pure TypeScript game engine, no framework imports
    types.ts    the state shape (GameState is what gets persisted)
    board.ts    coordinates, placement validation, random fleets
    game.ts     applyEvent(): the one state machine (join / place / fire)
    view.ts     viewFor(): what one player is allowed to see
    stats.ts    per-game scoring
  src/store.ts  SQLite persistence (node:sqlite), JSON state + a few columns
  src/app.ts    Hono HTTP API
  src/index.ts  entry point
client/
  src/hooks/use-game.ts   the one place the client talks to the API (polls every second)
  src/pages/              lobby, game page, dev (side-by-side) page
  src/pages/screens/      waiting, placement, play, post-game
  src/components/board.tsx  the grid, shared by every screen
```

The client imports the engine's types and board geometry straight from
`server/src/game` (aliased as `@server`), so there is one copy of the rules.

### Game flow

`waiting → placing → p1_turn | p2_turn → finished`

Every transition happens in `applyEvent` in `server/src/game/game.ts`. It
takes a state and an event, returns a new state, and throws a `GameError`
(with a code) for anything illegal: wrong phase, not your turn, square already
shot, fleet doesn't fit.

### Hidden information

Each player has a secret token carried in their link (`/g/:id?p=<token>`).
`GET /api/games/:id?p=<token>` returns `viewFor(state, player)`: your own
board in full, the opponent's only as the shots you have fired and the ships
you have sunk. Opponent ship positions never leave the server.

### API

| Method | Path                     | Body                    | Notes                                   |
| ------ | ------------------------ | ----------------------- | --------------------------------------- |
| POST   | `/api/games`             |                         | Creates a game, returns both links      |
| GET    | `/api/games/:id`         |                         | Your view; opening it counts as joining |
| POST   | `/api/games/:id/place`   | `{ placements: [...] }` | Confirms your fleet                     |
| POST   | `/api/games/:id/fire`    | `{ row, col }`          | Returns your updated view               |
| POST   | `/api/games/:id/rematch` |                         | Creates (or returns) the next game      |

All take `?p=<token>`. Errors are `{ error: { code, message } }`; engine
rejections are 400 for bad input and 409 for a legal request the game can't
accept right now.

### Real-time

The client polls once a second from `useGame`. It is deliberately the
simplest thing that works; swapping to server-sent events would touch one
file on each side.
