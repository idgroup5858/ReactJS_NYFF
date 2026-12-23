import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import type { Lang } from '@/domain/types'
import { dictOf, localizeText } from '@/i18n'
import { LocaleOverrideContext, type LocaleOverride } from '@/i18n/localeOverride'
import { settingsStore } from '@/store/settingsStore'
import './kioskLang.css'
import { KioskLangContext, useKioskLang } from './kioskLang'
import { DEFAULT_KIOSK_LANG, staffLang, type ForeignLang, type KioskLang } from './langs'
import { translateName } from './menuNames'
import { FOREIGN_DICTS } from './texts'

const isForeign = (lang: KioskLang): lang is ForeignLang => lang in FOREIGN_DICTS

const ownLocale = (lang: Lang): LocaleOverride => ({ dict: dictOf(lang), localize: (text) => localizeText(text, lang) })
const localeOf = (lang: KioskLang): LocaleOverride =>
  isForeign(lang) ? { dict: FOREIGN_DICTS[lang], localize: (text) => translateName(text, lang) } : ownLocale(lang)

/**
 * Kiosk tili. Holat faqat shu komponentda (xotirada): qurilma sozlamasiga yozilmaydi va kiosk yopilsa yo'qoladi — shu
 * kompyuterda keyin kassa ochilsa ham kassir o'z tilini (uz / ru / en) ko'radi. Ichidagi `useT` / `useLocalize` — umumiy
 * komponentlarniki ham (taom kartochkasi, oyna) — mijoz tilida ishlaydi.
 */
export default function KioskLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<KioskLang>(DEFAULT_KIOSK_LANG)
  const locale = useMemo(() => localeOf(lang), [lang])
  const state = useMemo(() => ({ lang, setLang }), [lang])

  // <html data-kiosk-lang> — shrift va yozuv yo'nalishi (kioskLang.css); <html lang> — brauzer tarjima taklif qilmasin.
  // Sozlama o'zgarganda main.tsx `lang` ni qurilma tiliga qaytaradi — shuning uchun undan keyin yana qo'yiladi.
  useLayoutEffect(() => {
    const root = document.documentElement
    const apply = () => {
      root.lang = lang === 'zh' ? 'zh-CN' : lang
      root.dataset.kioskLang = lang
    }
    apply()
    const unsubscribe = settingsStore.subscribe(apply)
    return () => {
      unsubscribe()
      delete root.dataset.kioskLang
      root.lang = settingsStore.get().lang
    }
  }, [lang])

  // xitoy, koreys va urdu shriftlari — faqat kioskda; fayllari kerakli harflar ekranga chiqqanda bo'lak-bo'lak yuklanadi
  useEffect(() => {
    Promise.all([
      import('@fontsource-variable/noto-sans-sc/index.css'),
      import('@fontsource-variable/noto-sans-kr/index.css'),
      import('@fontsource-variable/noto-sans-arabic/index.css'),
    ]).catch(() => {
      // yuklanmasa — Windows'ning o'z shriftlari
    })
  }, [])

  return (
    <KioskLangContext value={state}>
      <LocaleOverrideContext value={locale}>{children}</LocaleOverrideContext>
    </KioskLangContext>
  )
}

/** Kioskdagi xodim oynalari (kod, chiqish): mijoz tili chet tili bo'lsa ham — o'zbekcha. */
export function StaffLocale({ children }: { children: ReactNode }) {
  const lang = staffLang(useKioskLang().lang)
  const locale = useMemo(() => ownLocale(lang), [lang])
  return <LocaleOverrideContext value={locale}>{children}</LocaleOverrideContext>
}
