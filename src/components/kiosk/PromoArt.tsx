import { useId } from 'react'

/**
 * Google Play belgisi — uchlari dumaloq uchburchak: chap — ko'k, tepa — yashil, o'ng — sariq, past — qizil.
 * Rangli bo'laklar uchburchak shaklida qirqiladi (`clipPath`); sahifada bir necha nusxa — har biriga o'z id si.
 */
export function GooglePlayIcon({ className }: { className?: string }) {
  const clipId = `gplay${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <defs>
        <clipPath id={clipId}>
          <path d="M3.5 4.8Q3.5 2.2 5.77 3.47L18.73 10.73Q21 12 18.73 13.27L5.77 20.53Q3.5 21.8 3.5 19.2Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {/* ko'k — butun fon (bo'laklar orasida oq chiziq ko'rinmasin), qolganlari ustidan */}
        <rect width="24" height="24" fill="#4285f4" />
        <path fill="#34a853" d="M12.8 12-6-7.8h30V0Z" />
        <path fill="#fbbc04" d="M12.8 12 24 0h6v24h-6Z" />
        <path fill="#ea4335" d="M12.8 12 24 24v7.8H-6Z" />
      </g>
    </svg>
  )
}

/** Play Market rasmlaridagi katta xira burger: tepa bulochka, kotlet, past bulochka. */
export function BurgerMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 200" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M24 84C24 36 70 8 120 8s96 28 96 76c0 7-6 12-14 12H38c-8 0-14-5-14-12Z" />
      <rect x="8" y="108" width="224" height="34" rx="17" />
      <path d="M20 154h200c0 23-20 40-48 40H68c-28 0-48-17-48-40Z" />
    </svg>
  )
}
