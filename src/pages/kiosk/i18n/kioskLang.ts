import { createContext, useContext } from 'react'
import { DEFAULT_KIOSK_LANG, type KioskLang } from './langs'

export interface KioskLangState {
  lang: KioskLang
  setLang: (lang: KioskLang) => void
}

export const KioskLangContext = createContext<KioskLangState>({ lang: DEFAULT_KIOSK_LANG, setLang: () => {} })

/** Mijoz tanlagan til — faqat shu ochiq kiosk sahifasida; qurilma sozlamasiga (`settingsStore`) yozilmaydi. */
export const useKioskLang = (): KioskLangState => useContext(KioskLangContext)

const TURKISH_LETTERS: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }

/**
 * Qidiruv uchun: kichik harfda, turkcha harflar oddiy lotinda — kiosk klaviaturasida ular bo'lmasligi mumkin ("cay" —
 * "Çay", "kizartma" — "Kızartması"). `İ` kichik harfda "i" + ustki nuqta (U+0307) bo'ladi — nuqta olib tashlanadi.
 */
export const searchKey = (text: string): string => text.toLowerCase().replace(/\u0307/g, '').replace(/[çğıöşü]/g, (letter) => TURKISH_LETTERS[letter])

/** Tarkib ro'yxati ajratgichi. */
export const listSeparator = (lang: KioskLang): string => (lang === 'zh' ? '、' : lang === 'ur' ? '، ' : ', ')
