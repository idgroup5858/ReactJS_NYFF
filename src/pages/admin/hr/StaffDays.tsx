import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { Card, CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Pagination from '@/components/ui/Pagination'
import { usePagination } from '@/components/ui/usePagination'
import { weekdayOf } from '@/domain/dates'
import type { DateKey, HrDay, HrDayEvent, HrSegment } from '@/domain/types'
import { useT } from '@/i18n'
import { formatClock, formatDuration, formatMoney } from '@/lib/format'
import DayModal from './DayModal'
import { FixButton, SegmentSide, Unpaid } from './dayParts'
import { DAY_CHIP, dayMonth, PROBLEM_CHIP } from './hrText'

const chip = 'rounded-chip px-2 py-0.5 text-[11px] font-bold'

/** Bitta kelib-ketish: "09:12 → 18:03 (reja 09:00–18:00)", kech / erta / qo'shimcha / ruxsat yorliqlari. */
function Segment({ segment, day, planned }: { segment: HrSegment; day: HrDay; planned: boolean }) {
  const t = useT()
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="font-semibold whitespace-nowrap tabular-nums">
        <SegmentSide segment={segment} side="in" date={day.date} problem={day.problem} /> → <SegmentSide segment={segment} side="out" date={day.date} problem={day.problem} />
      </span>
      {segment.isLeave && <span className={`${chip} ${DAY_CHIP.leave}`}>{t.hr.day.leave}</span>}
      {segment.isOvertime && <span className={`${chip} ${DAY_CHIP.leave}`}>{t.hr.staff.overtimeMark}</span>}
      {planned && !segment.isLeave && (segment.planIn || segment.planOut) && (
        <span className="text-xs whitespace-nowrap text-neutral-500 tabular-nums">
          {t.hr.staff.planShort(segment.planIn ? formatClock(segment.planIn) : '…', segment.planOut ? formatClock(segment.planOut) : '…')}
        </span>
      )}
      {segment.lateSeconds > 0 && <span className={`${chip} ${DAY_CHIP.late}`}>{t.hr.staff.late(formatDuration(segment.lateSeconds, t))}</span>}
      {segment.earlySeconds > 0 && <span className={`${chip} ${DAY_CHIP.late}`}>{t.hr.staff.early(formatDuration(segment.earlySeconds, t))}</span>}
    </li>
  )
}

/** Hisobga kirmagan o'tishlar: dam olish / ruxsat kunidagilar va admin hisobdan chiqarganlari (chizilgan). */
function Events({ events }: { events: HrDayEvent[] }) {
  const t = useT()
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-neutral-700">
      {events.map((event) => (
        <li key={event.occurredAt} title={event.ignored ? t.hr.events.ignoredTitle : undefined} className={event.ignored ? 'text-xs text-neutral-400' : ''}>
          <span className={event.ignored ? 'line-through' : ''}>
            <span className="font-semibold tabular-nums">{formatClock(event.time)}</span> {event.label || t.hr.event[event.status]}
          </span>
          {event.manual && <span className="ml-1 text-xs text-neutral-500">{t.hr.events.manual}</span>}
          {event.ignored && ` — ${t.hr.events.ignored}`}
        </li>
      ))}
    </ul>
  )
}

/**
 * Kunma-kun davomat: yangi kun tepada; kelgusi va xodim hali (yoki endi) ishlamagan kunlar chiqmaydi. Har kunda ishlagan
 * vaqti va puli (hozir ishda bo'lsa — shu daqiqagacha), tugma bosilmagani qizil; vaqti «To'g'rilash» da yoziladi.
 */
export default function StaffDays({ days, resetKey }: { days: HrDay[]; resetKey: string }) {
  const t = useT()
  const { staffId = '' } = useParams()
  const [fixing, setFixing] = useState<DateKey | null>(null)
  const list = days.filter((day) => day.status !== 'inactive' && day.status !== 'future').reverse()
  const { pageItems, pagination } = usePagination(list, resetKey)
  // erkin rejada kelish vaqti tekshirilmaydi — "reja 09:00–21:00" kechikkandek ko'rinmasin
  const planned = days.some((day) => day.status === 'late' || day.status === 'absent' || day.status === 'dayOff')

  return (
    <Card className="overflow-hidden">
      <CardHeader title={t.hr.staff.daysTitle} />
      {list.length === 0 ? (
        <div className="p-4">
          <EmptyState icon={CalendarDays} title={t.hr.staff.daysEmpty} />
        </div>
      ) : (
        <>
          <ul className="divide-y divide-neutral-100 text-sm">
            {pageItems.map((day) => {
              const weekday = weekdayOf(day.date)
              const worked = day.workSeconds + (day.openSeconds ?? 0)
              const sum = (day.pay ?? 0) + day.openPay
              const events = day.segments.length > 0 ? day.events.filter((event) => event.ignored) : day.events
              const empty = day.segments.length === 0 && events.length === 0
              return (
                // telefonda vaqtlar keyingi qatorda, butun kenglikda
                <li
                  key={day.date}
                  className={`grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1.5 px-4 py-2.5 sm:grid-cols-[4.75rem_7.5rem_minmax(0,1fr)_auto_2rem] sm:gap-x-4 ${
                    day.problem ? 'bg-red-50' : day.isWorkDay ? '' : 'bg-neutral-50'
                  }`}
                >
                  <span className="font-bold whitespace-nowrap tabular-nums">
                    {dayMonth(day.date)}
                    <span className={`ml-1.5 text-xs font-semibold ${weekday > 5 ? 'text-red-700' : 'text-neutral-500'}`}>{t.hr.weekdays[weekday - 1]}</span>
                  </span>
                  <span>
                    <span className={`inline-block ${chip} ${day.problem ? PROBLEM_CHIP : DAY_CHIP[day.status]}`}>{day.problem ? t.hr.problem[day.problem] : t.hr.day[day.status]}</span>
                    {day.leave?.comment && <span className="mt-1 block text-xs break-words text-neutral-500">{day.leave.comment}</span>}
                  </span>
                  {!empty && (
                    <div className="col-span-2 row-start-2 min-w-0 space-y-1.5 sm:col-span-1 sm:col-start-3 sm:row-start-1">
                      {day.segments.length > 0 && (
                        <ul className="space-y-1.5">
                          {day.segments.map((segment, index) => (
                            <Segment key={index} segment={segment} day={day} planned={planned} />
                          ))}
                        </ul>
                      )}
                      {events.length > 0 && <Events events={events} />}
                      {day.problem && <FixButton urgent onClick={() => setFixing(day.date)} />}
                    </div>
                  )}
                  <div className="col-start-3 row-start-1 text-right whitespace-nowrap tabular-nums sm:col-start-4 xl:flex xl:gap-4">
                    <div className="xl:w-36">
                      {worked > 0 && <span className="block font-semibold">{formatDuration(worked, t)}</span>}
                      <Unpaid seconds={day.unpaidSeconds} />
                      {day.penaltySeconds > 0 && (
                        <span title={t.hr.staff.lostHint} className="block text-xs font-semibold text-red-700">
                          −{formatDuration(day.penaltySeconds, t)}
                        </span>
                      )}
                    </div>
                    {/* qat'iy oylikda kunlik summa yo'q */}
                    {day.pay !== null && (
                      <div className="sm:w-28">
                        {worked > 0 && <span className={`block font-bold ${day.openSeconds !== null ? 'text-emerald-700' : sum === 0 ? 'text-neutral-400' : ''}`}>{formatMoney(sum, t)}</span>}
                        {day.openSeconds !== null && <span className="block text-xs text-neutral-500">{t.hr.daily.soFar}</span>}
                      </div>
                    )}
                  </div>
                  <span className={`col-start-3 text-right sm:col-start-5 sm:row-start-1 ${empty ? 'row-start-1' : 'row-start-2'}`}>
                    {!day.problem && <FixButton urgent={false} onClick={() => setFixing(day.date)} />}
                  </span>
                </li>
              )
            })}
          </ul>
          <Pagination {...pagination} />
        </>
      )}
      {fixing && <DayModal staffId={staffId} date={fixing} onClose={() => setFixing(null)} />}
    </Card>
  )
}
