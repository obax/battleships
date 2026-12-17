import { useState } from 'react'
import { Button } from './ui'

/** Copies the link, and falls back to showing it where copying is blocked. */
export function CopyLink({ label, url }: { label: string; url: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'blocked'>('idle')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
      window.setTimeout(() => setState('idle'), 2000)
    } catch {
      setState('blocked')
    }
  }
  if (state === 'blocked') {
    return (
      <input
        readOnly
        aria-label={label}
        value={url}
        onFocus={(e) => e.currentTarget.select()}
        className="min-h-12 w-full rounded-xl border border-line bg-white px-4"
      />
    )
  }
  return (
    <Button variant="secondary" onClick={copy} className="w-full">
      {state === 'copied' ? 'Invite link copied' : label}
    </Button>
  )
}
