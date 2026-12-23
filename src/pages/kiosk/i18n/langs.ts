import cn from '@/assets/flags/cn.svg'
import gb from '@/assets/flags/gb.svg'
import india from '@/assets/flags/in.svg'
import kr from '@/assets/flags/kr.svg'
import pk from '@/assets/flags/pk.svg'
import ru from '@/assets/flags/ru.svg'
import tr from '@/assets/flags/tr.svg'
import uz from '@/assets/flags/uz.svg'
import { LANGS, type Lang } from '@/domain/types'
import { LANG_LABELS } from '@/i18n'

/**
 * Faqat kioskda bor tillar. `Lang` ga ataylab QO'SHILMAGAN: kassa, oshxona, admin, TV va chek `Lang` (uz / ru / en) bilan
 * ishlaydi — bu tillar ularga o'tib ketsa TypeScript xato beradi. Serverga ham til yuborilmaydi (faqat taom id si va soni).
 */
export const FOREIGN_LANGS = ['tr', 'zh', 'ko', 'hi', 'ur'] as const
export type ForeignLang = (typeof FOREIGN_LANGS)[number]
export type KioskLang = Lang | ForeignLang

/** Har yangi mijoz shu tildan boshlaydi. */
export const DEFAULT_KIOSK_LANG: Lang = 'uz'

export const KIOSK_LANGS: { value: KioskLang; label: string; flag: string }[] = [
  { value: 'uz', label: LANG_LABELS.uz, flag: uz },
  { value: 'ru', label: LANG_LABELS.ru, flag: ru },
  { value: 'en', label: LANG_LABELS.en, flag: gb },
  { value: 'tr', label: 'Türkçe', flag: tr },
  { value: 'zh', label: '中文', flag: cn },
  { value: 'ko', label: '한국어', flag: kr },
  { value: 'hi', label: 'हिन्दी', flag: india },
  { value: 'ur', label: 'اردو', flag: pk },
]

const isStaffLang = (lang: KioskLang): lang is Lang => (LANGS as KioskLang[]).includes(lang)

/** Xodim oynasi (kod, "Ish joyini almashtirish") — mijoz xitoycha tanlab ketgan bo'lsa ham xodim o'zbekcha ko'radi. */
export const staffLang = (lang: KioskLang): Lang => (isStaffLang(lang) ? lang : DEFAULT_KIOSK_LANG)

/** Mijoz cheki: yangi tillarda — inglizcha (chek printerida bu harflar bo'lmasligi mumkin). */
export const receiptLang = (lang: KioskLang): Lang => (isStaffLang(lang) ? lang : 'en')
