import type { DateKey } from './types.ts'

const pad = (value: number) => String(value).padStart(2, '0')

/** Mahalliy vaqt bo'yicha sana: `2026-10-23`. Buyurtma raqami har kuni shu kalit bo'yicha 1 dan boshlanadi. */
export function dateKey(date: Date): DateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** `2026-10-23` → mahalliy yarim tun. */
export function parseDateKey(key: DateKey): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = parseDateKey(key)
  date.setDate(date.getDate() + days)
  return dateKey(date)
}

/** Oy kaliti: `2026-10-23` → `2026-10` (`<input type="month">` va backend shakli). */
export const monthOf = (key: DateKey): string => key.slice(0, 7)

/** Oyning birinchi kuni: `2026-10` → `2026-10-01`. */
export const monthStart = (month: string): DateKey => `${month}-01`

/** Oyning oxirgi kuni: `2026-10` → `2026-10-31`. */
export function monthEnd(month: string): DateKey {
  const date = parseDateKey(monthStart(month))
  return dateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0))
}

/** [months] oy oldinga (manfiy — orqaga): `2026-01`, −1 → `2025-12`. */
export function addMonths(month: string, months: number): string {
  const date = parseDateKey(monthStart(month))
  return monthOf(dateKey(new Date(date.getFullYear(), date.getMonth() + months, 1)))
}

/** Hafta kuni: 1 — dushanba … 7 — yakshanba. */
export function weekdayOf(key: DateKey): number {
  return parseDateKey(key).getDay() || 7
}

/** [from] dan [to] gacha (ikkalasi ham kiradi) har bir kun. */
export function dateRange(from: DateKey, to: DateKey): DateKey[] {
  const days: DateKey[] = []
  for (let key = from; key <= to && days.length < 400; key = addDays(key, 1)) days.push(key)
  return days
}
