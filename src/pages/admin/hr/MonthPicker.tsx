import { ChevronLeft, ChevronRight } from 'lucide-react'
import { selectClass } from '@/components/ui/styles'
import { addMonths, monthOf } from '@/domain/dates'
import { useT } from '@/i18n'
import { useHr } from './hrContext'
import { monthLabel } from './hrText'

/** Ro'yxatda shuncha oy (undan eskisiga ‹ bilan o'tiladi). */
const MONTHS_BACK = 24

/** Oy tanlash: ‹ Dekabr 2026 › — hamma tab va xodim sahifasida bitta oy. Kelgusi oylar yo'q. */
export default function MonthPicker() {
  const t = useT()
  const { month, setMonth, today } = useHr()
  const current = monthOf(today)
  const list = Array.from({ length: MONTHS_BACK }, (_, index) => addMonths(current, -index))
  const months = list.includes(month) ? list : [...list, month]
  const arrow = 'btn-icon flex h-8 w-8 shrink-0 items-center justify-center rounded'

  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={() => setMonth(addMonths(month, -1))} aria-label={t.hr.prevMonth} title={t.hr.prevMonth} className={arrow}>
        <ChevronLeft size={16} />
      </button>
      <select value={month} onChange={(event) => setMonth(event.target.value)} aria-label={t.hr.month} className={`${selectClass} w-48! font-semibold`}>
        {months.map((value) => (
          <option key={value} value={value}>
            {monthLabel(value, t)}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => setMonth(addMonths(month, 1))}
        disabled={month >= current}
        aria-label={t.hr.nextMonth}
        title={t.hr.nextMonth}
        className={arrow}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  )
}
