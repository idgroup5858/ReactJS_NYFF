import type { Dict } from '@/i18n/uz'
import { minutesSince } from './useNow'

/** Filial HR dasturi shu vaqt ichida murojaat qilgan bo'lsa — ishlayapti. */
export const HR_FRESH_MINUTES = 15

/** O'tgan vaqt so'z bilan: "hozirgina", "3 daqiqa oldin", "5 soat oldin", "2 kun oldin" (2 kungacha — soatda). */
export function agoText(iso: string, now: Date, t: Dict): string {
  const minutes = Math.max(0, Math.floor(minutesSince(iso, now)))
  if (minutes < 1) return t.admin.branches.agoNow
  if (minutes < 60) return t.admin.branches.agoMinutes(minutes)
  if (minutes < 48 * 60) return t.admin.branches.agoHours(Math.floor(minutes / 60))
  return t.admin.branches.agoDays(Math.floor(minutes / 1440))
}

/** Yaqinda ([HR_FRESH_MINUTES] ichida) murojaat bo'lganmi; hech qachon (`null`) — yo'q. */
export const isFresh = (iso: string | null, now: Date): boolean => iso !== null && minutesSince(iso, now) < HR_FRESH_MINUTES
