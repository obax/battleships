# Battleships Game

A working two-player game of Battleships with a TypeScript backend built with
Hono and a React frontend built with Vite. The client and server share game
types, board helpers, and API contracts through an npm workspace.

## Exercise — Multiplayer Battleships

Extend the existing game into a playable multiplayer version for **2–6 human
players**. Each player has their own fleet and competes against the others in
a free-for-all game. The last player with ships remaining wins.

You are starting from a working two-player implementation. Your task is to
adapt the game model, backend API, and frontend experience to support a
variable number of players. Keep the two-player experience working too.

We're looking for product thinking and the ability to ship. Make pragmatic
trade-offs, explain your reasoning, and aim for a coherent, polished
experience that a group of people would actually want to play. You can go
deeper in either backend or frontend, but the end result should feel complete
and intentional.

**Please make a short bullet-point doc of key product and design decisions you
make along the way.**

### Guidelines

- Read this README and explore the existing implementation before making changes.
- Deliver a working game with clear rules, maintainable code, and a user
  experience that feels good to use.
- Manage your time so the complete multiplayer flow works before the end of
  the allotted time.
- Make sensible choices where the brief leaves room for interpretation, and
  document your decisions and any known limitations.

### Coding Agents and Tools

You're welcome to use coding agents such as Cursor, Copilot, Claude Code, or
Codex as much or as little as you like.

**The product and technical thinking should be yours.** Use agents to help
explore ideas and write code, while staying responsible for deciding what to
build, how it should work, and why. Don't outsource that judgment to an agent.

- Lead the product decisions: what makes the game fun, what to prioritise, and
  how the player experience should work.
- Own the technical approach and architecture, and critically evaluate agent
  suggestions.
- Review and understand the code being written, and be able to talk through it.
- Be prepared to explain your product and technical trade-offs and the reasoning
  behind them.

## Requirements

The requirements are deliberately a bit vague. We'd like to see how you
flesh them out into a game which is fun and enticing.

Multiplayer game would usually means that each new player can join and see their
own board and every other player board. But you can also have fun with it if you
want to interpret it differently.

The most important requirement is that the end-game is actually fun and entertaining.
We don't think the current 2-player game really meets this requirement very well!
Imagine giving it to a 7-year old and their friends, would they enjoy playing it?

Beyond the basic multiplayer functionality, we'd like to see where you focus to make
the game fun.

## What Is Already Implemented

The repository currently supports **two players only**:

- Creating a game with two private player links.
- Manual or random ship placement, with placement validation.
- Alternating turns, hit/miss results, sunk ships, and a winner.
- Server-controlled game state and player views that keep enemy fleets secret.
- SQLite persistence, per-game statistics, series scores, and rematches.
- A development page showing both players' views side by side.

The engine also supports a configurable “shoot again on a hit” rule. The
multiplayer exercise uses one shot per turn.

Several parts of the implementation assume exactly two players, including
player types, fixed-length tuples, turn phases, opponent selection, API
responses, statistics, and screens. Consider the whole flow when adapting
them for a variable number of participants.

## Repository Layout

```text
battleships/
├── shared/                       # @battleships/shared workspace
│   └── src/
│       ├── types.ts              # Public types, fleet rules, config, statistics
│       ├── board.ts              # Coordinates, placement validation, ship helpers
│       ├── api.ts                # API contracts and player-view types
│       └── errors.ts             # Game errors with stable codes
├── server/
│   ├── src/
│   │   ├── index.ts              # HTTP server entry point
│   │   ├── app.ts                # Hono routes, player tokens, request validation
│   │   ├── store.ts              # SQLite persistence
│   │   └── game/
│   │       ├── types.ts          # Persisted game state
│   │       ├── game.ts           # Game creation and state transitions
│   │       ├── view.ts           # What each player is allowed to see
│   │       └── stats.ts          # Per-game statistics
│   └── data/                     # Local SQLite database, created on first run
├── client/
│   └── src/
│       ├── hooks/use-game.ts     # API actions and polling
│       ├── lib/api.ts            # HTTP client
│       ├── pages/                # Lobby, game page, development page
│       │   └── screens/          # Waiting, placement, play, post-game
│       └── components/           # Boards and reusable UI
├── package.json                  # npm workspaces and root scripts
└── README.md
```

This is the starting layout. You can change it where it helps your implementation.

## Getting Started

### Prerequisites

- Node.js **22.13 or later** and npm.

No API keys or environment variables are required. SQLite is provided by
Node's built-in `node:sqlite` module.

### Install and Run

From the repository root:

```bash
npm install
npm run dev
```

This starts:

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:8787](http://localhost:8787)

Vite proxies `/api` requests to the backend. Press `Ctrl+C` to stop both services.

The database is created at `server/data/battleships.db`. To clear local game
data, stop the server and remove the database and any accompanying `-wal` and
`-shm` files.

### Running Services Individually

Run these in separate terminals from the repository root:

```bash
npm run dev -w server
```

```bash
npm run dev -w client
```

### Serving a Production Build Locally

```bash
npm run build -w client
npm start -w server
```

Open [http://localhost:8787](http://localhost:8787). The backend serves the built
frontend and API from the same process.

### Trying the Existing Two-player Game

1. Open the frontend and click **New game**.
2. Open one player link and share the other, or open both links yourself.
3. Place each fleet, using **R** to rotate or **Randomise**, then click **Ready**.
4. Take turns firing until one fleet is sunk.
5. Use **Rematch** to start another game with the same players.

The lobby's **Play both sides** button opens `/dev/:id`, which displays both
players' views for local testing. This helper currently assumes two players.

## Where to Add Code

- **Shared model and contracts:** `shared/src/types.ts` and `shared/src/api.ts`.
- **Board rules:** `shared/src/board.ts`.
- **Game logic:** `server/src/game/game.ts`. Its `applyEvent` function validates
  actions and returns the next state; it has no framework dependencies.
- **Private player views:** `server/src/game/view.ts`.
- **API routes and validation:** `server/src/app.ts`.
- **Persistence and statistics:** `server/src/store.ts` and `server/src/game/stats.ts`.
- **Frontend:** `client/src/pages/`, `client/src/components/`,
  `client/src/hooks/use-game.ts`, and `client/src/lib/api.ts`.

The shared workspace is safe to import from both browser and server code.
Keep private game state and player-view generation on the server.

Add dependencies to the relevant workspace, for example
`npm install <package-name> -w server` or `npm install <package-name> -w client`.

## Current API Endpoints

These describe the existing two-player API. Adapt them as needed for multiplayer.

| Method | Path                     | Body                    | Behaviour                                                            |
| ------ | ------------------------ | ----------------------- | -------------------------------------------------------------------- |
| POST   | `/api/games`             | None                    | Creates a game and returns two player links and a development link   |
| GET    | `/api/games/:id`         | None                    | Returns the caller's view; the first request also joins that player  |
| POST   | `/api/games/:id/place`   | `{ placements: [...] }` | Confirms the caller's fleet                                          |
| POST   | `/api/games/:id/fire`    | `{ row, col }`          | Fires at the other player's board                                    |
| POST   | `/api/games/:id/rematch` | None                    | Creates or returns the next game in the series after a game finishes |

All endpoints for an existing game require `?p=<token>`. Player links use
`/g/:id?p=<token>`. API errors have the shape `{ error: { code, message } }`.

The client polls once per second through `useGame`. You can retain polling
or choose another update mechanism.

## Testing and Validation

Run these commands from the repository root:

```bash
npm test                # Engine, API, and client tests
npm run typecheck       # TypeScript checks across all workspaces
npm run lint            # Biome checks
npm run check           # Lint, typecheck, and tests
```

`npm run test:watch` runs tests in watch mode. `npm run lint:fix` applies
automatic Biome fixes. GitHub Actions runs the same checks, plus a client build,
on every pull request.

Update and extend the existing tests for the multiplayer rules. Focus on
turn rotation, targeting, shared damage, elimination, player limits, and
keeping hidden information out of API responses.

Before finishing, verify a complete game with two players and with six
players in separate tabs or browser windows. Check that every participant
sees updates, eliminated players are skipped, reopening a player link works,
and a fresh game resets the state correctly. Briefly document your approach,
trade-offs, and any remaining limitations.

## How Battleships Works

Each player has a **10×10 board**, with columns A–J and rows 1–10, and the
following fleet:

| Ship       | Cells  |
| ---------- | ------ |
| Carrier    | 5      |
| Battleship | 4      |
| Cruiser    | 3      |
| Submarine  | 3      |
| Destroyer  | 2      |
| **Total**  | **17** |

Ships can be placed horizontally or vertically. They must fit entirely on
the board and cannot overlap; touching ships are allowed.

A shot hits if it targets an occupied cell and misses if it targets empty
water. A ship sinks when all its cells have been hit. In the multiplayer
version, players can attack any remaining opponent on their turn. Damage
from all attackers contributes to sinking that opponent's fleet. Losing an
entire fleet eliminates a player; the last player remaining wins.

The existing game uses the phases `waiting`, `placing`, `p1_turn`, `p2_turn`,
and `finished`. Adapt the state model to represent whose turn it is and which
players remain active in a game of up to six players.

## Technologies Used

- **Backend:** TypeScript, Node.js, Hono, Zod, SQLite (`node:sqlite`).
- **Frontend:** React, TypeScript, Vite, Tailwind CSS.
- **Shared code:** npm workspaces and `@battleships/shared`.
- **Testing and tooling:** Vitest, Testing Library, Biome.
