/** Every player's view side by side, so one person can play a whole game. */
export function DevPage({ id, tokens }: { id: string; tokens: string[] }) {
  return (
    <main className="flex h-svh gap-2 overflow-x-auto bg-line p-2">
      {tokens.map((token, index) => (
        <iframe
          key={token}
          title={`Player ${index + 1}`}
          src={`/g/${id}?p=${encodeURIComponent(token)}`}
          className="h-full w-[390px] shrink-0 rounded-xl bg-paper"
        />
      ))}
    </main>
  )
}
