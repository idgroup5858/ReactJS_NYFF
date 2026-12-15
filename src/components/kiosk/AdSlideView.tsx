import type { KioskAdSlide } from '@/domain/types'
import { assetUrl } from '@/lib/assetUrl'

const FIT = { cover: 'object-cover', contain: 'object-contain', fill: 'object-fill' } as const
const POSITION = { top: 'object-top', center: 'object-center', bottom: 'object-bottom' } as const

/**
 * Kiosk reklamasining bitta rasmi bannerni to'ldiradi: `cover` — butun joyni egallaydi, ortig'i kesiladi (`position` —
 * qaysi qismi ko'rinadi); `contain` — rasm butun ko'rinadi, bo'sh joyda o'sha rasm xira; `fill` — joyga cho'ziladi.
 * Kioskda ham, admin oldindan ko'rishida ham shu.
 */
export default function AdSlideView({ slide }: { slide: KioskAdSlide }) {
  const src = assetUrl(slide.image)
  return (
    <div className="relative h-full w-full overflow-hidden bg-coal">
      {slide.fit === 'contain' && (
        <img src={src} alt="" aria-hidden="true" draggable={false} className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-2xl select-none" />
      )}
      <img
        src={src}
        alt=""
        draggable={false}
        className={`relative h-full w-full select-none ${FIT[slide.fit]} ${slide.fit === 'cover' ? POSITION[slide.position] : ''}`}
      />
    </div>
  )
}
