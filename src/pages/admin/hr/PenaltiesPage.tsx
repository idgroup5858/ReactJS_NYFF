import { Gavel, Pencil, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '@/api'
import { useHrPenalties } from '@/api/queries'
import { Card, CardHeader } from '@/components/ui/Card'
import Field from '@/components/ui/Field'
import FormFooter from '@/components/ui/FormFooter'
import Modal from '@/components/ui/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { inputClass, selectClass } from '@/components/ui/styles'
import { HR_PAY_TYPES, HR_PENALTY_KINDS, type HrPayType, type HrPenalty, type HrPenaltyKind, type ID } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import { formatDuration, formatMoney } from '@/lib/format'
import { confirmDialog, showToast } from '@/lib/swal'
import ListPlaceholder from '../orders/ListPlaceholder'
import BranchScopeSelect from './BranchScopeSelect'
import { useHr } from './hrContext'
import MoneyInput from './MoneyInput'

/** Jarima qoidasi: bir oydagi jami kechikish [threshold] daqiqadan oshsa — so'mda yoki belgilangan ish haqidan foizda. */
function PenaltyModal({ penalty, payType: initialPayType, branchId, onClose }: { penalty: HrPenalty | null; payType: HrPayType; branchId: ID | null; onClose: () => void }) {
  const t = useT()
  const [payType, setPayType] = useState<HrPayType>(penalty?.payType ?? initialPayType)
  const [scope, setScope] = useState<ID | null>(penalty ? penalty.branchId : branchId)
  const [threshold, setThreshold] = useState(String(penalty?.thresholdMinutes ?? 15))
  const [kind, setKind] = useState<HrPenaltyKind>(penalty?.kind ?? 'fixed')
  const [amount, setAmount] = useState(penalty ? String(penalty.amount) : '')
  const [saving, setSaving] = useState(false)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    if (!(Number(amount) > 0) || (kind === 'percent' && Number(amount) > 100)) {
      showToast(t.errors.invalid_amount, 'error')
      return
    }
    setSaving(true)
    try {
      await api.hr.savePenalty({ ...(penalty && { id: penalty.id }), payType, branchId: scope, thresholdMinutes: Number(threshold), kind, amount: Number(amount) })
      showToast(t.common.saved)
      onClose()
    } catch (error) {
      showToast(errorMessage(error), 'error')
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!penalty) return
    if (!(await confirmDialog(t.hr.penalties.deleteTitle, t.hr.penalties.deleteText, t.common.delete))) return
    setSaving(true)
    try {
      await api.hr.removePenalty(penalty.id)
      onClose()
    } catch (error) {
      showToast(errorMessage(error), 'error')
      setSaving(false)
    }
  }

  return (
    <Modal
      title={penalty ? t.hr.penalties.editTitle : t.hr.penalties.addTitle}
      onClose={onClose}
      footer={<FormFooter formId="hr-penalty" saving={saving} onDelete={penalty ? () => void remove() : undefined} />}
    >
      <form id="hr-penalty" onSubmit={(event) => void save(event)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t.hr.penalties.payType} htmlFor="pn-pay">
          <select id="pn-pay" value={payType} onChange={(event) => setPayType(event.target.value as HrPayType)} className={selectClass}>
            {HR_PAY_TYPES.map((value) => (
              <option key={value} value={value}>
                {t.hr.penalties.forPayType[value]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.hr.plans.scope} htmlFor="pn-scope">
          <BranchScopeSelect id="pn-scope" value={scope} onChange={setScope} />
        </Field>
        <Field
          label={t.hr.penalties.threshold}
          htmlFor="pn-threshold"
          hint={Number(threshold) >= 60 ? t.hr.penalties.thresholdValue(formatDuration(Number(threshold) * 60, t)) : undefined}
          className="sm:col-span-2"
        >
          <input
            id="pn-threshold"
            type="number"
            required
            min={1}
            max={44_640}
            step={1}
            value={threshold}
            onChange={(event) => setThreshold(event.target.value)}
            className={`${inputClass} tabular-nums sm:w-1/2!`}
          />
        </Field>
        <Field label={t.hr.penalties.kind}>
          <SegmentedControl<HrPenaltyKind>
            label={t.hr.penalties.kind}
            value={kind}
            onChange={(value) => {
              // tanlangani qayta bosilsa — yozilgan summa o'chib ketmasin
              if (value === kind) return
              setKind(value)
              // so'm va foiz — boshqa-boshqa son
              setAmount('')
            }}
            options={HR_PENALTY_KINDS.map((value) => ({ value, label: t.hr.penalties.kinds[value] }))}
          />
        </Field>
        {kind === 'fixed' ? (
          <Field label={`${t.hr.penalties.amount}, ${t.common.soum}`} htmlFor="pn-amount">
            <MoneyInput id="pn-amount" value={amount} onChange={setAmount} />
          </Field>
        ) : (
          <Field label={t.hr.penalties.percent} htmlFor="pn-amount" hint={t.hr.penalties.percentHint}>
            <input
              id="pn-amount"
              type="number"
              required
              min={1}
              max={100}
              step={1}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </Field>
        )}
      </form>
    </Modal>
  )
}

/** Jarima qoidalari — ish haqi turi bo'yicha uch ustunda, daqiqasi bo'yicha tartiblangan; bosilsa — tahrirlash. */
export default function PenaltiesPage() {
  const t = useT()
  const { branchId, branchName } = useHr()
  const query = useHrPenalties()
  const [editing, setEditing] = useState<{ penalty: HrPenalty | null; payType: HrPayType } | null>(null)
  const penalties = (query.data ?? []).filter((penalty) => branchId === undefined || penalty.branchId === null || penalty.branchId === branchId)

  return (
    <>
      <p className="text-sm text-neutral-500">{t.hr.penalties.hint}</p>
      {query.data ? (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
          {HR_PAY_TYPES.map((payType) => {
            const rules = penalties.filter((penalty) => penalty.payType === payType).sort((a, b) => a.thresholdMinutes - b.thresholdMinutes)
            return (
              <Card key={payType}>
                <CardHeader
                  title={t.hr.penalties.forPayType[payType]}
                  actions={
                    <button
                      type="button"
                      onClick={() => setEditing({ penalty: null, payType })}
                      aria-label={t.hr.penalties.add}
                      title={t.hr.penalties.add}
                      className="btn-icon flex h-8 w-8 items-center justify-center rounded"
                    >
                      <Plus size={16} />
                    </button>
                  }
                />
                {rules.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-neutral-500">{t.hr.penalties.empty}</p>
                ) : (
                  <ul className="divide-y divide-neutral-100">
                    {rules.map((penalty) => (
                      <li key={penalty.id}>
                        <button
                          type="button"
                          onClick={() => setEditing({ penalty, payType })}
                          title={t.common.edit}
                          className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-neutral-50"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-neutral-900">{t.hr.penalties.thresholdValue(formatDuration(penalty.thresholdMinutes * 60, t))}</span>
                            <span className="block text-sm font-bold text-red-700 tabular-nums">
                              {penalty.kind === 'percent' ? t.hr.penalties.percentValue(String(penalty.amount)) : formatMoney(penalty.amount, t)}
                            </span>
                            <span className="block text-xs text-neutral-500">{branchName(penalty.branchId)}</span>
                          </span>
                          <Pencil size={14} className="shrink-0 text-neutral-400" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )
          })}
        </div>
      ) : (
        <ListPlaceholder icon={Gavel} empty={t.hr.penalties.empty} query={query} />
      )}
      {editing && <PenaltyModal penalty={editing.penalty} payType={editing.payType} branchId={branchId ?? null} onClose={() => setEditing(null)} />}
    </>
  )
}
