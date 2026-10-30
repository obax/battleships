import { playerName } from '../lib/format'

/** Both players' views side by side, so one person can play a whole game. */
export function DevPage({
  id,
  tokens,
}: {
  id: string
  tokens: [string, string]
}) {
  return (
    <main className="grid h-screen grid-cols-2 gap-2 bg-slate-200 p-2">
      {tokens.map((token, index) => (
        <div
          key={token}
          className="flex flex-col overflow-hidden rounded-md bg-white"
        >
          <div className="border-b border-slate-200 px-3 py-1 text-sm font-semibold text-slate-600">
            {playerName(index as 0 | 1)}
          </div>
          <iframe
            title={playerName(index as 0 | 1)}
            src={`/g/${id}?p=${encodeURIComponent(token)}`}
            className="h-full w-full"
          />
        </div>
      ))}
    </main>
  )
}
