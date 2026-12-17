export function EmailField({
  value,
  onChange,
}: {
  value: string
  onChange: (email: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-2 font-medium">
        <span>
          Work email <span className="font-normal text-muted">(optional)</span>
        </span>
        <input
          type="email"
          value={value}
          onChange={(e) => onChange(e.target.value.trim())}
          maxLength={254}
          autoComplete="email"
          aria-describedby="email-hint"
          placeholder="Leave empty to play off the record"
          className="min-h-13 rounded-xl border border-line bg-white px-4 text-lg font-normal outline-accent placeholder:text-base placeholder:text-muted focus-visible:outline-2"
        />
      </label>
      <p id="email-hint" className="text-sm text-muted">
        Puts your games on the leaderboard. Never shown.
      </p>
    </div>
  )
}
