import { useNavigate } from 'react-router'
import { thClass } from '@/components/ui/styles'
import { weekdayOf } from '@/domain/dates'
import type { DateKey, HrDayStatus, HrMonthRow } from '@/domain/types'
import { useT } from '@/i18n'
import { formatDuration } from '@/lib/format'
import { useHr } from './hrContext'
import { dayMonth } from './hrText'
import StaffName from './StaffName'
import { useFreeRow } from './useFreeRow'

/** Kataklar: rang va (rangni farqlamaydiganlar uchun) belgi — kechikdi "!", kelmadi "×", ishlamadi "–". */
const CELL: Record<HrDayStatus, { className: string; mark?: string }> = {
  present: { className: 'bg-emerald-500' },
  late: { className: 'bg-amber-400 text-black', mark: '!' },
  absent: { className: 'bg-red-500 text-white', mark: '×' },
  notWorked: { className: 'bg-neutral-100 text-neutral-400', mark: '–' },
  leave: { className: 'bg-sky-500' },
  dayOff: { className: 'bg-neutral-200' },
  noPlan: { className: 'border border-dashed border-neutral-400' },
  future: { className: 'border border-neutral-200' },
  inactive: { className: '' },
}

/** izohdagi tartib; kelgusi va xodim hali (yoki endi) yo'q kunlar o'zi tushunarli — izohda yo'q */
const LEGEND: HrDayStatus[] = ['present', 'late', 'absent', 'notWorked', 'leave', 'dayOff', 'noPlan']

/** [problem] — «Kirish» yoki «Chiqish» bosilmagan: burchagida qizil nuqta. */
function DayCell({ status, title, problem = false }: { status: HrDayStatus; title?: string; problem?: boolean }) {
  const { className, mark } = CELL[status]
  return (
    <span title={title} aria-label={title} role={title ? 'img' : undefined} className={`relative mx-auto flex h-5 w-5 items-center justify-center rounded-[5px] text-xs leading-none font-black ${className}`}>
      {mark}
      {problem && <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-red-600 ring-2 ring-surface" />}
    </span>
  )
}

/** Ranglar izohi — faqat jadvalda uchraydiganlari (hamma erkin rejada bo'lsa "Kechikdi", "Kelmadi" chiqmaydi). */
export function GridLegend({ rows }: { rows: HrMonthRow[] }) {
  const t = useT()
  const used = new Set(rows.flatMap((row) => Object.values(row.days)))
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-600">
      {LEGEND.filter((status) => used.has(status)).map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <DayCell status={status} />
          {t.hr.day[status]}
        </li>
      ))}
      {rows.some((row) => row.problems.length > 0) && (
        <li className="flex items-center gap-1.5 font-semibold text-red-700">
          <DayCell status="present" problem />
          {t.hr.grid.problem}
        </li>
      )}
    </ul>
  )
}

/**
 * Oy jadvali: xodim × kun. Jami (keldi "22 / 26", kechikdi, kelmadi, ishlagan vaqti) ism yonida — surmasdan ko'rinadi,
 * kunlar o'ngda (kartochka ichida suriladi, ism joyida qoladi). Qatorni bosganda — xodim sahifasi. [checked] — kelish
 * vaqti tekshiriladigan xodim bor; hamma erkin rejada bo'lsa "Kechikdi" va "Kelmadi" ustunlari kerak emas.
 */
export default function MonthGrid({ days, rows, checked }: { days: DateKey[]; rows: HrMonthRow[]; checked: boolean }) {
  const t = useT()
  const isFree = useFreeRow()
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
            <th className={`${thClass} px-2! text-center!`} title={checked ? t.hr.grid.cameHint : t.hr.grid.cameDays}>
              {t.hr.grid.came}
            </th>
            {checked && (
              <>
                <th className={`${thClass} px-2! text-center!`}>{t.hr.grid.late}</th>
                <th className={`${thClass} px-2! text-center!`}>{t.hr.grid.absent}</th>
              </>
            )}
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
                <CameDays row={isFree(row) ? { ...row, planName: null } : row} />
              </td>
              {checked && (
                <>
                  <td className={`${totalClass} ${row.lateDays > 0 ? 'font-bold text-amber-700' : 'text-neutral-400'}`}>{row.lateDays}</td>
                  <td className={`${totalClass} ${row.absentDays > 0 ? 'font-bold text-red-700' : 'text-neutral-400'}`}>{row.absentDays}</td>
                </>
              )}
              <td className={`${totalClass} border-r border-neutral-200 text-xs text-neutral-600`}>{row.workSeconds > 0 ? formatDuration(row.workSeconds, t) : '—'}</td>
              {days.map((day) => {
                const status = row.days[day] ?? 'inactive'
                const problem = row.problems.includes(day)
                return (
                  <td key={day} className="px-0.5 py-1.5">
                    <DayCell status={status} problem={problem} title={`${dayMonth(day)} — ${t.hr.day[status]}${problem ? `, ${t.hr.grid.problem.toLowerCase()}` : ''}`} />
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

/**
 * "22 / 26" — kelgan kunlari / shu oydagi ish kunlari; rejasiz va erkin rejadagi xodimda (`planName: null` beriladi) —
 * faqat kelgan kunlari.
 */
export function CameDays({ row }: { row: Pick<HrMonthRow, 'presentDays' | 'workDays' | 'planName'> }) {
  const t = useT()
  return (
    <span title={row.planName !== null ? t.hr.grid.cameHint : t.hr.grid.cameDays} className="whitespace-nowrap tabular-nums">
      <span className="text-base font-extrabold text-emerald-700">{row.presentDays}</span>
      {row.planName !== null && <span className="font-semibold text-neutral-500"> / {row.workDays}</span>}
    </span>
  )
}
