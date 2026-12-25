import { Pencil } from 'lucide-react'
import type { DateKey, HrDayProblem, HrMark, HrSegment } from '@/domain/types'
import { useT } from '@/i18n'
import { formatClock, formatDuration } from '@/lib/format'
import { dayMonth } from './hrText'

/** Bosilgan tugma vaqti: "18:03"; boshqa kunda bosilgan bo'lsa (tungi smena) — sanasi, admin yozgani — "qo'lda" bilan. */
function MarkTime({ mark, date }: { mark: HrMark; date: DateKey }) {
  const t = useT()
  return (
    <span className="whitespace-nowrap tabular-nums">
      {formatClock(mark.time)}
      {mark.date !== date && <span className="ml-1 text-xs font-normal text-neutral-500">{dayMonth(mark.date)}</span>}
      {mark.manual && (
        <span title={t.hr.events.manualTitle} className="ml-1 text-xs font-normal text-neutral-500">
          {t.hr.events.manual}
        </span>
      )}
    </span>
  )
}

/** «Hozir ishda» — yashil nuqta bilan. */
export function AtWork() {
  const t = useT()
  return (
    <span className="inline-flex items-baseline gap-1.5 font-semibold whitespace-nowrap text-emerald-700">
      <span className="h-1.5 w-1.5 shrink-0 animate-pulse self-center rounded-full bg-emerald-500" />
      {t.hr.daily.atWork}
    </span>
  )
}

type SideProps = {
  segment: HrSegment
  side: 'in' | 'out'
  /** qaysi kunning ishi */
  date: DateKey
  /** `null` bo'lsa bosilmagani muammo emas (rejasiz xodim, ruxsat kuni) */
  problem: HrDayProblem | null
}

/** Kelib-ketishning bir tomoni: vaqti, «hozir ishda» yoki qizil «bosilmagan». */
export function SegmentSide({ segment, side, date, problem }: SideProps) {
  const t = useT()
  const mark = segment[side]
  if (mark) return <MarkTime mark={mark} date={date} />
  if (segment.state === 'open') return <AtWork />
  return problem ? <span className="font-semibold whitespace-nowrap text-red-700">{t.hr.daily.notPressed}</span> : <span className="text-neutral-400">—</span>
}

/** Ishlagan vaqti ostida: rejadagi soatdan (12) ortig'i — pulga qo'shilmagan. */
export function Unpaid({ seconds }: { seconds: number }) {
  const t = useT()
  if (seconds === 0) return null
  return (
    <span title={t.hr.daily.unpaidHint} className="block text-xs font-normal text-neutral-500">
      {t.hr.daily.unpaid(formatDuration(seconds, t))}
    </span>
  )
}

/** Kunni to'g'rilash oynasini ochadi: tugma bosilmagan kunda — ko'zga tashlanadigan yozuv, qolganida — kichik ikonka. */
export function FixButton({ urgent, onClick }: { urgent: boolean; onClick: () => void }) {
  const t = useT()
  return (
    <button
      type="button"
      onClick={(event) => {
        // jadvalda qatorning o'zi ham bosiladi
        event.stopPropagation()
        onClick()
      }}
      aria-label={t.hr.fix.action}
      title={t.hr.fix.action}
      className={
        urgent
          ? 'btn-ghost inline-flex h-7 items-center gap-1.5 rounded px-2 text-xs font-semibold text-red-700!'
          : 'btn-icon inline-flex h-8 w-8 items-center justify-center rounded'
      }
    >
      <Pencil size={urgent ? 12 : 14} className="shrink-0" />
      {urgent && t.hr.fix.action}
    </button>
  )
}
