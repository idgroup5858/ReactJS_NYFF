import { CalendarDays } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Pagination from '@/components/ui/Pagination'
import { usePagination } from '@/components/ui/usePagination'
import { weekdayOf } from '@/domain/dates'
import type { HrDay, HrSegment } from '@/domain/types'
import { useT } from '@/i18n'
import { formatClock, formatDuration } from '@/lib/format'
import { DAY_CHIP, dayMonth } from './hrText'

const chip = 'rounded-chip px-2 py-0.5 text-[11px] font-bold whitespace-nowrap'

/** Bitta kelib-ketish: "09:12 → 18:03 (reja 09:00–18:00)", kech / erta / qo'shimcha / ruxsat yorliqlari. */
function Segment({ segment }: { segment: HrSegment }) {
  const t = useT()
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="font-semibold whitespace-nowrap tabular-nums">
        {segment.in ? formatClock(segment.in.time) : '—'} → {segment.out ? formatClock(segment.out.time) : '…'}
      </span>
      {segment.isLeave && <span className={`${chip} ${DAY_CHIP.leave}`}>{t.hr.day.leave}</span>}
      {segment.isOvertime && <span className={`${chip} ${DAY_CHIP.leave}`}>{t.hr.staff.overtimeMark}</span>}
      {!segment.isLeave && (segment.planIn || segment.planOut) && (
        <span className="text-xs whitespace-nowrap text-neutral-500 tabular-nums">
          {t.hr.staff.planShort(segment.planIn ? formatClock(segment.planIn) : '…', segment.planOut ? formatClock(segment.planOut) : '…')}
        </span>
      )}
      {segment.lateSeconds > 0 && <span className={`${chip} ${DAY_CHIP.late}`}>{t.hr.staff.late(formatDuration(segment.lateSeconds, t))}</span>}
      {segment.earlySeconds > 0 && <span className={`${chip} ${DAY_CHIP.late}`}>{t.hr.staff.early(formatDuration(segment.earlySeconds, t))}</span>}
    </li>
  )
}

/** Kunma-kun davomat: yangi kun tepada; kelgusi va xodim hali (yoki endi) ishlamagan kunlar chiqmaydi. */
export default function StaffDays({ days, resetKey }: { days: HrDay[]; resetKey: string }) {
  const t = useT()
  const list = days.filter((day) => day.status !== 'inactive' && day.status !== 'future').reverse()
  const { pageItems, pagination } = usePagination(list, resetKey)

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
              return (
                <li key={day.date} className={`flex flex-wrap items-start gap-x-4 gap-y-1.5 px-4 py-2.5 ${day.isWorkDay ? '' : 'bg-neutral-50'}`}>
                  <span className="w-20 shrink-0 font-bold whitespace-nowrap tabular-nums">
                    {dayMonth(day.date)}
                    <span className={`ml-1.5 text-xs font-semibold ${weekday > 5 ? 'text-red-700' : 'text-neutral-500'}`}>{t.hr.weekdays[weekday - 1]}</span>
                  </span>
                  <span className="w-28 shrink-0">
                    <span className={`${chip} ${DAY_CHIP[day.status]}`}>{t.hr.day[day.status]}</span>
                    {day.leave?.comment && <span className="mt-1 block text-xs break-words text-neutral-500">{day.leave.comment}</span>}
                  </span>
                  {/* telefonda vaqtlar keyingi qatorda, butun kenglikda */}
                  <div className="order-last min-w-0 basis-full sm:order-none sm:flex-1 sm:basis-0">
                    {day.segments.length > 0 ? (
                      <ul className="space-y-1.5">
                        {day.segments.map((segment, index) => (
                          <Segment key={index} segment={segment} />
                        ))}
                      </ul>
                    ) : (
                      day.events.length > 0 && (
                        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-neutral-700">
                          {day.events.map((event, index) => (
                            <li key={index} className="whitespace-nowrap">
                              <span className="font-semibold tabular-nums">{formatClock(event.time)}</span> {event.label || t.hr.event[event.status]}
                            </li>
                          ))}
                        </ul>
                      )
                    )}
                  </div>
                  <span className="ml-auto shrink-0 text-right whitespace-nowrap tabular-nums">
                    {day.workSeconds > 0 && <span className="block font-semibold">{formatDuration(day.workSeconds, t)}</span>}
                    {day.penaltySeconds > 0 && (
                      <span title={t.hr.staff.lostHint} className="block text-xs font-semibold text-red-700">
                        −{formatDuration(day.penaltySeconds, t)}
                      </span>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
          <Pagination {...pagination} />
        </>
      )}
    </Card>
  )
}
