# Battleships Game

A game of Battleships for two to six players, with a TypeScript backend built with
Hono and a React frontend built with Vite. The client and server share game
types, board helpers, and API contracts through an npm workspace.

The reasoning behind the rules and design is in [PRODUCT.md](PRODUCT.md).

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

## What Is Implemented

- One invite link for up to six players, each with a private seat.
- Quick (8×8, three ships) and Classic (10×10, five ships) modes.
- Tap-to-move ship placement that starts from a legal random fleet.
- Free-for-all turns with shared damage, and skipping for idle players.
- Sudden Death once two players remain and either has one ship left.
- Secret backing for knocked-out players, then a ranked table with awards.
- Server-controlled state, with views that keep intact fleets, tokens and
  picks secret.
- An optional email that counts a player's games towards a shared leaderboard.
- SQLite persistence, wins across a series, and rematches.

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
│   │       └── stats.ts          # Points, final standings, awards
│   └── data/                     # Local SQLite database, created on first run
├── client/
│   └── src/
│       ├── hooks/use-game.ts     # API actions and polling
│       ├── lib/api.ts            # HTTP client
│       ├── pages/                # Start, join, game page, development page
│       │   └── screens/          # One per stage of the game
│       └── components/           # Boards and reusable UI
├── demo/                         # Recorded six-player walkthrough
├── PRODUCT.md                    # Product and design decisions
├── package.json                  # npm workspaces and root scripts
└── README.md
```

This is the starting layout. You can change it where it helps your implementation.

## Getting Started

### Prerequisites

- Node.js **22.13 or later** and npm.

No API keys or environment variables are required. `PORT` and `DATABASE_PATH`
optionally override where the server listens and stores its data. SQLite is provided by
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

### Playing a Game

1. Open the frontend, enter your name, pick a mode and click **Create game**.
2. Use **Copy invite link** and send it to up to five other people.
3. Move ships by tapping them, or keep the suggested fleet, then click **Ready**.
4. Once everyone is ready, the host clicks **Start game**.
5. On your turn, pick a rival, tap a square to aim, then fire.
6. Use **Rematch** at the end to play again with whoever joins.

In development the start screen also has **Test with 2** and **Test with 6**,
which open every player's view side by side at `/dev/:id`.

### Recording the Demo

```bash
npx playwright install chromium   # once
npm run demo
npx playwright show-trace demo/output/six-players-trace.zip
```

This plays a six-player game with all six phones on screen, and saves a
narrated trace in `demo/output`. `npm run demo -- --video` saves it as an MP4
instead, which needs ffmpeg. It uses its own port and an
in-memory database.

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

## API Endpoints

| Method | Path                     | Body                     | Behaviour                                                       |
| ------ | ------------------------ | ------------------------ | --------------------------------------------------------------- |
| POST   | `/api/games`             | `{ name, mode, email? }` | Creates a game and returns the host's private seat              |
| GET    | `/api/games/:id/invite`  | None                     | Names, mode, and whether seats are open. No token needed        |
| POST   | `/api/games/:id/join`    | `{ name, email? }`       | Takes a seat and returns it. No token needed                    |
| GET    | `/api/games/:id`         | None                     | Returns the caller's view                                       |
| POST   | `/api/games/:id/place`   | `{ placements: [...] }`  | Confirms the caller's fleet                                     |
| POST   | `/api/games/:id/remove`  | `{ player }`             | Host only: frees the seat of someone still placing ships        |
| POST   | `/api/games/:id/start`   | None                     | Host only: seals the line-up and starts                         |
| POST   | `/api/games/:id/fire`    | `{ target, row, col }`   | Fires at one rival's board                                      |
| POST   | `/api/games/:id/skip`    | None                     | Ends the current player's turn once they have been idle for 30s |
| POST   | `/api/games/:id/back`    | `{ player }`             | Knocked-out players only: backs a survivor                      |
| POST   | `/api/games/:id/rematch` | None                     | Opens the next game in the series, or takes a seat in it        |
| GET    | `/api/leaderboard`       | None                     | Everyone who has played with an email. No token needed          |

Every other call requires `?p=<token>`. The invite link is `/g/:id`, and a
private seat is `/g/:id?p=<token>`. API errors have the shape
`{ error: { code, message } }`.

The client polls once per second through `useGame`.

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

Ships are named after the pain points of buying a house.

| Ship                | Cells | Quick (8×8) | Classic (10×10) |
| ------------------- | ----- | ----------- | --------------- |
| HMS Broken Chain    | 5     | No          | Yes             |
| HMS Slow Search     | 4     | Yes         | Yes             |
| HMS Lost Paperwork  | 3     | Yes         | Yes             |
| HMS Endless Enquiry | 3     | No          | Yes             |
| HMS Gazumper        | 2     | Yes         | Yes             |

Ships can be placed horizontally or vertically. They must fit entirely on
the board and cannot overlap; touching ships are allowed.

On your turn you fire at any rival who is still afloat. A shot hits if it
targets an occupied cell, and a ship sinks when all its cells have been hit,
whoever hit them. Losing an entire fleet knocks a player out; the last player
afloat wins.

A game moves through three phases: `lobby`, `playing` and `finished`.

## Technologies Used

- **Backend:** TypeScript, Node.js, Hono, Zod, SQLite (`node:sqlite`).
- **Frontend:** React, TypeScript, Vite, Tailwind CSS.
- **Shared code:** npm workspaces and `@battleships/shared`.
- **Testing and tooling:** Vitest, Testing Library, Biome, Playwright (demo only).
