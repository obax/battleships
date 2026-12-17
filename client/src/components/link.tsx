import type { ReactNode } from 'react'
import { navigate } from '../lib/router'

/** An in-app link that still opens in a new tab when asked to. */
export function Link({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a
      href={to}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        navigate(to)
      }}
      className="-my-2 flex min-h-11 items-center font-medium text-accent-strong underline underline-offset-4 outline-accent focus-visible:outline-2"
    >
      {children}
    </a>
  )
}
