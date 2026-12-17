import type { ReactNode } from 'react'

interface ButtonProps {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'inverse'
  type?: 'button' | 'submit'
  className?: string
}

const VARIANTS = {
  primary:
    'min-h-14 bg-ink text-paper text-lg disabled:bg-panel disabled:text-muted',
  secondary:
    'min-h-12 border border-line bg-white text-ink enabled:hover:border-ink disabled:text-muted',
  inverse: 'min-h-14 bg-paper text-ink text-lg',
}

export function Button({
  children,
  onClick,
  disabled,
  variant = 'primary',
  type = 'button',
  className = '',
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`flex touch-manipulation items-center justify-center rounded-full px-5 font-medium outline-offset-2 outline-accent transition-colors focus-visible:outline-3 enabled:cursor-pointer disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

/** Page heading, closed with the accent full stop. */
export function Heading({
  children,
  className = 'text-4xl',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <h1
      className={`font-medium leading-[1.06] tracking-[-0.035em] text-balance ${className}`}
    >
      {children}
      <span className="text-(--grid-accent)">.</span>
    </h1>
  )
}

/** The standard phone-first page: one column, main action at the bottom. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col gap-4 p-4 pb-6">
      {children}
    </main>
  )
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/30 bg-white px-4 py-3 text-danger"
    >
      {children}
    </p>
  )
}
