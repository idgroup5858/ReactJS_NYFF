import { useState, type FormEvent } from 'react'
import { api } from '@/api'
import Field from '@/components/ui/Field'
import FormFooter from '@/components/ui/FormFooter'
import Modal from '@/components/ui/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { inputClass } from '@/components/ui/styles'
import { monthEnd, monthOf } from '@/domain/dates'
import { HR_PAYMENT_METHODS, HR_PAYMENT_TYPES, type HrPayment, type HrPaymentMethod, type HrPaymentType, type ID } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import { formatClock, formatMoney, formatTime } from '@/lib/format'
import { confirmDialog, showToast } from '@/lib/swal'
import { useHr } from './hrContext'
import { monthLabel } from './hrText'
import MoneyInput from './MoneyInput'

type Props = {
  staffId: ID
  name: string
  /** tahrirlash; `null` — yangi to'lov */
  payment: HrPayment | null
  /** shu oy berilishi kerak bo'lgan pul — bir bosishda yozish uchun */
  toPay: number
  onClose: () => void
}

/**
 * Pul berish / to'lovni tahrirlash. To'lov sanasi qaysi oyda bo'lsa — o'sha oy hisobiga: o'tgan oy ko'rilayotganda sana
 * o'sha oyning oxirgi kuni bo'lib turadi (o'tgan oy oyligini keyin berganda ham hisob to'g'ri chiqsin).
 */
export default function PaymentModal({ staffId, name, payment, toPay, onClose }: Props) {
  const t = useT()
  const { month, today } = useHr()
  const thisMonth = month === monthOf(today)
  const [type, setType] = useState<HrPaymentType>(payment?.type ?? (thisMonth ? 'advance' : 'salary'))
  const [amount, setAmount] = useState(payment ? String(payment.amount) : '')
  const [method, setMethod] = useState<HrPaymentMethod>(payment?.method ?? 'cash')
  const [date, setDate] = useState(payment?.date ?? (thisMonth ? today : monthEnd(month)))
  const [time, setTime] = useState(() => formatClock(payment?.time ?? formatTime(new Date().toISOString())))
  const [comment, setComment] = useState(payment?.comment ?? '')
  const [saving, setSaving] = useState(false)
  const fill = !payment && toPay > 0 && (type === 'advance' || type === 'salary')

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    if (!(Number(amount) > 0)) {
      showToast(t.errors.invalid_amount, 'error')
      return
    }
    setSaving(true)
    const input = {
      type,
      amount: Number(amount),
      method,
      date,
      // soniyasi yo'qolmasin — vaqt o'zgarmagan bo'lsa eskisi
      time: payment && formatClock(payment.time) === time ? payment.time : time,
      comment: comment.trim() || null,
    }
    try {
      await (payment ? api.hr.updatePayment(payment.id, input) : api.hr.createPayment(staffId, input))
      showToast(t.common.saved)
      onClose()
    } catch (error) {
      showToast(errorMessage(error), 'error')
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!payment) return
    if (!(await confirmDialog(t.hr.payment.deleteTitle, t.hr.payment.deleteText(t.hr.paymentType[payment.type], formatMoney(payment.amount, t)), t.common.delete))) return
    setSaving(true)
    try {
      await api.hr.removePayment(payment.id)
      onClose()
    } catch (error) {
      showToast(errorMessage(error), 'error')
      setSaving(false)
    }
  }

  return (
    <Modal
      title={payment ? t.hr.payment.editTitle(name) : t.hr.payment.addTitle(name)}
      onClose={onClose}
      footer={<FormFooter formId="hr-payment" saving={saving} onDelete={payment ? () => void remove() : undefined} />}
    >
      <form id="hr-payment" onSubmit={(event) => void save(event)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t.hr.payment.type} hint={t.hr.payment.typeHint[type]} className="sm:col-span-2">
          <SegmentedControl<HrPaymentType>
            label={t.hr.payment.type}
            value={type}
            onChange={setType}
            options={HR_PAYMENT_TYPES.map((value) => ({ value, label: t.hr.paymentType[value] }))}
          />
        </Field>
        <Field
          label={`${t.hr.payment.amount}, ${t.common.soum}`}
          htmlFor="hp-amount"
          hint={
            fill && (
              <button type="button" onClick={() => setAmount(String(toPay))} className="cursor-pointer font-semibold text-neutral-700 underline hover:text-neutral-950">
                {t.hr.payment.fill(formatMoney(toPay, t))}
              </button>
            )
          }
        >
          <MoneyInput id="hp-amount" value={amount} onChange={setAmount} autoFocus />
        </Field>
        <Field label={t.hr.payment.method}>
          <SegmentedControl<HrPaymentMethod>
            label={t.hr.payment.method}
            value={method}
            onChange={setMethod}
            options={HR_PAYMENT_METHODS.map((value) => ({ value, label: t.hr.paymentMethod[value] }))}
          />
        </Field>
        <Field
          label={t.common.date}
          htmlFor="hp-date"
          hint={date && <span className={monthOf(date) === month ? '' : 'font-semibold text-amber-700'}>{t.hr.payment.forMonth(monthLabel(monthOf(date), t))}</span>}
        >
          <input id="hp-date" type="date" required max={payment && payment.date > today ? payment.date : today} value={date} onChange={(event) => setDate(event.target.value)} className={inputClass} />
        </Field>
        <Field label={t.hr.payment.time} htmlFor="hp-time">
          <input id="hp-time" type="time" required value={time} onChange={(event) => setTime(event.target.value)} className={inputClass} />
        </Field>
        <Field label={t.common.note} htmlFor="hp-comment" hint={payment ? undefined : t.hr.payment.notice} className="sm:col-span-2">
          <input id="hp-comment" value={comment} maxLength={500} onChange={(event) => setComment(event.target.value)} className={inputClass} />
        </Field>
      </form>
    </Modal>
  )
}
