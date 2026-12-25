import { useHrPlans } from '@/api/queries'
import type { HrMonthRow } from '@/domain/types'
import { workedFreely } from './hrPlan'

/** Oy jadvalidagi xodim erkin rejada ishlaganmi: unda ish kunlari soni, "Kechikdi" va "Kelmadi" yo'q. */
export function useFreeRow(): (row: HrMonthRow) => boolean {
  const plans = useHrPlans().data
  return (row) =>
    workedFreely(
      Object.values(row.days),
      plans?.find((plan) => plan.id === row.staff.planId),
    )
}
