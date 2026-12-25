import { useOutletContext } from 'react-router'
import type { DateKey, ID } from '@/domain/types'

export type HrTab = 'daily' | 'attendance' | 'pay' | 'leaves' | 'plans' | 'penalties' | 'events'

/** Tab manzillari — tartibi ekrandagidek. */
export const HR_TAB_PATHS: Record<HrTab, string> = {
  daily: '/admin/hr',
  attendance: '/admin/hr/davomat',
  pay: '/admin/hr/oylik',
  leaves: '/admin/hr/ruxsat',
  plans: '/admin/hr/reja',
  penalties: '/admin/hr/jarima',
  events: '/admin/hr/otishlar',
}

export const HR_TABS = Object.keys(HR_TAB_PATHS) as HrTab[]

/** Hamma tablar uchun umumiy tanlov ([HrLayout] saqlaydi — tab almashsa ham, xodimdan qaytilsa ham qoladi). */
export interface HrContext {
  /** ochiq tab — xodim sahifasi ham shu tab ichida ochiladi, orqaga ham shunga qaytadi */
  tab: HrTab
  /** tanlangan filial; `undefined` — hamma filial (so'rovga qo'shilmaydi) */
  branchId: ID | undefined
  branches: { id: ID; name: string }[]
  /** filial nomi; `null` — "Hamma filial" */
  branchName: (id: ID | null) => string
  /** «Kunlik» da tanlangan kun (`?date=`); `null` — bugun */
  day: DateKey | null
  /** ko'rilayotgan oy (`2026-12`) */
  month: string
  setMonth: (month: string) => void
  today: string
  /** ochiq tab manzili, «Kunlik» da tanlangan kuni bilan — xodim sahifasidan shunga qaytiladi */
  listPath: string
  /** shu tab ichida xodim sahifasi */
  staffPath: (staffId: ID) => string
}

export const useHr = () => useOutletContext<HrContext>()
