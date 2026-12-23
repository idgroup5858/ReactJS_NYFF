import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useT } from '@/i18n'
import Flag from './Flag'
import { useKioskLang } from './kioskLang'
import { FOREIGN_LANGS, KIOSK_LANGS, type KioskLang } from './langs'

/**
 * Kiosk tepa panelidagi til tanlovi. Keng ekranda hamma bayroqlar ochiq turadi — o'zbekcha kirib ketgan mijoz ham
 * boshqa tillar borligini ko'radi; tanlangani sariq, nomi bilan. Tor ekranda (1024 px dan kam) — ro'yxat.
 */
export default function KioskLangMenu() {
  return (
    <>
      <FlagRow />
      <FlagDropdown />
    </>
  )
}

function FlagRow() {
  const t = useT()
  const { lang, setLang } = useKioskLang()
  return (
    <div role="radiogroup" aria-label={t.common.language} className="hidden shrink-0 items-center gap-0.5 lg:flex">
      {KIOSK_LANGS.map(({ value, label, flag }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={value === lang}
          aria-label={label}
          onClick={() => setLang(value)}
          className={`flex h-11 min-w-10 cursor-pointer items-center justify-center gap-2 rounded text-sm font-bold whitespace-nowrap transition-colors xl:min-w-11 ${value === lang ? 'bg-taxi px-2.5 text-coal' : 'hover:bg-neutral-100'}`}
        >
          <Flag src={flag} size="lg" />
          {value === lang && <span>{label}</span>}
        </button>
      ))}
    </div>
  )
}

/** Tor ekran: tugmada tanlangan bayroq va orqasida yana uchtasi — boshqa tillar borligi bilinsin; bosilsa — ro'yxat. */
function FlagDropdown() {
  const t = useT()
  const { lang, setLang } = useKioskLang()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const current = KIOSK_LANGS.find((item) => item.value === lang) ?? KIOSK_LANGS[0]
  // chet tillari: o'zbekcha ekranda ham boshqa til borligi ko'rinsin
  const others = KIOSK_LANGS.filter(({ value }) => value !== lang && (FOREIGN_LANGS as readonly KioskLang[]).includes(value)).slice(0, 3)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t.common.language}: ${current.label}`}
        className="flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded border border-neutral-200 bg-white px-3 text-sm font-bold whitespace-nowrap text-neutral-700 transition-colors hover:border-select"
      >
        <Flag src={current.flag} />
        <span className="hidden gap-1 border-l border-neutral-200 pl-2 sm:flex">
          {others.map((item) => (
            <Flag key={item.value} src={item.flag} />
          ))}
        </span>
        <ChevronDown size={16} className={`shrink-0 text-neutral-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" aria-label={t.common.language} className="absolute top-full right-0 z-40 mt-2 w-60 rounded-card bg-surface p-1.5 text-neutral-900 shadow-float ring-1 ring-black/5">
          {KIOSK_LANGS.map(({ value, label, flag }) => (
            <button
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={value === lang}
              onClick={() => {
                setLang(value)
                setOpen(false)
              }}
              className={`flex h-13 w-full cursor-pointer items-center gap-3 rounded px-3 text-left text-base font-semibold transition-colors ${value === lang ? 'bg-brand-50' : 'hover:bg-neutral-100'}`}
            >
              <Flag src={flag} />
              <span className="flex-1">{label}</span>
              {value === lang && <Check size={18} className="shrink-0 text-select" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
