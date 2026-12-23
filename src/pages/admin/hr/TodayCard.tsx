import { ChevronRight, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useHrToday } from '@/api/queries'
import { Card } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import type { HrToday, HrTodayItem } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import { formatClock, formatDateKey, formatDuration, formatNumber } from '@/lib/format'
import { useHr } from './hrContext'
import { DAY_CHIP } from './hrText'
import { useHeld } from './useHeld'

type Group = 'all' | 'came' | 'late' | 'absent' | 'leave'

/** "Keldi" — kech kelganlar ham (backend sanog'i bilan bir xil). */
const IN_GROUP: Record<Group, (item: HrTodayItem) => boolean> = {
  all: () => true,
  came: (item) => item.status === 'present' || item.status === 'late',
  late: (item) => item.status === 'late',
  absent: (item) => item.status === 'absent',
  leave: (item) => item.status === 'leave',
}

/** Bugungi ro'yxat: kim keldi, kechikdi, kelmadi, ruxsatda; xodimni bosganda — uning sahifasi. */
function TodayModal({ today, initial, onClose }: { today: HrToday; initial: Group; onClose: () => void }) {
  const t = useT()
  const navigate = useNavigate()
  const { branchId, branchName, staffPath } = useHr()
  const [group, setGroup] = useState(initial)
  const items = today.items.filter(IN_GROUP[group])
  const count = (value: Group) => today.items.filter(IN_GROUP[value]).length

  const open = (item: HrTodayItem) => {
    onClose()
    void navigate(staffPath(item.staffId))
  }

  return (
    <Modal title={`${t.hr.today.title}, ${formatDateKey(today.date)}`} onClose={onClose} size="wide">
      <div className="space-y-3">
        <SegmentedControl<Group>
          label={t.hr.today.title}
          value={group}
          onChange={setGroup}
          options={[
            { value: 'came', label: `${t.hr.today.came}: ${count('came')}` },
            { value: 'late', label: `${t.hr.today.late}: ${count('late')}` },
            { value: 'absent', label: `${t.hr.today.absent}: ${count('absent')}` },
            { value: 'leave', label: `${t.hr.today.leave}: ${count('leave')}` },
            { value: 'all', label: `${t.common.all}: ${count('all')}` },
          ]}
        />
        {items.length === 0 ? (
          <EmptyState icon={UserRound} title={t.hr.today.empty} />
        ) : (
          <ul className="divide-y divide-neutral-100">
            {items.map((item) => (
              <li key={item.staffId}>
                <button
                  type="button"
                  onClick={() => open(item)}
                  className="flex w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded px-2 py-2 text-left transition-colors hover:bg-brand-50/60"
                >
                  <span className="min-w-0 flex-[1_1_10rem]">
                    <span className="block truncate text-sm font-semibold text-neutral-900">{item.fullName}</span>
                    <span className="block truncate text-xs text-neutral-500">
                      {[`№${item.employeeNo}`, branchId === undefined ? branchName(item.branchId) : null, item.planName ?? t.hr.noPlan].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="text-xs text-neutral-600 tabular-nums">
                    {[item.firstIn && t.hr.today.inAt(formatClock(item.firstIn)), item.lastOut && t.hr.today.outAt(formatClock(item.lastOut))].filter(Boolean).join(', ')}
                  </span>
                  <span className={`shrink-0 rounded-chip px-2 py-0.5 text-[11px] font-bold ${DAY_CHIP[item.status]}`}>
                    {item.status === 'late' && item.lateSeconds > 0 ? t.hr.today.lateBy(formatDuration(item.lateSeconds, t)) : t.hr.day[item.status]}
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-neutral-300" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}

/** Bugun: nechta xodim keldi, kechikdi, kelmadi, ruxsatda (har 30 soniyada yangilanadi); bosilsa — kimligi. */
export default function TodayCard() {
  const t = useT()
  const { branchId, today } = useHr()
  const query = useHrToday(branchId, { refetchMs: 30_000 })
  const { data, stale } = useHeld(query)
  const [opened, setOpened] = useState<Group | null>(null)

  const cells: { group: Group; label: string; value: number | undefined; hint?: string; tone: string }[] = [
    { group: 'came', label: t.hr.today.came, value: data?.present, hint: data && t.hr.today.ofTotal(data.total), tone: 'text-emerald-700' },
    { group: 'late', label: t.hr.today.late, value: data?.late, hint: data && t.hr.today.lateOf(data.present), tone: 'text-amber-700' },
    { group: 'absent', label: t.hr.today.absent, value: data?.absent, tone: 'text-red-700' },
    { group: 'leave', label: t.hr.today.leave, value: data?.onLeave, tone: 'text-sky-700' },
  ]

  return (
    <Card className="overflow-hidden">
      <p className="flex flex-wrap items-baseline gap-x-2 px-4 py-2 text-sm font-bold text-neutral-900">
        {t.hr.today.title}
        <span className="text-xs font-medium text-neutral-500 tabular-nums">{formatDateKey(data?.date ?? today)}</span>
        {query.error && !data ? <span className="text-xs font-medium text-red-700">{errorMessage(query.error)}</span> : null}
      </p>
      <div className={`grid grid-cols-2 gap-px border-t border-neutral-200 bg-neutral-200 transition-opacity lg:grid-cols-4 ${stale ? 'opacity-50' : ''}`}>
        {cells.map((cell) => (
          <button
            key={cell.group}
            type="button"
            disabled={!data}
            onClick={() => setOpened(cell.group)}
            title={t.hr.today.who}
            className="group flex items-center justify-between gap-2 bg-surface px-4 py-2.5 text-left transition-colors enabled:cursor-pointer enabled:hover:bg-neutral-50"
          >
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">{cell.label}</span>
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className={`text-2xl font-extrabold tabular-nums ${cell.tone}`}>{cell.value === undefined ? '—' : formatNumber(cell.value)}</span>
                {cell.hint && <span className="text-xs text-neutral-500">{cell.hint}</span>}
              </span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-neutral-300 transition-colors group-hover:text-neutral-500" />
          </button>
        ))}
      </div>
      {opened && data && <TodayModal today={data} initial={opened} onClose={() => setOpened(null)} />}
    </Card>
  )
}
