import { useState, type FormEvent } from 'react'
import { api } from '@/api'
import { useHrAttendance, useHrPlans } from '@/api/queries'
import Field from '@/components/ui/Field'
import FormFooter from '@/components/ui/FormFooter'
import Modal from '@/components/ui/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { inputClass, selectClass } from '@/components/ui/styles'
import Toggle from '@/components/ui/Toggle'
import { addDays } from '@/domain/dates'
import { HR_OVERTIME_TYPES, type DateKey, type HrOvertimeType, type HrPlan, type HrStaff } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import type { Dict } from '@/i18n/uz'
import { formatDuration, formatMoney } from '@/lib/format'
import { showToast } from '@/lib/swal'
import { useHr } from './hrContext'
import { dailyToHourly, hasPenalty, planSeconds, planTime } from './hrPlan'
import MoneyInput from './MoneyInput'

/** O'zgarish qaysi kundan: tanlangan kundan (oldingilari eskisida qoladi) yoki hamma kunlarga. */
type Since = 'date' | 'all'

const digits = (value: number) => (value > 0 ? String(value) : '')

/** Summa nimaga berilishi: kunlik — rejadagi soatlar uchun ("12 soat"). */
function salaryLabel(plan: HrPlan | undefined, t: Dict): string {
  if (!plan) return t.hr.terms.anySalary
  const seconds = planSeconds(plan)
  return plan.payType === 'daily' && seconds > 0 ? t.hr.terms.dailyFor(formatDuration(seconds, t)) : t.hr.terms.salary[plan.payType]
}

/** Yozilgan summa aslida qancha bo'lishi: kunlikda — 1 soati, soatbayda — bir kunda (soatlikka kunlik summa yozilmasin). */
function salaryHint(salary: number, plan: HrPlan | undefined, t: Dict): string | undefined {
  if (!plan || salary === 0) return undefined
  const seconds = planSeconds(plan)
  if (plan.payType === 'daily') return t.hr.terms.dailyHint(formatMoney(dailyToHourly(salary, seconds), t), formatDuration(seconds, t))
  return plan.payType === 'hourly' && seconds > 0 ? t.hr.terms.hourlyHint(formatDuration(seconds, t), formatMoney((salary * seconds) / 3600, t)) : undefined
}

/**
 * Xodimning haq shartlari: ish rejasi (hamma filialniki va o'z filialiniki), stavka — reja turiga qarab oylik / kunlik /
 * soatlik (rejasiz — qat'iy oylik), qo'shimcha ish haqi va jarima (rejasiz bo'lmaydi). Stavkasi bor xodimda qaysi kundan
 * ekani ham tanlanadi: hech narsa o'zgarmaguncha hozirgi shart boshlangan kun turadi (xato bo'lsa — o'zini surish mumkin),
 * biror narsa o'zgarsa — bugun.
 */
export default function TermsModal({ staff, onClose }: { staff: HrStaff; onClose: () => void }) {
  const t = useT()
  const { today } = useHr()
  const plansQuery = useHrPlans()
  const plans = (plansQuery.data ?? []).filter((plan) => plan.branchId === null || plan.branchId === staff.branchId || plan.id === staff.planId)
  const [salary, setSalary] = useState(digits(staff.salary))
  const [planId, setPlanId] = useState(staff.planId ?? '')
  const [overtimeType, setOvertimeType] = useState<HrOvertimeType>(staff.overtimeType)
  const [overtimeRate, setOvertimeRate] = useState(digits(staff.overtimeRate))
  const [penaltyEnabled, setPenaltyEnabled] = useState(staff.penaltyEnabled)
  /** `null` — tanlanmagan: o'zi qo'yiladi (quyida) */
  const [chosenSince, setSince] = useState<Since | null>(null)
  const [chosenFrom, setFrom] = useState<DateKey | null>(null)
  const history = useHrAttendance(staff.id, { from: today, to: today }).data?.pastTerms
  const [saving, setSaving] = useState(false)
  const plan = plans.find((item) => item.id === planId)
  const noPenalty = planId === '' || (plan !== undefined && !hasPenalty(plan))

  const next = {
    salary: Number(salary),
    planId: planId || null,
    // summasi 0 bo'lsa turi hech narsani o'zgartirmaydi
    overtimeType: Number(overtimeRate) > 0 ? overtimeType : staff.overtimeType,
    overtimeRate: Number(overtimeRate),
    penaltyEnabled: planId !== '' && penaltyEnabled,
  }
  const changed = (Object.keys(next) as (keyof typeof next)[]).filter((key) => next[key] !== staff[key])
  const askSince = staff.salary > 0
  const before = history?.at(-1)
  /** hozirgi shart boshlangan kun; `null` — boshidan beri shu */
  const start = before ? addDays(before.to, 1) : null
  const same = changed.length === 0
  const since = chosenSince ?? (same && !start ? 'all' : 'date')
  const from = chosenFrom ?? (same && start ? start : today)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    if (same && (!askSince || (since === 'all' ? !start : from === start))) {
      onClose()
      return
    }
    if (same && since === 'date' && !start) {
      showToast(t.hr.terms.noEarlier, 'info')
      return
    }
    setSaving(true)
    try {
      if (!askSince) {
        // stavka endi belgilanyapti — hozirgi shart to'ldiriladi: avvalgisi yo'q bo'lsa, bu hamma kunlar degani
        await api.hr.saveTerms(staff.id, next)
      } else if (since === 'all') {
        await api.hr.saveTerms(staff.id, { ...next, from: null })
      } else {
        // faqat o'zgargani: reja almashsa, orada oshirilgan stavka undan oldingi kunlarga yozilib qolmasin
        const fields = same ? next : Object.fromEntries(changed.map((key) => [key, next[key]]))
        await api.hr.saveTerms(staff.id, { ...fields, from })
      }
      showToast(t.common.saved)
      onClose()
    } catch (error) {
      showToast(errorMessage(error), 'error')
      setSaving(false)
    }
  }

  return (
    <Modal title={t.hr.terms.title(staff.fullName)} onClose={onClose} footer={<FormFooter formId="hr-terms" saving={saving} />}>
      <form id="hr-terms" onSubmit={(event) => void save(event)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          label={t.hr.plan}
          htmlFor="ht-plan"
          hint={planId === '' ? (plansQuery.data?.length === 0 ? t.hr.terms.noPlansHint : t.hr.terms.fixedHint) : undefined}
          className="sm:col-span-2"
        >
          <select id="ht-plan" value={planId} disabled={!plansQuery.data} onChange={(event) => setPlanId(event.target.value)} className={selectClass}>
            <option value="">{t.hr.terms.noPlan}</option>
            {/* rejalar hali kelmagan (yoki kelmadi) — "rejasiz" bo'lib ko'rinmasin */}
            {planId !== '' && !plan && <option value={planId}>{plansQuery.error ? errorMessage(plansQuery.error) : '…'}</option>}
            {plans.map((item) => (
              <option key={item.id} value={item.id}>
                {`${item.name} (${planTime(item, t)}, ${t.hr.payType[item.payType].toLowerCase()})`}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label={`${planId === '' ? t.hr.terms.fixed : salaryLabel(plan, t)}, ${t.common.soum}`}
          htmlFor="ht-salary"
          hint={salaryHint(next.salary, plan, t)}
        >
          <MoneyInput id="ht-salary" value={salary} onChange={setSalary} autoFocus />
        </Field>
        <div className="sm:pt-5">
          <Toggle checked={!noPenalty && penaltyEnabled} onChange={setPenaltyEnabled} disabled={noPenalty} label={t.hr.terms.penalty} />
          <p className="mt-0.5 text-xs text-neutral-500">{planId === '' ? t.hr.terms.penaltyNoPlan : noPenalty ? t.hr.terms.penaltyOffInPlan : t.hr.terms.penaltyHint}</p>
        </div>
        <Field label={`${t.hr.terms.overtime}, ${t.common.soum}`} htmlFor="ht-overtime" hint={t.hr.terms.overtimeHint} className="sm:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl<HrOvertimeType>
              label={t.hr.terms.overtime}
              value={overtimeType}
              onChange={setOvertimeType}
              options={HR_OVERTIME_TYPES.map((type) => ({ value: type, label: t.hr.terms.overtimeType[type] }))}
            />
            <div className="min-w-32 flex-1">
              <MoneyInput id="ht-overtime" value={overtimeRate} onChange={setOvertimeRate} />
            </div>
          </div>
        </Field>
        {/* boshlangan kuni hali kelmagan — "hamma kunlarga" bo'lib ko'rinmasin */}
        {askSince && (history || !same) && (
          <Field
            label={t.hr.terms.from}
            htmlFor={since === 'date' ? 'ht-from' : undefined}
            hint={same && since === 'date' && from === start ? t.hr.terms.fromNowHint : since === 'date' ? t.hr.terms.fromDateHint : t.hr.terms.fromAllHint}
            className="rounded-card border border-neutral-200 p-3 sm:col-span-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl<Since>
                label={t.hr.terms.from}
                value={since}
                onChange={setSince}
                options={[
                  { value: 'date', label: t.hr.terms.fromDate },
                  { value: 'all', label: t.hr.terms.fromAll },
                ]}
              />
              {since === 'date' && (
                <input id="ht-from" type="date" required max={today} value={from} onChange={(event) => setFrom(event.target.value)} className={`${inputClass} w-40!`} />
              )}
            </div>
          </Field>
        )}
      </form>
    </Modal>
  )
}
