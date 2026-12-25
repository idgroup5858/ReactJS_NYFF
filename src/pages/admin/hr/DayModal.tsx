import { Trash2, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '@/api'
import { ApiError } from '@/api/http'
import { useHrAttendance, useHrPlans } from '@/api/queries'
import Field from '@/components/ui/Field'
import Modal from '@/components/ui/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { inputClass } from '@/components/ui/styles'
import { addDays, weekdayOf } from '@/domain/dates'
import type { DateKey, HrDay, HrDayEvent, HrEventStatus, HrMark, HrPlan, ID } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import { formatClock, formatDateKey, formatDuration, formatMoney } from '@/lib/format'
import { confirmDialog, showToast } from '@/lib/swal'
import ListPlaceholder from '../orders/ListPlaceholder'
import { Unpaid } from './dayParts'
import { useHr } from './hrContext'
import { planSeconds } from './hrPlan'
import { DAY_CHIP, dayMonth, PROBLEM_CHIP } from './hrText'
import { useHeld } from './useHeld'

/** Kirgandan keyin shuncha vaqt o'tsa smena hisoblanmaydi — backend `maxShiftSeconds` bilan bir xil. */
const maxShiftOf = (plan: HrPlan | null | undefined) => Math.max(16 * 3600, plan ? planSeconds(plan) + 4 * 3600 : 0)

type Moment = { date: DateKey; time: string }

const isOpening = (status: HrEventStatus) => status === 'checkIn' || status === 'breakIn' || status === 'overtimeIn'
/** Ikki vaqt orasi, soniyada — ikkalasi ham Toshkent vaqti, farqi hamma joyda bir xil. */
const secondsBetween = (from: Moment, to: Moment) => (Date.parse(`${to.date}T${to.time}Z`) - Date.parse(`${from.date}T${from.time}Z`)) / 1000
const isMark = (event: HrDayEvent, mark: HrMark | null) => mark?.date === event.date && mark.time === event.time && mark.status === event.status

type Row = HrDayEvent & { note: 'previousDay' | 'notCounted' | null }

/**
 * Kunning tugmalari. Server o'tishni bosilgan sanasiga yozadi, ishni esa kirgan kuniga: tungi smenaning ertasi kungi
 * «Chiqish» i ham shu ro'yxatda turadi (hisobdan chiqarilgani ham — qaytarib bo'lsin), ertalabki kechagi «Chiqish» esa
 * oldingi kunniki deb belgilanadi.
 */
function rowsOf(day: HrDay, next: HrDay | undefined, maxShift: number): Row[] {
  const segments = day.segments.filter((segment) => !segment.isLeave)
  const counted = (event: HrDayEvent) => segments.some((segment) => isMark(event, segment.in) || isMark(event, segment.out))
  const first = day.events.find((event) => !event.ignored)
  const own = day.events.map((event): Row => {
    if (event.ignored || counted(event)) return { ...event, note: null }
    return { ...event, note: event === first && !isOpening(event.status) ? 'previousDay' : 'notCounted' }
  })

  const last = segments.at(-1)
  const events = next?.events ?? []
  const reopened = events.findIndex((event) => isOpening(event.status) && !event.ignored)
  const tail = events
    .slice(0, reopened === -1 ? undefined : reopened)
    .filter((event) => counted(event) || (event.ignored && !isOpening(event.status) && last?.in && last.out?.date !== day.date && secondsBetween(last.in, event) <= maxShift))
  return [...own, ...tail.map((event): Row => ({ ...event, note: null }))]
}

/**
 * Yozilayotgan tugma qaysi kunniki va nima bilan juft bo'ladi: kirgan vaqtidan oldingi «Chiqish» — ertasi kuni, chiqqan
 * vaqtidan keyingi «Kirish» — oldingi kuni (tungi smena).
 */
function placeOf(day: HrDay, plan: HrPlan | null | undefined, status: HrEventStatus, time: string): { date: DateKey; pair: HrMark | null } {
  const same = { date: day.date, pair: null }
  if (!time) return same
  // kunduzgi smena yarim tundan o'tmaydi
  const overnight = plan?.shift !== 'day'
  if (isOpening(status)) {
    const outs = day.segments.filter((segment) => segment.state === 'noIn').map((segment) => segment.out!)
    const after = outs.find((mark) => formatClock(mark.time) >= time)
    if (after) return { date: day.date, pair: after }
    return outs.length > 0 && overnight ? { date: addDays(day.date, -1), pair: outs[0] } : same
  }
  const ins = day.segments.filter((segment) => segment.in && !segment.out).map((segment) => segment.in!)
  const before = ins.findLast((mark) => formatClock(mark.time) <= time)
  if (before) return { date: day.date, pair: before }
  return ins.length > 0 && overnight ? { date: addDays(day.date, 1), pair: ins.at(-1)! } : same
}

/**
 * Qaysi tugma bosilmagan — yonidagisiga qarab: tushlikka chiqqan odam qaytganini bosmagan bo'lsa bu «Kirish» emas,
 * «Tushlikdan qaytish» (aks holda kechikkan bo'lib qoladi). Ikkalasi ham bosilmagan bo'lsa server «Chiqish» ni aytadi.
 */
function missedOf(day: HrDay, plan: HrPlan | null | undefined): HrEventStatus {
  const segments = day.segments.filter((segment) => !segment.isLeave)
  const open = day.problem === 'noIn' ? -1 : segments.findIndex((segment) => segment.state === 'noOut' || segment.state === 'open')
  if (open !== -1) {
    if (segments[open].isOvertime && plan?.overtimeOut) return 'overtimeOut'
    return segments[open + 1]?.in?.status === 'breakIn' && plan?.breakStart ? 'breakOut' : 'checkOut'
  }
  const lost = segments.findIndex((segment) => segment.state === 'noIn')
  if (segments[lost]?.out?.status === 'overtimeOut' && plan?.overtimeIn) return 'overtimeIn'
  return segments[lost - 1]?.out?.status === 'breakOut' && plan?.breakEnd ? 'breakIn' : 'checkIn'
}

/** Rejada bor tugmalar: «Kirish» va «Chiqish» doim, tushlik va qo'shimcha ish — vaqti kiritilgan bo'lsa. */
function buttonsOf(plan: HrPlan | null | undefined): HrEventStatus[] {
  return [
    'checkIn',
    'checkOut',
    ...(plan?.breakStart ? (['breakOut'] as const) : []),
    ...(plan?.breakEnd ? (['breakIn'] as const) : []),
    ...(plan?.overtimeIn ? (['overtimeIn'] as const) : []),
    ...(plan?.overtimeOut ? (['overtimeOut'] as const) : []),
  ]
}

/**
 * Xodimning bitta kunini to'g'rilash: bosilmay qolgan tugma vaqtini qo'lda yozish, adashib bosilganini hisobdan
 * chiqarish. Har bir o'zgarish darhol saqlanadi, kunning soati va puli shu yerda yangilanib turadi.
 */
export default function DayModal({ staffId, date, onClose }: { staffId: ID; date: DateKey; onClose: () => void }) {
  const t = useT()
  const { today } = useHr()
  /** oldingi kunga «Kirish» yozilsa, ish o'sha kunga o'tadi — oyna ham */
  const [shown, setShown] = useState(date)
  const plans = useHrPlans().data
  // ertasi kun — tungi smenaning «Chiqish» i uchun; kecha kirgan ham hali ishda bo'lishi mumkin — u ham yangilanib turadi
  const query = useHrAttendance(staffId, { from: shown, to: addDays(shown, 1) }, { refetchMs: addDays(shown, 1) >= today ? 30_000 : undefined })
  const { data, stale } = useHeld(query)
  /** `null` — o'zi tanlanadi: nima bosilmagan bo'lsa o'sha, sana esa vaqtiga qarab */
  const [chosenStatus, setChosenStatus] = useState<HrEventStatus | null>(null)
  const [chosenDate, setChosenDate] = useState<DateKey | null>(null)
  const [time, setTime] = useState('')
  const [saving, setSaving] = useState(false)

  if (!data) {
    return (
      <Modal title={t.hr.fix.action} onClose={onClose} size="wide">
        <ListPlaceholder icon={UserRound} empty="" query={query} />
      </Modal>
    )
  }

  const [day, next] = data.days
  const past = data.pastTerms.find((terms) => terms.to >= day.date)
  const salary = past ? past.salary : data.staff.salary
  const plan = past ? plans?.find((item) => item.id === past.planId) : data.plan
  const maxShift = maxShiftOf(plan)
  const rows = rowsOf(day, next, maxShift)
  const live = day.openSeconds !== null
  const status = chosenStatus ?? missedOf(day, plan)
  const place = placeOf(day, plan, status, time)
  const eventDate = chosenDate ?? place.date
  const moment = { date: eventDate, time }
  const seconds = !time || !place.pair ? 0 : isOpening(status) ? secondsBetween(moment, place.pair) : secondsBetween(place.pair, moment)
  const busy = saving || stale

  const run = async (action: () => Promise<unknown>): Promise<boolean> => {
    setSaving(true)
    try {
      await action()
      return true
    } catch (error) {
      showToast(errorMessage(error), 'error')
      return false
    } finally {
      setSaving(false)
    }
  }

  const add = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setSaving(true)
    try {
      await api.hr.createEvent(staffId, { ...moment, status })
      showToast(t.common.saved)
      // ish kirgan kuniga yoziladi: juftini topgan «Chiqish» — shu kunniki, qolgani — o'z sanasiniki
      const closes = !isOpening(status) && seconds > 0 && seconds <= maxShift
      if (!closes) setShown(eventDate)
      setChosenStatus(null)
      setChosenDate(null)
      setTime('')
    } catch (error) {
      showToast(error instanceof ApiError && error.code === 'invalid_period' ? t.hr.fix.future : errorMessage(error), 'error')
    } finally {
      setSaving(false)
    }
  }

  const nameOf = (event: HrDayEvent) => event.label || t.hr.event[event.status]

  const remove = async (event: HrDayEvent) => {
    const when = `${formatDateKey(event.date)} ${formatClock(event.time)}`
    if (!(await confirmDialog(t.hr.fix.deleteTitle, t.hr.fix.deleteText(nameOf(event), when), t.common.delete))) return
    await run(() => api.hr.removeEvent(staffId, event.occurredAt))
  }

  return (
    <Modal title={t.hr.fix.title(data.staff.fullName)} onClose={onClose} size="wide">
      <div className={`space-y-4 transition-opacity ${stale ? 'opacity-50' : ''}`}>
        {shown !== date && (
          <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded bg-sky-50 px-3 py-2 text-xs text-sky-700">
            {t.hr.fix.moved(formatDateKey(shown))}
            <button type="button" onClick={() => setShown(date)} className="cursor-pointer font-semibold underline">
              {t.hr.fix.backTo(formatDateKey(date))}
            </button>
          </p>
        )}

        <div aria-live="polite" className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-card px-3 py-2.5 ${day.problem ? 'bg-red-50' : 'bg-neutral-50'}`}>
          <div>
            <p className="text-sm font-bold tabular-nums">
              {formatDateKey(day.date)}, {t.hr.weekdays[weekdayOf(day.date) - 1]}
            </p>
            <span className={`mt-1 inline-block rounded-chip px-2 py-0.5 text-[11px] font-bold ${day.problem ? PROBLEM_CHIP : DAY_CHIP[day.status]}`}>
              {day.problem ? t.hr.problem[day.problem] : t.hr.day[day.status]}
            </span>
          </div>
          <dl className="flex gap-6 text-sm tabular-nums">
            <div>
              <dt className="text-xs text-neutral-500">{t.hr.daily.worked}</dt>
              <dd className="font-bold">
                {formatDuration(day.workSeconds + (day.openSeconds ?? 0), t)}
                <Unpaid seconds={day.unpaidSeconds} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500">
                {t.hr.daily.sum}
                {live && salary > 0 && day.pay !== null && ` (${t.hr.daily.soFar})`}
              </dt>
              <dd className={`font-bold ${live ? 'text-emerald-700' : ''}`}>
                {salary === 0 ? (
                  <span className="text-amber-700">{t.hr.pay.notSet}</span>
                ) : day.pay === null ? (
                  <span title={t.hr.daily.fixedPayHint} className="font-normal text-neutral-500">
                    {t.hr.daily.fixedPay}
                  </span>
                ) : (
                  formatMoney(day.pay + day.openPay, t)
                )}
              </dd>
            </div>
          </dl>
        </div>

        <section>
          <h3 className="text-xs font-semibold text-neutral-600">{t.hr.fix.events}</h3>
          {rows.length === 0 ? (
            <p className="py-3 text-sm text-neutral-500">{t.hr.fix.empty}</p>
          ) : (
            <ul className="divide-y divide-neutral-100 text-sm">
              {rows.map((event) => (
                <li key={event.occurredAt} className="flex items-center gap-x-3 py-2">
                  <span className={`w-11 shrink-0 tabular-nums ${event.ignored ? 'text-neutral-400 line-through' : 'font-bold'}`}>{formatClock(event.time)}</span>
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className={event.ignored ? 'text-neutral-400 line-through' : 'font-semibold'}>{nameOf(event)}</span>
                    {event.date !== day.date && <span className="text-xs text-neutral-500 tabular-nums">{dayMonth(event.date)}</span>}
                    {event.manual && (
                      <span title={t.hr.events.manualTitle} className="rounded-chip bg-neutral-100 px-2 py-0.5 text-[11px] font-bold text-neutral-600">
                        {t.hr.events.manual}
                      </span>
                    )}
                    {(event.ignored || event.note) && <span className="text-xs text-neutral-500">{event.note ? t.hr.fix[event.note] : t.hr.events.ignored}</span>}
                  </div>
                  {(event.ignored || !event.manual) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void run(() => api.hr.ignoreEvent(staffId, event.occurredAt, !event.ignored))}
                      className="btn-ghost h-8 shrink-0 rounded px-3 text-xs font-semibold"
                    >
                      {event.ignored ? t.hr.fix.restore : t.hr.fix.ignore}
                    </button>
                  )}
                  {event.manual && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void remove(event)}
                      aria-label={t.common.delete}
                      title={t.common.delete}
                      className="btn-icon-danger flex h-8 w-8 shrink-0 items-center justify-center rounded"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <form onSubmit={(event) => void add(event)} className="grid grid-cols-1 gap-3 border-t border-neutral-200 pt-3 sm:grid-cols-2">
          <h3 className="title-section text-neutral-900 sm:col-span-2">{t.hr.fix.add}</h3>
          <Field label={t.hr.fix.button} className="sm:col-span-2">
            <SegmentedControl<HrEventStatus>
              label={t.hr.fix.button}
              value={status}
              onChange={setChosenStatus}
              options={buttonsOf(plan).map((value) => ({ value, label: t.hr.event[value] }))}
            />
          </Field>
          <Field
            label={t.hr.fix.time}
            htmlFor="hf-time"
            hint={
              seconds > maxShift ? (
                <span className="font-semibold text-amber-700">{t.hr.fix.tooLong(formatDuration(seconds, t), formatDuration(maxShift, t))}</span>
              ) : (
                seconds > 0 && t.hr.fix.preview(formatDuration(seconds, t))
              )
            }
          >
            <input id="hf-time" type="time" required value={time} onChange={(event) => setTime(event.target.value)} className={inputClass} />
          </Field>
          <Field
            label={t.common.date}
            htmlFor="hf-date"
            hint={eventDate === addDays(day.date, 1) ? t.hr.fix.nextDay : eventDate === addDays(day.date, -1) ? t.hr.fix.dayBefore : undefined}
          >
            {/* ertasi kun hali kelmagan bo'lsa ham maydon to'smaydi — server "vaqt kelmagan" deydi */}
            <input
              id="hf-date"
              type="date"
              required
              max={eventDate > today ? eventDate : today}
              value={eventDate}
              onChange={(event) => setChosenDate(event.target.value || null)}
              className={inputClass}
            />
          </Field>
          <button type="submit" disabled={busy} className="btn-primary h-9 rounded text-sm font-bold sm:col-span-2">
            {t.common.save}
          </button>
        </form>
      </div>
    </Modal>
  )
}
