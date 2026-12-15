import { useEffect, useState } from 'react'
import { useKioskAds } from '@/api/queries'
import AdSlideView from '@/components/kiosk/AdSlideView'
import AppPromoBanner from '@/components/kiosk/AppPromoBanner'
import { useT } from '@/i18n'

/**
 * Kiosk menyusining eng tepasidagi reklama — navbar uning tagidan boshlanadi. Admin qo'ygan rasmlar ("Menyu" →
 * "Kiosk reklamasi") belgilangan soniyada sekin almashib turadi; rasm yo'q (yoki server eski — javob bermadi) —
 * standart "Ilovani yuklab oling" (QR) banneri. Bosilmaydi — faqat ko'rsatish uchun. Balandligi — ekranning 22% i.
 */
export default function KioskAdsBanner() {
  const t = useT()
  const query = useKioskAds()
  const slides = query.data?.slides ?? []
  const count = slides.length
  const intervalMs = (query.data?.intervalSec ?? 5) * 1000
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (count < 2) return
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), intervalMs)
    return () => window.clearInterval(timer)
  }, [count, intervalMs])

  const active = count > 0 ? index % count : 0
  // birinchi yuklanguncha — bo'sh sariq joy (standart banner chaqnab, keyin rasmga almashib ketmasin)
  const loading = !query.data && !query.error

  return (
    <section aria-label={t.kiosk.adsLabel} className="relative h-[22vh] shrink-0 overflow-hidden bg-[#fed501]">
      {loading ? null : count === 0 ? (
        <AppPromoBanner />
      ) : (
        slides.map((slide, slideIndex) => (
          <div
            key={`${slideIndex}:${slide.image}`}
            aria-hidden={slideIndex !== active}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${slideIndex === active ? 'opacity-100' : 'opacity-0'}`}
          >
            <AdSlideView slide={slide} />
          </div>
        ))
      )}
      {count > 1 && (
        <div aria-hidden="true" className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/30 px-2.5 py-1.5 backdrop-blur-sm">
          {slides.map((slide, slideIndex) => (
            <span
              key={`${slideIndex}:${slide.image}`}
              className={`h-2 rounded-full bg-white transition-all duration-300 ${slideIndex === active ? 'w-6' : 'w-2 opacity-50'}`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
