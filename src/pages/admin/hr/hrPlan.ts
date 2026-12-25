import type { HrDayStatus, HrPlan } from '@/domain/types'
import type { Dict } from '@/i18n/uz'
import { formatDuration } from '@/lib/format'
import { clockRange } from './hrText'

const clockSeconds = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number)
  return (hours * 60 + minutes) * 60
}

/** Rejadagi bir kunlik ish vaqti (tushlik ayrilmaydi) — backend `dailyPlanSeconds` bilan bir xil. */
export function planSeconds({ checkIn, checkOut }: Pick<HrPlan, 'checkIn' | 'checkOut'>): number {
  if (!checkIn || !checkOut) return 0
  const diff = clockSeconds(checkOut) - clockSeconds(checkIn)
  return diff < 0 ? diff + 86_400 : diff
}

/** Kunlik haqning 1 soati — backend `hourlyRateOf` bilan bir xil. */
export const dailyToHourly = (salary: number, seconds: number): number => salary / (seconds / 3600 || 1)

/** Erkin reja: hamma kun ish kuni va kelish vaqti tekshirilmaydi — kechikish ham, "kelmadi" ham yo'q (backenddagidek). */
export const isFreePlan = (plan: Pick<HrPlan, 'checkPenalty' | 'workDays'>): boolean => !plan.checkPenalty && plan.workDays.length === 7

/** Rejada birorta vaqtga jarima yoqilganmi. */
export const hasPenalty = (plan: Pick<HrPlan, 'checkPenalty' | 'breakPenalty' | 'overtimePenalty'>): boolean =>
  plan.checkPenalty || plan.breakPenalty || plan.overtimePenalty

/**
 * Oy erkin rejada o'tganmi — "x / 31" o'rniga faqat ishlagan kunlari ko'rsatiladi. Reja oy ichida almashgan yoki
 * o'tgan oy boshqa rejada bo'lgan bo'lishi mumkin — shuning uchun avval kunlariga qaraladi.
 */
export function workedFreely(statuses: HrDayStatus[], plan: HrPlan | null | undefined): boolean {
  if (statuses.some((status) => status === 'absent' || status === 'late' || status === 'dayOff')) return false
  return statuses.includes('notWorked') || (!!plan && isFreePlan(plan))
}

/** Ish vaqti: "09:00–18:00", erkin rejada — "12 soat, istalgan vaqtda". */
export function planTime(plan: HrPlan, t: Dict): string {
  const seconds = planSeconds(plan)
  return isFreePlan(plan) && seconds > 0 ? t.hr.plans.anyTime(formatDuration(seconds, t)) : clockRange(plan.checkIn, plan.checkOut)
}
