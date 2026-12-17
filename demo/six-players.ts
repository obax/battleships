/**
 * Plays one six-player game with all six phones on screen, and records it
 * as a Playwright trace, or as a video with --video.
 *
 *   npm run demo
 *   npx playwright show-trace demo/output/six-players-trace.zip
 *
 *   npm run demo -- --video
 *
 * The video needs ffmpeg with libx264, from PATH or FFMPEG_PATH.
 *
 * Needs Chromium once: npx playwright install chromium
 */
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { GameView } from '@battleships/shared/api'
import { coordKey, formatCoord } from '@battleships/shared/board'
import type { Coord, PlayerIndex } from '@battleships/shared/types'
import { chromium, type FrameLocator, type Page } from 'playwright'

const PORT = 8790
const CAPTAINS = ['Olivier', 'William', 'Emma', 'Diego', 'Sam', 'Pedro']
const [OLIVIER, WILLIAM, , , , PEDRO] = CAPTAINS.keys()
const root = path.resolve(import.meta.dirname, '..')
const output = path.join(root, 'demo/output')
const asVideo = process.argv.includes('--video')

// Each phone gets its own hostname, and so its own storage, like a real one.
const origin = (seat: number) => `http://p${seat + 1}.localhost:${PORT}`

const STAGE = `<!doctype html><title>Battleships: six players at once</title>
<style>
  body { margin: 0; background: #e2dfd6; font-family: system-ui, sans-serif; color: #141416 }
  #caption { height: 92px; box-sizing: border-box; padding: 22px 28px; background: #141416; color: #fbfaf7; font-size: 36px; font-weight: 500 }
  #phones { display: flex; gap: 16px; padding: 16px }
  figure { margin: 0; border-radius: 18px; outline: 0 solid #5e6ad2; transition: outline-width .2s }
  figure.on { outline-width: 8px }
  figcaption { font-size: 22px; font-weight: 600; padding: 8px 12px }
  #card { position: fixed; inset: 0; display: none; flex-direction: column; justify-content: center; gap: 36px; padding: 0 160px; background: #fbfaf7 }
  #card.on { display: flex }
  #card svg { width: 300px }
  #card h1 { margin: 0; font-size: 150px; font-weight: 500; letter-spacing: -.035em; line-height: 1 }
  #card p { margin: 0; font-size: 48px }
  iframe { display: block; width: 384px; height: 844px; border: 0; border-radius: 18px; background: #fbfaf7 }
</style>
<div id="caption" role="status"></div>
<div id="phones">${CAPTAINS.map(
  (name, i) =>
    `<figure><figcaption>${name}</figcaption><iframe id="phone${i}" allow="autoplay"></iframe></figure>`,
).join('')}</div>
<div id="card"><svg viewBox="0 0 584 148" aria-label="Alecto"><path fill="currentColor" d="M34.587 72.3913C35.9946 63.9457 41.625 58.1141 52.0815 58.1141C63.9457 58.1141 69.7772 64.3478 69.7772 76.212V78.625C53.087 78.8261 39.6141 80.2337 25.538 84.8587C8.44565 90.8913 0 102.152 0 116.832C0 137.543 15.2826 148 35.7935 148C48.663 148 61.5326 142.973 69.9783 131.31C70.1794 136.538 70.7826 141.163 71.788 144.783H103.56C101.75 139.152 100.543 131.913 100.543 117.837V76.413C100.543 51.2772 84.4565 33.1793 53.4891 33.1793C25.7391 33.1793 7.03804 48.0598 3.82065 72.3913H34.587ZM30.7663 114.821C30.7663 104.766 38.6087 97.125 69.7772 96.5217V100.745C69.7772 115.625 58.9185 126.685 45.2446 126.685C36.1957 126.685 30.7663 122.06 30.7663 114.821ZM113.413 144.783H144.179V0H113.413V144.783ZM257.793 109.19H225.62C222.402 119.043 215.565 123.467 205.511 123.467C192.239 123.467 184.196 114.217 182.587 96.9239H256.989V90.087C256.989 54.6957 236.679 33.1793 204.304 33.1793C172.13 33.1793 151.217 53.8913 151.217 90.6902C151.217 126.283 171.929 148 205.511 148C232.054 148 252.163 134.125 257.793 109.19ZM204.304 57.712C215.565 57.712 222.804 65.1522 225.217 79.2283H183.19C185.603 65.1522 192.842 57.712 204.304 57.712ZM361.353 75.6087C357.533 47.2554 337.625 33.1793 312.489 33.1793C280.717 33.1793 260.207 53.8913 260.207 90.6902C260.207 126.082 280.315 148 312.69 148C337.826 148 357.332 134.929 361.957 107.783H331.19C328.978 117.837 322.543 123.065 313.293 123.065C299.217 123.065 291.777 111.603 291.777 90.6902C291.777 69.5761 298.815 58.1141 312.489 58.1141C321.337 58.1141 328.576 62.9402 330.587 75.6087H361.353ZM372.614 109.592C372.614 134.728 383.674 148 406.799 148C415.043 148 421.88 146.793 425.299 145.185V122.06H419.467C406.196 122.06 403.38 116.228 403.38 105.772V59.9239H425.5V36.5978H403.38V11.462H372.614V36.5978H359.342V59.9239H372.614V109.592ZM478.788 148C510.962 148 532.076 127.288 532.076 90.6902C532.076 55.2989 511.565 33.1793 478.788 33.1793C446.614 33.1793 425.701 53.8913 425.701 90.6902C425.701 126.283 446.011 148 478.788 148ZM478.788 123.065C464.913 123.065 457.272 111.603 457.272 90.6902C457.272 69.5761 464.712 58.1141 478.788 58.1141C492.864 58.1141 500.505 69.7772 500.505 90.6902C500.505 111.804 493.065 123.065 478.788 123.065Z" /> <rect fill="#5e6ad2" x="552.989" y="114.62" width="30.163" height="30.163" rx="1.81" /></svg><h1></h1><p></p></div>`

/** Full-size frames as Chromium paints them, joined by ffmpeg afterwards. */
async function filmPage(page: Page) {
  const frames = path.join(output, 'frames')
  mkdirSync(frames)
  const times: number[] = []
  const cdp = await page.context().newCDPSession(page)
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = path.join(frames, `${times.length}.jpg`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    times.push(metadata.timestamp ?? Date.now() / 1000)
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92 })

  return async () => {
    await cdp.send('Page.stopScreencast')
    const last = times.length - 1
    const length = times[last] - times[0]
    const list = times.map((t, i) => {
      const shown = i < last ? Math.max(times[i + 1] - t, 0.001) : 0.04
      return `file '${i}.jpg'\nduration ${shown.toFixed(4)}`
    })
    writeFileSync(path.join(frames, 'list.txt'), list.join('\n'))
    const fades = `fade=in:d=0.6,fade=out:st=${(length - 0.8).toFixed(2)}:d=0.8`
    execFileSync(
      process.env.FFMPEG_PATH ?? 'ffmpeg',
      [
        ...['-v', 'error', '-y', '-f', 'concat', '-i', 'list.txt'],
        ...['-vf', `fps=30,${fades},format=yuv420p`],
        ...['-c:v', 'libx264', '-preset', 'slow', '-crf', '20'],
        ...['-movflags', '+faststart', path.join(output, 'six-players.mp4')],
      ],
      { cwd: frames, stdio: 'inherit' },
    )
    rmSync(frames, { recursive: true })
  }
}

async function startServer() {
  const server = spawn('npx', ['tsx', 'server/src/index.ts'], {
    cwd: root,
    env: { ...process.env, PORT: String(PORT), DATABASE_PATH: ':memory:' },
    stdio: ['ignore', 'ignore', 'inherit'],
    detached: true,
  })
  for (let i = 0; i < 100; i++) {
    const up = await fetch(`http://localhost:${PORT}`).catch(() => null)
    if (up?.ok) return server
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error('The game server did not start')
}

class Stage {
  private step = 0
  tokens: string[] = []
  gameId = ''

  constructor(readonly page: Page) {}

  phone(seat: PlayerIndex): FrameLocator {
    return this.page.frameLocator(`#phone${seat}`)
  }

  button(seat: PlayerIndex, name: string | RegExp) {
    return this.phone(seat).getByRole('button', {
      name,
      exact: typeof name === 'string',
    })
  }

  open(seat: PlayerIndex, url: string) {
    return this.page.locator(`#phone${seat}`).evaluate((el, src) => {
      ;(el as HTMLIFrameElement).src = src
    }, origin(seat) + url)
  }

  async spotlight(...seats: PlayerIndex[]) {
    await this.page.evaluate((on) => {
      document.querySelectorAll('figure').forEach((el, i) => {
        el.classList.toggle('on', on.includes(i))
      })
    }, seats)
  }

  /** A full-screen title, for the start and end of the video. */
  async card(title: string, line: string, hold: number) {
    await this.page.evaluate(
      ([h1, p]) => {
        const card = document.getElementById('card') as HTMLElement
        card.querySelector('h1')?.replaceChildren(h1)
        card.querySelector('p')?.replaceChildren(p)
        card.classList.add('on')
      },
      [title, line],
    )
    await this.page.waitForTimeout(hold)
  }

  async hideCard() {
    await this.page.evaluate(() =>
      document.getElementById('card')?.classList.remove('on'),
    )
  }

  /** One numbered chapter of the story, captioned on screen. */
  async beat(caption: string, play: () => Promise<void>, hold = 1800) {
    this.step += 1
    const { tracing } = this.page.context()
    if (!asVideo) await tracing.group(`${this.step}. ${caption}`)
    await this.page.evaluate((text) => {
      const el = document.getElementById('caption')
      if (el) el.textContent = text
    }, caption)
    await this.page.waitForTimeout(900)
    await play()
    await this.page.waitForTimeout(hold)
    if (!asVideo) await tracing.groupEnd()
    console.log(`${this.step}. ${caption}`)
  }

  async call<T = GameView>(
    seat: PlayerIndex,
    action = '',
    body?: object,
  ): Promise<T> {
    const res = await fetch(
      `http://localhost:${PORT}/api/games/${this.gameId}${action}?p=${this.tokens[seat]}`,
      {
        method: action ? 'POST' : 'GET',
        headers: { 'content-type': 'application/json' },
        body: body && JSON.stringify(body),
      },
    )
    if (!res.ok) throw new Error(`${action}: ${await res.text()}`)
    return (await res.json()) as T
  }
}

/** Chooses a square that will hit, or will miss, for a story worth watching. */
class Director {
  constructor(
    private stage: Stage,
    private fleets: Coord[][],
  ) {}

  private pick(view: GameView, target: PlayerIndex, hit: boolean): Coord {
    const used = new Set(view.players[target].incoming.map(coordKey))
    const ship = this.fleets[target].filter((c) => !used.has(coordKey(c)))
    if (hit) return ship[0]
    const occupied = new Set(this.fleets[target].map(coordKey))
    const size = view.config.boardSize
    const water = Array.from({ length: size * size }, (_, i) => ({
      row: Math.floor(i / size),
      col: i % size,
    })).filter((c) => !used.has(coordKey(c)) && !occupied.has(coordKey(c)))
    return water[(view.turns * 7) % water.length]
  }

  /** A shot taken by hand on that player's phone. */
  async tap(target: PlayerIndex, hit: boolean, pause = 900) {
    const view = await this.stage.call(OLIVIER)
    const seat = view.turnPlayer as PlayerIndex
    const at = this.pick(view, target, hit)
    const phone = this.stage.phone(seat)
    await this.stage.spotlight(seat)
    await phone.getByRole('heading', { name: /^Your turn/ }).waitFor()
    await this.stage.button(seat, new RegExp(`^${CAPTAINS[target]} `)).click()
    await this.stage.button(seat, formatCoord(at)).click()
    await this.stage.page.waitForTimeout(pause / 2)
    await this.stage.button(seat, /^Fire at/).click()
    await this.stage.page.waitForTimeout(pause)
  }

  /** The same shot without the ceremony, for skipping ahead. */
  async quick(view: GameView, target: PlayerIndex, hit: boolean) {
    await this.stage.call(view.turnPlayer as PlayerIndex, '/fire', {
      target,
      ...this.pick(view, target, hit),
    })
  }
}

async function play(page: Page) {
  const stage = new Stage(page)
  const everyone = [...CAPTAINS.keys()]
  const { tracing } = page.context()

  await page
    .context()
    .route('**/stage', (route) =>
      route.fulfill({ contentType: 'text/html', body: STAGE }),
    )
  await page.goto(`http://localhost:${PORT}/stage`)
  // Warm every phone before recording, so the trace opens on the story.
  for (const seat of everyone) {
    await stage.open(seat, '/')
    await stage.phone(seat).getByRole('heading').first().waitFor()
  }
  let finishVideo = async () => {}
  if (asVideo) {
    await stage.card('Battleships', 'Six captains, one tea break.', 300)
    finishVideo = await filmPage(page)
    await page.waitForTimeout(2800)
    await stage.hideCard()
  } else {
    await tracing.start({ screenshots: true, snapshots: true, sources: true })
  }

  await stage.beat('Olivier starts a game for the tea break', async () => {
    await stage.spotlight(OLIVIER)
    await stage.phone(OLIVIER).getByLabel('Your name').fill(CAPTAINS[OLIVIER])
    const created = page.waitForResponse(
      (r) => r.url().endsWith('/api/games') && r.request().method() === 'POST',
    )
    await stage.button(OLIVIER, /^Create game/).click()
    const seat = (await (await created).json()) as { id: string; token: string }
    stage.gameId = seat.id
    stage.tokens[OLIVIER] = seat.token
    await stage.button(OLIVIER, 'Ready').waitFor()
  })

  await stage.beat('Five colleagues join from the same link', async () => {
    const guests = everyone.slice(1)
    await stage.spotlight(...guests)
    for (const seat of guests) {
      await stage.open(seat, `/g/${stage.gameId}`)
      await stage.phone(seat).getByLabel('Your name').fill(CAPTAINS[seat])
    }
    for (const seat of guests) {
      const joined = page.waitForResponse((r) => r.url().endsWith('/join'))
      await stage.button(seat, 'Join game').click()
      stage.tokens[seat] = (
        (await (await joined).json()) as { token: string }
      ).token
    }
  })

  await stage.beat('All six place their fleets at once', async () => {
    await stage.spotlight(...everyone)
    for (const seat of everyone) await stage.button(seat, 'Shuffle').click()
    await page.waitForTimeout(900)
    for (const seat of everyone) await stage.button(seat, 'Ready').click()
    await page.waitForTimeout(1200)
  })

  const fleets: Coord[][] = []
  for (const seat of everyone) {
    const { yourFleet } = await stage.call(seat)
    // Shortest ship first, so a sinking comes early.
    fleets.push((yourFleet ?? []).toReversed().flatMap((s) => s.cells))
  }
  const director = new Director(stage, fleets)

  await stage.beat('Olivier seals the line-up', async () => {
    await stage.spotlight(OLIVIER)
    await stage.button(OLIVIER, 'Start game').click()
  })

  await stage.beat(
    'One shot each, and every phone sees every shot',
    async () => {
      for (const seat of everyone) {
        await director.tap((seat + 1) % everyone.length, seat % 2 === 0)
      }
    },
  )

  await stage.beat('Damage is shared: everyone turns on Pedro', async () => {
    for (;;) {
      const view = await stage.call(OLIVIER)
      if (view.players[PEDRO].out) break
      const mine = view.turnPlayer === PEDRO
      const hits = view.players[PEDRO].incoming.filter(
        (x) => x.result === 'hit',
      ).length
      // Only the last few shots are played by hand, to keep the pace up.
      if (fleets[PEDRO].length - hits > 3) {
        await director.quick(view, mine ? OLIVIER : PEDRO, !mine)
        await page.waitForTimeout(250)
        continue
      }
      await director.tap(mine ? OLIVIER : PEDRO, !mine, 600)
    }
  })

  await stage.beat('Pedro is out, but secretly backs William', async () => {
    await stage.spotlight(PEDRO)
    const phone = stage.phone(PEDRO)
    await phone.getByRole('heading', { name: /^Your fleet is sunk/ }).waitFor()
    await page.waitForTimeout(1200)
    await phone.getByText(CAPTAINS[WILLIAM], { exact: true }).click()
    await page.waitForTimeout(700)
    await stage.button(PEDRO, 'Back William').click()
  })

  await stage.beat('Skipping ahead to the last two', async () => {
    await stage.spotlight()
    for (;;) {
      const view = await stage.call(OLIVIER)
      if (view.suddenDeath) break
      for (const p of view.players) {
        if (!p.out || p.index === PEDRO) continue
        const { backing } = await stage.call(p.index)
        if (backing?.canPick) {
          await stage.call(p.index, '/back', { player: OLIVIER })
        }
      }
      const others = view.players.filter((p) => !p.out && p.index > WILLIAM)
      const last = others.at(-1)?.index
      const seat = view.turnPlayer as PlayerIndex
      if (last === undefined) {
        // William closes in on Olivier, who only lands a few.
        await director.quick(
          view,
          seat === WILLIAM ? OLIVIER : WILLIAM,
          seat === WILLIAM,
        )
      } else if (seat <= WILLIAM) await director.quick(view, last, true)
      else await director.quick(view, seat === last ? OLIVIER : last, false)
      await page.waitForTimeout(90)
    }
  })

  await stage.beat('Sudden Death: three shots every turn', async () => {
    await stage.spotlight(OLIVIER, WILLIAM)
    await stage
      .phone(WILLIAM)
      .getByRole('heading', { name: /^Sudden death/ })
      .waitFor()
    await page.waitForTimeout(2500)
    for (const seat of everyone) {
      await stage.button(seat, /^(Take your three shots|Watch)$/).click()
    }
    for (;;) {
      const view = await stage.call(OLIVIER)
      if (view.phase === 'finished') break
      const hunter = view.turnPlayer === WILLIAM
      await director.tap(hunter ? OLIVIER : WILLIAM, hunter, 700)
    }
  })

  await stage.beat(
    'William wins, and everyone gets a rank and an award',
    async () => {
      for (const seat of everyone) {
        await stage
          .phone(seat)
          .getByRole('button', { name: 'Rematch' })
          .waitFor()
      }
      await stage.spotlight(WILLIAM, PEDRO)
    },
    4500,
  )

  await stage.beat('One tap each for a rematch, with fresh seas', async () => {
    await stage.spotlight(...everyone)
    await stage.button(PEDRO, 'Rematch').click()
    for (const seat of everyone.slice(0, PEDRO)) {
      await stage.button(seat, 'Join the rematch').click()
    }
    for (const seat of everyone) await stage.button(seat, 'Ready').waitFor()
  })

  if (asVideo) {
    await stage.card('Back to work', 'Or one more game.', 3200)
    await finishVideo()
  } else {
    await tracing.stop({ path: path.join(output, 'six-players-trace.zip') })
  }
}

async function main() {
  rmSync(path.join(output, 'frames'), { recursive: true, force: true })
  mkdirSync(output, { recursive: true })
  const server = await startServer()
  const browser = await chromium.launch({
    // The stage page is made up on the spot, so Chrome does not count it as
    // local and would refuse to frame the game.
    args: ['--disable-features=LocalNetworkAccessChecks'],
  })
  try {
    const context = await browser.newContext({
      viewport: { width: 2416, height: 1030 },
    })
    const page = await context.newPage()
    await play(page)
    await context.close()
    console.log(`\nRecorded to ${output}`)
  } finally {
    await browser.close()
    // The server runs under npx and tsx, so stop the whole group.
    if (server.pid) process.kill(-server.pid)
  }
}

await main()
