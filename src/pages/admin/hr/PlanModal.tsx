import { useState, type FormEvent, type ReactNode } from 'react'
import { ApiError } from '@/api/http'
import { api } from '@/api'
import Field from '@/components/ui/Field'
import FormFooter from '@/components/ui/FormFooter'
import Modal from '@/components/ui/Modal'
import { inputClass, labelClass, selectClass } from '@/components/ui/styles'
import Toggle from '@/components/ui/Toggle'
import { HR_PAY_TYPES, HR_SHIFTS, type HrPayType, type HrPlan, type HrShift, type ID } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import type { Dict } from '@/i18n/uz'
import { formatClock, formatDuration, formatMoney } from '@/lib/format'
import { showToast } from '@/lib/swal'
import BranchScopeSelect from './BranchScopeSelect'
import { isFreePlan, planSeconds } from './hrPlan'

type PairProps = {
  title: string
  hint?: string
  from: string
  to: string
  onChange: (from: string, to: string) => void
  required?: boolean
  penalty: boolean
  onPenalty: (value: boolean) => void
}

/** Vaqt oralig'i (ish, tushlik, qo'shimcha ish) va unga jarima switch'i — vaqt kiritilmaguncha o'chiq. */
function TimePair({ title, hint, from, to, onChange, required = false, penalty, onPenalty }: PairProps) {
  const t = useT()
  const empty = !from && !to
  return (
    <fieldset className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <legend className="sr-only">{title}</legend>
      <span className="w-full sm:w-36">
        <span className="block text-[13px] font-semibold text-neutral-800">{title}</span>
        {hint && <span className="block text-xs text-neutral-500">{hint}</span>}
      </span>
      <span className="flex items-center gap-2">
        <input type="time" required={required} value={from} onChange={(event) => onChange(event.target.value, to)} aria-label={`${title}: ${t.hr.plans.start}`} className={`${inputClass} w-28!`} />
        <span className="text-neutral-400">—</span>
        <input type="time" required={required} value={to} onChange={(event) => onChange(from, event.target.value)} aria-label={`${title}: ${t.hr.plans.end}`} className={`${inputClass} w-28!`} />
      </span>
      <Toggle checked={penalty && !empty} onChange={onPenalty} disabled={empty} label={t.hr.plans.penalty} />
    </fieldset>
  )
}

function Row({ children }: { children: ReactNode }) {
  return <div className="space-y-2.5 rounded-card border border-neutral-200 p-3">{children}</div>
}

const clock = (time: string | null | undefined) => (time ? formatClock(time) : '')

/** Soatbay izohidagi misol: kunlik deb o'ylab yozilishi mumkin bo'lgan summa. */
const EXAMPLE_RATE = 150_000

/** Summa nimaga berilishi; soatbayda ogohlantirish — kunlik summa bir soatga yozib qo'yilmasin. */
function payTypeHint(payType: HrPayType, seconds: number, t: Dict): ReactNode {
  if (payType === 'monthly' || seconds === 0) return undefined
  const hours = formatDuration(seconds, t)
  if (payType === 'daily') return t.hr.plans.dailyHint(hours)
  return <span className="font-semibold text-amber-700">{t.hr.plans.hourlyHint(formatMoney(EXAMPLE_RATE, t), hours, formatMoney((EXAMPLE_RATE * seconds) / 3600, t))}</span>
}

/**
 * Ish rejasi: qaysi filial uchun, ish haqi turi, ish / tushlik / qo'shimcha ish vaqti (jarimasi bilan) va hafta kunlari.
 * Yangisi — "12 soatlik" erkin reja: hamma kun, kelish vaqti tekshirilmaydi. Bitta filialga o'tkazilganda boshqa
 * filialda shu rejadagi xodim bo'lsa — server `in_use`.
 */
export default function PlanModal({ plan, branchId, onClose }: { plan: HrPlan | null; branchId: ID | null; onClose: () => void }) {
  const t = useT()
  const [name, setName] = useState(plan?.name ?? '')
  const [scope, setScope] = useState<ID | null>(plan ? plan.branchId : branchId)
  const [shift, setShift] = useState<HrShift>(plan?.shift ?? 'full')
  const [payType, setPayType] = useState<HrPayType>(plan?.payType ?? 'daily')
  const [work, setWork] = useState({ from: clock(plan ? plan.checkIn : '09:00'), to: clock(plan ? plan.checkOut : '21:00'), penalty: plan?.checkPenalty ?? false })
  const [lunch, setLunch] = useState({ from: clock(plan?.breakStart), to: clock(plan?.breakEnd), penalty: plan?.breakPenalty ?? false })
  const [extra, setExtra] = useState({ from: clock(plan?.overtimeIn), to: clock(plan?.overtimeOut), penalty: plan?.overtimePenalty ?? false })
  const [workDays, setWorkDays] = useState<number[]>(plan?.workDays ?? [1, 2, 3, 4, 5, 6, 7])
  const [saving, setSaving] = useState(false)

  const problem = (): string | null => {
    if (!name.trim()) return t.errors.name_required
    if (!work.from || !work.to || work.from === work.to) return t.hr.plans.workTimeInvalid
    if (!lunch.from !== !lunch.to) return `${t.hr.plans.break}: ${t.hr.plans.pairInvalid}`
    if (!extra.from !== !extra.to) return `${t.hr.plans.overtime}: ${t.hr.plans.pairInvalid}`
    return workDays.length === 0 ? t.hr.plans.workDaysRequired : null
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    const invalid = problem()
    if (invalid) {
      showToast(invalid, 'error')
      return
    }
    setSaving(true)
    try {
      await api.hr.savePlan({
        ...(plan && { id: plan.id }),
        name: name.trim(),
        branchId: scope,
        shift,
        payType,
        checkIn: work.from,
        checkOut: work.to,
        checkPenalty: work.penalty,
        breakStart: lunch.from || null,
        breakEnd: lunch.to || null,
        breakPenalty: lunch.penalty && lunch.from !== '',
        overtimeIn: extra.from || null,
        overtimeOut: extra.to || null,
        overtimePenalty: extra.penalty && extra.from !== '',
        workDays: [...workDays].sort((a, b) => a - b),
      })
      showToast(t.common.saved)
      onClose()
    } catch (error) {
      showToast(error instanceof ApiError && error.code === 'in_use' ? t.hr.plans.inUseElsewhere : errorMessage(error), 'error')
      setSaving(false)
    }
  }

  return (
    <Modal title={plan ? t.hr.plans.editTitle : t.hr.plans.addTitle} onClose={onClose} size="wide" footer={<FormFooter formId="hr-plan" saving={saving} />}>
      <form id="hr-plan" onSubmit={(event) => void save(event)} className="space-y-3">
        {plan && <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-900">{t.hr.plans.editNote}</p>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t.hr.plans.name} htmlFor="pl-name">
            <input id="pl-name" value={name} maxLength={100} autoFocus={!plan} placeholder={t.hr.plans.namePlaceholder} onChange={(event) => setName(event.target.value)} className={inputClass} />
          </Field>
          <Field label={t.hr.plans.scope} htmlFor="pl-scope">
            <BranchScopeSelect id="pl-scope" value={scope} onChange={setScope} />
          </Field>
          <Field label={t.hr.plans.payType} htmlFor="pl-pay" hint={payTypeHint(payType, planSeconds({ checkIn: work.from, checkOut: work.to }), t)}>
            <select id="pl-pay" value={payType} onChange={(event) => setPayType(event.target.value as HrPayType)} className={selectClass}>
              {HR_PAY_TYPES.map((value) => (
                <option key={value} value={value}>
                  {`${t.hr.payType[value]} — ${t.hr.payTypeHint[value]}`}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.hr.plans.shift} htmlFor="pl-shift" hint={shift === 'day' ? t.hr.plans.dayShiftHint : undefined}>
            <select id="pl-shift" value={shift} onChange={(event) => setShift(event.target.value as HrShift)} className={selectClass}>
              {HR_SHIFTS.map((value) => (
                <option key={value} value={value}>
                  {t.hr.shift[value]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Row>
          <TimePair title={t.hr.plans.work} required {...work} onChange={(from, to) => setWork({ ...work, from, to })} onPenalty={(penalty) => setWork({ ...work, penalty })} />
          <TimePair
            title={t.hr.plans.break}
            hint={t.hr.plans.optional}
            {...lunch}
            onChange={(from, to) => setLunch({ ...lunch, from, to })}
            onPenalty={(penalty) => setLunch({ ...lunch, penalty })}
          />
          <TimePair
            title={t.hr.plans.overtime}
            hint={t.hr.plans.optional}
            {...extra}
            onChange={(from, to) => setExtra({ ...extra, from, to })}
            onPenalty={(penalty) => setExtra({ ...extra, penalty })}
          />
          <p className="text-xs text-neutral-500">{t.hr.plans.penaltyNote}</p>
        </Row>
        <div>
          <span className={labelClass}>{t.hr.plans.workDays}</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.hr.plans.workDays}>
            {t.hr.weekdays.map((label, index) => {
              const day = index + 1
              const on = workDays.includes(day)
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setWorkDays(on ? workDays.filter((value) => value !== day) : [...workDays, day])}
                  className={`h-9 min-w-0 flex-1 cursor-pointer rounded sm:w-11 sm:flex-none text-xs font-bold transition-colors ${on ? 'bg-taxi text-coal' : 'bg-neutral-200/70 text-neutral-500 hover:text-neutral-900'}`}
                >
                  {label}
                </button>
              )
            })}
          </div>
          {isFreePlan({ checkPenalty: work.penalty, workDays }) && <p className="mt-1.5 text-xs text-neutral-500">{t.hr.plans.freeHint}</p>}
        </div>
      </form>
    </Modal>
  )
}
