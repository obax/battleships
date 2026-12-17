import { MAX_NAME_LENGTH } from '@battleships/shared/types'

export function NameField({
  value,
  onChange,
}: {
  value: string
  onChange: (name: string) => void
}) {
  return (
    <label className="flex flex-col gap-2 font-medium">
      Your name
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={MAX_NAME_LENGTH}
        autoComplete="nickname"
        required
        className="min-h-13 rounded-xl border border-line bg-white px-4 text-lg font-normal outline-accent focus-visible:outline-2"
      />
    </label>
  )
}
