import { useState, type FormEvent } from 'react'
import { api } from '@/api'
import { useHrPlans } from '@/api/queries'
import Field from '@/components/ui/Field'
import FormFooter from '@/components/ui/FormFooter'
import Modal from '@/components/ui/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { selectClass } from '@/components/ui/styles'
import Toggle from '@/components/ui/Toggle'
import { HR_OVERTIME_TYPES, type HrOvertimeType, type HrStaff } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import { showToast } from '@/lib/swal'
import { clockRange } from './hrText'
import MoneyInput from './MoneyInput'

const digits = (value: number) => (value > 0 ? String(value) : '')

/**
 * Xodimning haq shartlari: ish rejasi (hamma filialniki va o'z filialiniki), oylik — reja turiga qarab oylik / kunlik /
 * soatlik (rejasiz — qat'iy oylik), qo'shimcha ish haqi va jarima (rejasiz bo'lmaydi).
 */
export default function TermsModal({ staff, onClose }: { staff: HrStaff; onClose: () => void }) {
  const t = useT()
  const plansQuery = useHrPlans()
  const plans = (plansQuery.data ?? []).filter((plan) => plan.branchId === null || plan.branchId === staff.branchId || plan.id === staff.planId)
  const [salary, setSalary] = useState(digits(staff.salary))
  const [planId, setPlanId] = useState(staff.planId ?? '')
  const [overtimeType, setOvertimeType] = useState<HrOvertimeType>(staff.overtimeType)
  const [overtimeRate, setOvertimeRate] = useState(digits(staff.overtimeRate))
  const [penaltyEnabled, setPenaltyEnabled] = useState(staff.penaltyEnabled)
  const [saving, setSaving] = useState(false)
  const plan = plans.find((item) => item.id === planId)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      await api.hr.saveTerms(staff.id, {
        salary: Number(salary),
        planId: planId || null,
        overtimeType,
        overtimeRate: Number(overtimeRate),
        penaltyEnabled: planId !== '' && penaltyEnabled,
      })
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
                {`${item.name} (${clockRange(item.checkIn, item.checkOut)}, ${t.hr.payType[item.payType].toLowerCase()})`}
              </option>
            ))}
          </select>
        </Field>
        <Field label={`${planId === '' ? t.hr.terms.fixed : plan ? t.hr.terms.salary[plan.payType] : t.hr.terms.anySalary}, ${t.common.soum}`} htmlFor="ht-salary">
          <MoneyInput id="ht-salary" value={salary} onChange={setSalary} autoFocus />
        </Field>
        <div className="sm:pt-5">
          <Toggle
            checked={planId !== '' && penaltyEnabled}
            onChange={setPenaltyEnabled}
            disabled={planId === ''}
            label={t.hr.terms.penalty}
          />
          <p className="mt-0.5 text-xs text-neutral-500">{planId === '' ? t.hr.terms.penaltyNoPlan : t.hr.terms.penaltyHint}</p>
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
      </form>
    </Modal>
  )
}
