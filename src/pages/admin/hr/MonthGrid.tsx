import { useNavigate } from 'react-router'
import { thClass } from '@/components/ui/styles'
import { weekdayOf } from '@/domain/dates'
import type { DateKey, HrDayStatus, HrMonthRow } from '@/domain/types'
import { useT } from '@/i18n'
import { formatDuration } from '@/lib/format'
import { useHr } from './hrContext'
import { dayMonth } from './hrText'
import StaffName from './StaffName'

/** Kataklar: rang va (rangni farqlamaydiganlar uchun) belgi — kechikdi "!", kelmadi "×". */
const CELL: Record<HrDayStatus, { className: string; mark?: string }> = {
  present: { className: 'bg-emerald-500' },
  late: { className: 'bg-amber-400 text-black', mark: '!' },
  absent: { className: 'bg-red-500 text-white', mark: '×' },
  leave: { className: 'bg-sky-500' },
  dayOff: { className: 'bg-neutral-200' },
  noPlan: { className: 'border border-dashed border-neutral-400' },
  future: { className: 'border border-neutral-200' },
  inactive: { className: '' },
}

/** izohdagi tartib; kelgusi va ishlamagan kunlar o'zi tushunarli — izohda yo'q */
const LEGEND: HrDayStatus[] = ['present', 'late', 'absent', 'leave', 'dayOff', 'noPlan']

function DayCell({ status, title }: { status: HrDayStatus; title?: string }) {
  const { className, mark } = CELL[status]
  return (
    <span title={title} aria-label={title} role={title ? 'img' : undefined} className={`mx-auto flex h-5 w-5 items-center justify-center rounded-[5px] text-xs leading-none font-black ${className}`}>
      {mark}
    </span>
  )
}

/** Ranglar izohi — jadvaldagi rejasiz xodim bo'lmasa "rejasiz" ham chiqmaydi. */
export function GridLegend({ rows }: { rows: HrMonthRow[] }) {
  const t = useT()
  const used = new Set(rows.flatMap((row) => Object.values(row.days)))
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-600">
      {LEGEND.filter((status) => status !== 'noPlan' || used.has(status)).map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <DayCell status={status} />
          {t.hr.day[status]}
        </li>
      ))}
    </ul>
  )
}

/**
 * Oy jadvali: xodim × kun. Jami (keldi "22 / 26", kechikdi, kelmadi, ishlagan vaqti) ism yonida — surmasdan ko'rinadi,
 * kunlar o'ngda (kartochka ichida suriladi, ism joyida qoladi). Qatorni bosganda — xodim sahifasi.
 */
export default function MonthGrid({ days, rows }: { days: DateKey[]; rows: HrMonthRow[] }) {
  const t = useT()
  const navigate = useNavigate()
  const { today, staffPath } = useHr()
  const totalClass = 'px-2 py-1.5 text-center text-sm whitespace-nowrap tabular-nums'
  const sticky = 'sticky left-0 z-10 border-r border-neutral-200 bg-surface'

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-neutral-200">
          <tr>
            <th className={`${thClass} ${sticky}`}>{t.hr.employee}</th>
            <th className={`${thClass} px-2! text-center!`} title={t.hr.grid.cameHint}>
              {t.hr.grid.came}
            </th>
            <th className={`${thClass} px-2! text-center!`}>{t.hr.grid.late}</th>
            <th className={`${thClass} px-2! text-center!`}>{t.hr.grid.absent}</th>
            <th className={`${thClass} border-r border-neutral-200 px-2! text-center!`}>{t.hr.grid.hours}</th>
            {days.map((day) => {
              const weekday = weekdayOf(day)
              return (
                <th
                  key={day}
                  scope="col"
                  aria-label={dayMonth(day)}
                  className={`px-0.5 py-1.5 text-center text-[10px] leading-tight font-semibold ${weekday > 5 ? 'text-red-700' : 'text-neutral-500'}`}
                >
                  <span className={`mx-auto flex w-6 flex-col items-center rounded py-0.5 ${day === today ? 'bg-taxi text-coal' : ''}`}>
                    <span className="text-xs font-bold tabular-nums">{Number(day.slice(8))}</span>
                    {t.hr.weekdays[weekday - 1]}
                  </span>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {rows.map((row) => (
            <tr key={row.staff.id} onClick={() => void navigate(staffPath(row.staff.id))} className="group cursor-pointer transition-colors hover:bg-neutral-50">
              <td className={`${sticky} max-w-36 min-w-36 px-3 py-1.5 transition-colors group-hover:bg-neutral-50 sm:max-w-56 sm:min-w-52`}>
                <StaffName
                  staffId={row.staff.id}
                  name={row.staff.fullName}
                  employeeNo={row.staff.employeeNo}
                  branchId={row.staff.branchId}
                  planName={row.planName}
                  dismissed={row.staff.status === 'dismissed'}
                />
              </td>
              <td className={totalClass}>
                <CameDays row={row} />
              </td>
              <td className={`${totalClass} ${row.lateDays > 0 ? 'font-bold text-amber-700' : 'text-neutral-400'}`}>{row.lateDays}</td>
              <td className={`${totalClass} ${row.absentDays > 0 ? 'font-bold text-red-700' : 'text-neutral-400'}`}>{row.absentDays}</td>
              <td className={`${totalClass} border-r border-neutral-200 text-xs text-neutral-600`}>{row.workSeconds > 0 ? formatDuration(row.workSeconds, t) : '—'}</td>
              {days.map((day) => {
                const status = row.days[day] ?? 'inactive'
                return (
                  <td key={day} className="px-0.5 py-1.5">
                    <DayCell status={status} title={`${dayMonth(day)} — ${t.hr.day[status]}`} />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** "22 / 26" — kelgan kunlari / shu oydagi ish kunlari; rejasiz xodimda faqat kelgan kunlari. */
export function CameDays({ row }: { row: Pick<HrMonthRow, 'presentDays' | 'workDays' | 'planName'> }) {
  const t = useT()
  return (
    <span title={t.hr.grid.cameHint} className="whitespace-nowrap tabular-nums">
      <span className="text-base font-extrabold text-emerald-700">{row.presentDays}</span>
      {row.planName !== null && <span className="font-semibold text-neutral-500"> / {row.workDays}</span>}
    </span>
  )
}
