import type { LeaderboardEntry } from '@battleships/shared/api'
import { useEffect, useState } from 'react'
import { AlectoLogo } from '../components/alecto-logo'
import { Backdrop } from '../components/grid-lines'
import { Button, Heading, Notice } from '../components/ui'
import { api } from '../lib/api'
import { plural } from '../lib/format'
import { navigate } from '../lib/router'
import { recallRankedToken } from '../lib/seat'

export function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .leaderboard(recallRankedToken())
      .then(setEntries, (err: Error) => setError(err.message))
  }, [])

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col gap-4 p-4 pb-6 md:max-w-6xl md:gap-14 md:p-8">
      <Backdrop />
      <AlectoLogo />
      <div className="flex flex-1 flex-col gap-4 md:grid md:flex-none md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-start md:gap-x-16">
        <div className="contents md:flex md:flex-col md:gap-5">
          <Heading className="text-5xl md:text-7xl">Leaderboard</Heading>
          <p className="text-lg">
            Wins first, then points. A permanent record, unlike most lunch
            breaks.
          </p>
          {entries && entries.length > 0 && <Leader entries={entries} />}
          <p className="order-1 text-sm text-muted md:order-none">
            Only captains who gave an email appear here. Emails are never shown.
          </p>
          <Button
            className="order-2 mt-auto md:order-none md:mt-0"
            onClick={() => navigate('/')}
          >
            Start a game
          </Button>
        </div>
        <div>
          {error && <Notice>{error}</Notice>}
          {entries?.length === 0 && (
            <p className="rounded-2xl border border-line bg-white p-4">
              No games on the record yet. Add your email when you start one, and
              take first place by default.
            </p>
          )}
          {entries && entries.length > 0 && <Table entries={entries} />}
        </div>
      </div>
    </main>
  )
}

function Leader({ entries }: { entries: LeaderboardEntry[] }) {
  const [leader] = entries
  const you = entries.find((e) => e.you)
  const gap = you ? leader.wins - you.wins : 0
  return (
    <div className="rounded-2xl bg-tint p-4">
      <p className="text-xl font-medium break-words">
        {leader.you ? 'You hold the lead' : `${leader.name} holds the lead`}
      </p>
      <p>
        {plural(leader.wins, 'win')}
        {you && !leader.you && gap > 0 && `, ${gap} ahead of you`}.
      </p>
    </div>
  )
}

function Table({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <table className="w-full border-collapse bg-paper text-right tabular-nums md:text-xl">
      <thead>
        <tr className="text-sm text-muted">
          <th scope="col" className="w-9 md:w-12">
            <span className="sr-only">Rank</span>
          </th>
          <th scope="col" className="pb-2 text-left font-medium">
            Captain
          </th>
          <th scope="col" className="w-14 pb-2 font-medium md:w-24">
            Games
          </th>
          <th scope="col" className="w-12 pb-2 font-medium md:w-24">
            Won
          </th>
          <th scope="col" className="w-16 pr-2 pb-2 font-medium md:w-24">
            Points
          </th>
        </tr>
      </thead>
      <tbody>
        {entries.map((e) => (
          <tr
            key={e.rank}
            className={`border-t border-line ${e.you ? 'bg-tint' : ''}`}
          >
            <td className="py-3 pl-2 text-left font-medium">{e.rank}</td>
            <th
              scope="row"
              className="py-3 text-left font-medium [overflow-wrap:anywhere]"
            >
              {e.name}
              {e.you && ' (you)'}
            </th>
            <td>{e.games}</td>
            <td className="font-semibold">{e.wins}</td>
            <td className="pr-2">{e.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
