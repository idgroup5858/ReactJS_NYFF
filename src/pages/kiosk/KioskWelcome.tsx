import { ChevronRight, MapPin, ShoppingBag, Utensils } from 'lucide-react'
import { useState } from 'react'
import { useKioskImages } from '@/api/queries'
import Brand from '@/components/layout/Brand'
import FoodImage from '@/components/ui/FoodImage'
import type { Branch } from '@/domain/types'
import { useT } from '@/i18n'
import Flag from './i18n/Flag'
import { useKioskLang } from './i18n/kioskLang'
import { KIOSK_LANGS } from './i18n/langs'
import KioskAppSheet from './KioskAppSheet'
import type { KioskOrderType } from './KioskCart'

/**
 * Server javob bermasa (eski server / tarmoq) — standart rasmlar: o'rtada chizburger, tepada va pastda hot-dog.
 * Odatda rasmlarni admin tanlaydi: "Menyu" → "Kiosk rasmlari" (`GET /kiosk/images`).
 */
const DEFAULT_HERO_IMAGES = [
  '/images/products/Screenshot_2-removebg-preview.png',
  '/images/products/pngtree-hotdog-with-sausage-and-salad-ingredients-png-image_19086249-removebg-preview.png',
  '/images/products/66e8a20acf4319d46fd00ddb276865da-removebg-preview.png',
]
/** oq (6px) + sariq (8px) halqa va soya */
const SMALL_RING = 'shadow-[0_0_0_6px_#fff,0_0_0_14px_var(--color-taxi),0_24px_40px_-16px_rgba(0,0,0,0.45)]'

/**
 * Kioskning bosh ekrani ("Och qoldingizmi? Buyurtma bering." — mobil ilova andozasi): katta sarlavha, taom rasmlari,
 * til tanlovi va "Shu yerda / Olib ketaman" tanlovi — bosilgach menyu ochiladi. Filial (manzildagi) yuklanguncha
 * nomi ko'rinmaydi. Mijoz uchun chiqish yo'q: xodim — logotipni 10 soniya bosib turib ([onBrandHold], kod bilan).
 */
export default function KioskWelcome({
  branch,
  onStart,
  onBrandHold,
}: {
  branch: Branch | undefined
  onStart: (type: KioskOrderType) => void
  onBrandHold: () => void
}) {
  const t = useT()
  const { lang, setLang } = useKioskLang()
  const kioskImages = useKioskImages()
  // yuklanguncha — bo'sh oq doiralar (ikonka miltillamasin)
  const heroImages = kioskImages.data ?? (kioskImages.error ? DEFAULT_HERO_IMAGES : null)
  // pastdagi "Ilovani yuklab oling" oynasi — X bilan yopiladi; bosh sahifa qayta ochilganda yana chiqadi
  const [appSheetOpen, setAppSheetOpen] = useState(true)

  const choices: { type: KioskOrderType; icon: typeof Utensils; title: string; hint: string }[] = [
    { type: 'dine_in', icon: Utensils, title: t.kiosk.dineIn, hint: t.kiosk.dineInHint },
    { type: 'takeaway', icon: ShoppingBag, title: t.kiosk.takeaway, hint: t.kiosk.takeawayHint },
  ]

  return (
    // pastdagi oyna ochiq turganda tik kioskda sarlavha va rasm yuqoriroq turadi (rasm oyna ustida to'liq ko'rinsin);
    // oyna yopilganda — silliq joyiga tushadi
    <div
      className={`relative flex min-h-screen flex-col overflow-hidden transition-[padding] duration-500 ease-out ${appSheetOpen ? 'lg:portrait:pb-[24rem]' : ''}`}
    >
      <div className="pointer-events-none absolute -top-40 -right-40 h-[38rem] w-[38rem] rounded-full bg-taxi/40 blur-3xl" />
      <header className="relative flex items-center justify-between gap-4 px-6 py-5 sm:px-10">
        <span className="kiosk-latin">
          <Brand tone="light" size="lg" onHold={onBrandHold} />
        </span>
        {/* "Olib ketaman" tugmasi uslubida: sariq blok, qora doirada sariq ikonka, qalin nom + manzil (bosilmaydi — strelkasiz) */}
        {/* filial yuklanguncha — xuddi shu balandlikdagi bo'sh joy (sarlavha sakramasin) */}
        {!branch && <span aria-hidden="true" className="h-15" />}
        {branch && (
          <div className="flex items-center gap-3 rounded-card bg-taxi py-2 pr-5 pl-2 text-coal shadow-card">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-coal text-taxi">
              <MapPin size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-lg leading-tight font-extrabold whitespace-nowrap">{branch.name}</span>
              {branch.address && <span className="block text-xs text-coal/70">{branch.address}</span>}
            </span>
          </div>
        )}
      </header>

      {/*
        Tik monitor (`md:portrait:`): hammasi markazda, ustma-ust — sarlavha → rasm → til → tugmalar; bitta to'p bo'lib
        ekran o'rtasida turadi (`content-center` — qatorlar butun balandlikka yoyilmaydi, tugmalar pastga qochmaydi). Chap ustun
        `contents` bo'lib, bolalari to'g'ridan-to'g'ri `main` to'riga tushadi va rasm `order` bilan ular orasiga kiradi.
        Yotiq monitorda — avvalgidek ikki ustun.
      */}
      <main className="relative grid flex-1 items-center gap-10 px-6 pb-10 sm:px-10 lg:landscape:grid-cols-[1.1fr_1fr] md:portrait:content-center md:portrait:justify-items-center md:portrait:text-center">
        <div className="space-y-8 md:portrait:contents [@media(orientation:landscape)_and_(max-height:820px)]:space-y-4">
          <h1 className="text-5xl leading-[1.05] font-black tracking-tight text-neutral-950 sm:text-7xl lg:text-6xl xl:text-7xl md:portrait:text-7xl">
            {t.kiosk.welcomeTitle}
            <br />
            <span className="text-neutral-400">{t.kiosk.welcomeAccent}</span>
          </h1>
          <p className="kiosk-lead max-w-lg text-lg text-neutral-600 md:portrait:text-xl">{t.kiosk.welcomeText}</p>

          <div className="flex flex-wrap gap-2 md:portrait:order-2 md:portrait:justify-center" role="radiogroup" aria-label={t.common.language}>
            {KIOSK_LANGS.map(({ value, label, flag }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={value === lang}
                onClick={() => setLang(value)}
                className={`flex h-12 cursor-pointer items-center gap-2.5 rounded border-2 px-4 text-base font-bold whitespace-nowrap transition-colors lg:portrait:px-3 ${value === lang ? 'border-select bg-taxi text-coal' : 'border-transparent bg-white text-neutral-600 shadow-card hover:border-neutral-200'}`}
              >
                <Flag src={flag} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="md:portrait:order-2 md:portrait:w-full md:portrait:max-w-4xl">
            <p className="mb-3 text-[11px] font-bold tracking-[0.2em] text-neutral-400 uppercase">{t.kiosk.chooseType}</p>
            {/* ikkitasi yonma-yon sig'masa (tor ustun) — ustma-ust; matn qisilmaydi */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,21rem),1fr))] gap-3">
              {choices.map(({ type, icon: Icon, title, hint }, index) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => onStart(type)}
                  className={`group flex cursor-pointer items-center gap-4 rounded-card p-5 text-left shadow-card transition-transform active:scale-[0.98] ${index === 0 ? 'bg-coal text-white' : 'bg-taxi text-coal'}`}
                >
                  <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${index === 0 ? 'bg-taxi text-coal' : 'bg-coal text-taxi'}`}>
                    <Icon size={30} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-2xl font-extrabold whitespace-nowrap">{title}</span>
                    <span className={`block text-sm ${index === 0 ? 'text-white/60' : 'text-coal/70'}`}>{hint}</span>
                  </span>
                  <ChevronRight size={28} className="shrink-0 transition-transform group-hover:translate-x-1" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="relative mx-auto hidden aspect-square w-full max-w-xl lg:block md:portrait:order-1 md:portrait:block md:portrait:max-w-2xl [@media(orientation:portrait)_and_(max-height:1500px)]:max-w-lg!">
          <div className="absolute inset-[8%] rounded-full bg-taxi" />
          {/* dumaloq bezak rasmlar — foni shaffof PNG, oq doirada: uchalasi ham doirani to'ldiradi (2026-12-03: kichiklari ham) */}
          {[
            { fit: 'cover' as const, className: 'absolute inset-[14%] h-[72%] w-[72%] rounded-full bg-white shadow-2xl ring-8 ring-white' },
            // kichik rasmlar ham o'rtadagidek: ichida oq, tashqarisida sariq chegara; doira o'lchami o'zgarmagan
            { fit: 'cover' as const, className: `absolute top-[2%] left-[2%] h-[26%] w-[26%] rounded-full bg-white ${SMALL_RING}` },
            { fit: 'cover' as const, className: `absolute right-[0%] bottom-[6%] h-[28%] w-[28%] rounded-full bg-white ${SMALL_RING}` },
          ].map(({ fit, className }, index) =>
            heroImages ? (
              <FoodImage key={index} src={heroImages[index] ?? ''} alt="" fit={fit} className={className} />
            ) : (
              <div key={index} className={className} />
            ),
          )}
        </div>
      </main>

      {appSheetOpen && <KioskAppSheet onClose={() => setAppSheetOpen(false)} />}
    </div>
  )
}
