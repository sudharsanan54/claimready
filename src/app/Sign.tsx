import type { ReactNode } from 'react'

/** The hospital sign: one next step, in large plain words. */
export function Sign({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <div className="sign">
      <svg viewBox="0 0 84 84" aria-hidden="true">
        <rect width="84" height="84" rx="9" />
        <path d="M42 15v50M20 44l22 22 22-22" />
      </svg>
      <div>
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  )
}
