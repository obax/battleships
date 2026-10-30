import type { ReactNode } from 'react'

interface ButtonProps {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  variant?: 'primary' | 'secondary'
  type?: 'button' | 'submit'
}

const VARIANTS = {
  primary:
    'bg-blue-600 text-white hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed',
  secondary:
    'bg-white text-slate-800 border border-slate-300 hover:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed',
}

export function Button({
  children,
  onClick,
  disabled,
  variant = 'primary',
  type = 'button',
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${VARIANTS[variant]}`}
    >
      {children}
    </button>
  )
}

export function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      {children}
    </div>
  )
}

export function Banner({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'active' | 'good' | 'bad'
}) {
  const tones = {
    neutral: 'bg-slate-200 text-slate-800',
    active: 'bg-amber-100 text-amber-900 border border-amber-300',
    good: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
    bad: 'bg-rose-100 text-rose-900 border border-rose-300',
  }
  return (
    <output
      aria-live="polite"
      className={`block rounded-md px-4 py-3 text-center text-lg font-semibold ${tones[tone]}`}
    >
      {children}
    </output>
  )
}
