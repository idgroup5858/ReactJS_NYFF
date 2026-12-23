import { createContext, useContext } from 'react'
import { DEFAULT_KIOSK_LANG, type KioskLang } from './langs'

export interface KioskLangState {
  lang: KioskLang
  setLang: (lang: KioskLang) => void
}

export const KioskLangContext = createContext<KioskLangState>({ lang: DEFAULT_KIOSK_LANG, setLang: () => {} })

/** Mijoz tanlagan til — faqat shu ochiq kiosk sahifasida; qurilma sozlamasiga (`settingsStore`) yozilmaydi. */
export const useKioskLang = (): KioskLangState => useContext(KioskLangContext)

/** Tarkib ro'yxati ajratgichi. */
export const listSeparator = (lang: KioskLang): string => (lang === 'zh' ? '、' : lang === 'ur' ? '، ' : ', ')
