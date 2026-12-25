import type { DateKey, HrDayStatus, HrLeave, HrPlan } from '@/domain/types'
import { dateRange } from '@/domain/dates'
import type { Dict } from '@/i18n/uz'
import { formatClock, formatDateKey } from '@/lib/format'
import { matchesWords } from '@/lib/search'

/** `2026-12` → "Dekabr 2026" */
export const monthLabel = (month: string, t: Dict): string => `${t.hr.months[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`

/** "05.12" */
export const dayMonth = (key: DateKey): string => formatDateKey(key).slice(0, 5)

/** "09:00–18:00"; kiritilmagan vaqt — "…", ikkalasi ham yo'q — "—". */
export const clockRange = (from: string | null, to: string | null): string =>
  from || to ? `${from ? formatClock(from) : '…'}–${to ? formatClock(to) : '…'}` : '—'

/** Ism bo'yicha ham, tabel raqami bo'yicha ham qidirish. */
export const matchesStaff = (query: string, name: string, employeeNo: number): boolean => matchesWords(query, [`${name} ${employeeNo}`])

/** Ruxsat muddati: "05.12.2026 – 07.12.2026 (3 kun)" yoki "05.12.2026, 09:00–12:00". */
export function leavePeriod(leave: Pick<HrLeave, 'type' | 'dateFrom' | 'dateTo' | 'date' | 'timeFrom' | 'timeTo'>, t: Dict): string {
  if (leave.type === 'hours') {
    return `${leave.date ? formatDateKey(leave.date) : ''}, ${clockRange(leave.timeFrom, leave.timeTo)}`
  }
  const from = leave.dateFrom ?? ''
  const to = leave.dateTo ?? from
  // "(3 kun)" ikki qatorga bo'linmasin
  const days = `(${t.hr.leave.days(dateRange(from, to).length)})`.replaceAll(' ', '\u00a0')
  return from === to ? `${formatDateKey(from)} ${days}` : `${formatDateKey(from)} – ${formatDateKey(to)} ${days}`
}

/** Ish kunlari: "Du–Sh", "Du, Ch, Ju", "Har kuni". */
export function workDaysText(days: HrPlan['workDays'], t: Dict): string {
  const sorted = [...days].sort((a, b) => a - b)
  if (sorted.length === 7) return t.hr.plans.everyDay
  const names = sorted.map((day) => t.hr.weekdays[day - 1])
  const inRow = sorted.length > 2 && sorted[sorted.length - 1] - sorted[0] === sorted.length - 1
  return inRow ? `${names[0]}–${names[names.length - 1]}` : names.join(', ')
}

/** Kun holati yorlig'i (matnli). */
export const DAY_CHIP: Record<HrDayStatus, string> = {
  present: 'bg-emerald-50 text-emerald-700',
  late: 'bg-amber-50 text-amber-800',
  absent: 'bg-red-50 text-red-700',
  notWorked: 'bg-neutral-100 text-neutral-500',
  leave: 'bg-sky-50 text-sky-700',
  dayOff: 'bg-neutral-100 text-neutral-500',
  future: 'bg-neutral-100 text-neutral-400',
  noPlan: 'bg-neutral-100 text-neutral-500',
  inactive: 'bg-neutral-100 text-neutral-400',
}

/** Tugma bosilmagan kun — qizil qator ustida ham ajralib tursin. */
export const PROBLEM_CHIP = 'bg-red-100 text-red-800'
