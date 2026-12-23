import type { QueryState } from '@/api/query'
import { useLatest } from '../usePeriod'

/**
 * Oy yoki filial almashganda yangi javob kelguncha oldingisi xira ([stale]) ko'rinib turadi — jadval sakramaydi. Yangi
 * so'rov xato bersa eskisi ko'rsatilmaydi: boshqa oyning puli shu oyniki bo'lib ko'rinmasin.
 */
export function useHeld<T>(query: QueryState<T>): { data: T | undefined; stale: boolean } {
  const latest = useLatest(query.data)
  if (query.data !== undefined) return { data: query.data, stale: false }
  return query.error ? { data: undefined, stale: false } : { data: latest, stale: latest !== undefined }
}
