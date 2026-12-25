import { CalendarCheck } from 'lucide-react'
import { useState } from 'react'
import { useOutlet } from 'react-router'
import { useHrMonth } from '@/api/queries'
import { Card } from '@/components/ui/Card'
import Pagination from '@/components/ui/Pagination'
import { usePagination } from '@/components/ui/usePagination'
import { monthOf } from '@/domain/dates'
import { useHr } from './hrContext'
import { matchesStaff } from './hrText'
import MonthGrid, { GridLegend } from './MonthGrid'
import MonthPicker from './MonthPicker'
import StaffListPlaceholder from './StaffListPlaceholder'
import StaffSearch from './StaffSearch'
import { useFreeRow } from './useFreeRow'
import { useHeld } from './useHeld'

const ROWS = 20

/** Davomat: butun oy jadvali — kim necha kun keldi (bugungi va boshqa bitta kun — «Kunlik» da). */
export default function AttendancePage() {
  const hr = useHr()
  const outlet = useOutlet(hr)
  const { month, branchId, today } = hr
  const [search, setSearch] = useState('')
  // joriy oyda bugungi katak ham yangilanib tursin
  const query = useHrMonth({ month, branchId }, { refetchMs: month === monthOf(today) ? 60_000 : undefined })
  const { data, stale } = useHeld(query)
  const rows = (data?.items ?? []).filter((row) => matchesStaff(search, row.staff.fullName, row.staff.employeeNo))
  const isFree = useFreeRow()
  const { pageItems, pagination } = usePagination(rows, `${month}|${branchId}|${search}`, ROWS)

  // xodim sahifasi ochiq — jadval o'rnida u (qidiruv va sahifa shu yerda saqlanib turadi)
  if (outlet) return outlet

  return (
    <Card className="overflow-hidden">
      <div className="space-y-3 border-b border-neutral-200 p-3">
        <div className="flex flex-wrap items-center gap-3">
          <MonthPicker />
          <StaffSearch value={search} onChange={setSearch} />
        </div>
        {rows.length > 0 && <GridLegend rows={rows} />}
      </div>
      {rows.length === 0 ? (
        <div className="p-4">
          <StaffListPlaceholder icon={CalendarCheck} query={{ data, error: query.error }} searching={search.trim() !== ''} />
        </div>
      ) : (
        <div className={`transition-opacity ${stale ? 'opacity-50' : ''}`}>
          <MonthGrid days={data?.days ?? []} rows={pageItems} checked={data?.items.some((row) => row.planName !== null && !isFree(row)) ?? false} />
          <Pagination {...pagination} />
        </div>
      )}
    </Card>
  )
}
