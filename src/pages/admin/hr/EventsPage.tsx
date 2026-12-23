import { ScanFace } from 'lucide-react'
import { useState } from 'react'
import { useOutlet } from 'react-router'
import { useHrEvents } from '@/api/queries'
import { Card } from '@/components/ui/Card'
import Pagination from '@/components/ui/Pagination'
import { tdClass, thClass } from '@/components/ui/styles'
import type { HrEventStatus } from '@/domain/types'
import { useT } from '@/i18n'
import { formatClock, formatDateKey } from '@/lib/format'
import { useDebounced } from '@/lib/useDebounced'
import { usePageState, useServerPage } from '@/pages/warehouse/serverPagination'
import ListPlaceholder from '../orders/ListPlaceholder'
import PeriodFilter from '../PeriodFilter'
import { usePeriod } from '../usePeriod'
import { useHr } from './hrContext'
import StaffName from './StaffName'
import StaffSearch from './StaffSearch'

const ROWS = 20

const CHIP: Record<HrEventStatus, string> = {
  checkIn: 'bg-emerald-50 text-emerald-700',
  breakIn: 'bg-emerald-50 text-emerald-700',
  checkOut: 'bg-amber-50 text-amber-800',
  breakOut: 'bg-amber-50 text-amber-800',
  overtimeIn: 'bg-sky-50 text-sky-700',
  overtimeOut: 'bg-sky-50 text-sky-700',
}

/** Terminallardan o'tishlar: kim, qachon, qaysi filialda; yangisi birinchi. Bugun ko'rilayotganda o'zi yangilanadi. */
export default function EventsPage() {
  const t = useT()
  const hr = useHr()
  const outlet = useOutlet(hr)
  const { branchId, today } = hr
  const period = usePeriod('today')
  const { from, to } = period.range
  const [search, setSearch] = useState('')
  const query = useDebounced(search.trim())
  const pageState = usePageState(`${branchId}|${from}|${to}|${query}`, ROWS)
  const events = useHrEvents({ branchId, from, to, search: query, page: pageState.page, limit: pageState.limit }, { refetchMs: to === today ? 30_000 : undefined })
  const { list, pagination } = useServerPage(events.data, pageState)
  const items = list?.items ?? []

  // xodim sahifasi ochiq — ro'yxat o'rnida u
  if (outlet) return outlet

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 p-3">
        <PeriodFilter period={period} />
        <StaffSearch value={search} onChange={setSearch} />
      </div>
      {items.length === 0 ? (
        <div className="p-4">
          <ListPlaceholder icon={ScanFace} empty={t.hr.events.empty} query={{ data: list, error: events.error }} />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-neutral-200">
                <tr>
                  <th className={thClass}>{t.hr.events.time}</th>
                  <th className={thClass}>{t.hr.employee}</th>
                  <th className={thClass}>{t.hr.events.event}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {items.map((event) => (
                  <tr key={`${event.staffId}-${event.occurredAt}-${event.status}`}>
                    <td className={`${tdClass} tabular-nums`}>
                      <span className="font-bold">{formatClock(event.time)}</span>
                      <span className="block text-xs text-neutral-500">{formatDateKey(event.date)}</span>
                    </td>
                    <td className="max-w-36 min-w-36 px-3 py-2 sm:max-w-64 sm:min-w-40">
                      <StaffName staffId={event.staffId} name={event.fullName} employeeNo={event.employeeNo} branchId={event.branchId} />
                    </td>
                    <td className={tdClass}>
                      <span className={`rounded-chip px-2 py-0.5 text-[11px] font-bold ${CHIP[event.status]}`}>{event.label || t.hr.event[event.status]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination {...pagination} />
        </>
      )}
    </Card>
  )
}
