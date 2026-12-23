import { createContext } from 'react'
import type { LocalizedText } from '@/domain/types'
import type { Dict } from './uz'

/** Sahifaning bir qismida qurilma tilidan boshqa til: lug'at va taom nomini tanlash. */
export interface LocaleOverride {
  dict: Dict
  localize: (text: LocalizedText) => string
}

/**
 * Faqat kiosk (`KioskLangProvider`) beradi: mijoz tanlagan til (xitoy, koreys, hind, urdu ham) shu kiosk sahifasidan
 * tashqariga chiqmaydi. Kassa, oshxona, admin, TV bu provayder ichida EMAS — ularda doim `null`, ya'ni qurilma
 * sozlamasidagi til (`Lang`: faqat uz / ru / en).
 */
export const LocaleOverrideContext = createContext<LocaleOverride | null>(null)
