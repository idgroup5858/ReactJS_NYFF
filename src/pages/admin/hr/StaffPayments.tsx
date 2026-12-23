import { Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '@/api'
import { Card, CardHeader } from '@/components/ui/Card'
import Pagination from '@/components/ui/Pagination'
import { usePagination } from '@/components/ui/usePagination'
import type { HrPayment, HrPaymentType } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import { formatClock, formatDateKey, formatMoney } from '@/lib/format'
import { confirmDialog, showToast } from '@/lib/swal'

const CHIP: Record<HrPaymentType, string> = {
  advance: 'bg-amber-50 text-amber-800',
  salary: 'bg-emerald-50 text-emerald-700',
  bonus: 'bg-sky-50 text-sky-700',
  debt: 'bg-red-50 text-red-700',
}

/** Shu oy berilgan pullar (yangisi birinchi): turi, summa, qanday berilgani; tahrirlash va o'chirish. */
export default function StaffPayments({ payments, resetKey, onAdd, onEdit }: { payments: HrPayment[]; resetKey: string; onAdd: () => void; onEdit: (payment: HrPayment) => void }) {
  const t = useT()
  const { pageItems, pagination } = usePagination(payments, resetKey)

  const remove = async (payment: HrPayment) => {
    const text = t.hr.payment.deleteText(t.hr.paymentType[payment.type], formatMoney(payment.amount, t))
    if (!(await confirmDialog(t.hr.payment.deleteTitle, text, t.common.delete))) return
    try {
      await api.hr.removePayment(payment.id)
    } catch (error) {
      showToast(errorMessage(error), 'error')
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title={t.hr.staff.paymentsTitle}
        actions={
          <button type="button" onClick={onAdd} className="btn-ghost flex h-8 items-center gap-1.5 rounded px-3 text-xs font-semibold">
            <Plus size={14} />
            {t.common.add}
          </button>
        }
      />
      {payments.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-neutral-500">{t.hr.staff.paymentsEmpty}</p>
      ) : (
        <>
          <ul className="divide-y divide-neutral-100 text-sm">
            {pageItems.map((payment) => (
              <li key={payment.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5">
                <span className="w-24 shrink-0 tabular-nums">
                  <span className="block font-semibold">{formatDateKey(payment.date)}</span>
                  <span className="block text-xs text-neutral-500">{formatClock(payment.time)}</span>
                </span>
                <span className={`shrink-0 rounded-chip px-2 py-0.5 text-[11px] font-bold ${CHIP[payment.type]}`}>{t.hr.paymentType[payment.type]}</span>
                <span className="min-w-0 flex-[1_1_8rem] text-xs text-neutral-500">
                  {t.hr.paymentMethod[payment.method]}
                  {payment.comment && <span className="break-words"> · {payment.comment}</span>}
                </span>
                <span className="font-extrabold whitespace-nowrap tabular-nums">{formatMoney(payment.amount, t)}</span>
                <span className="flex shrink-0 gap-1">
                  <button type="button" onClick={() => onEdit(payment)} aria-label={t.common.edit} title={t.common.edit} className="btn-icon flex h-8 w-8 items-center justify-center rounded">
                    <Pencil size={15} />
                  </button>
                  <button type="button" onClick={() => void remove(payment)} aria-label={t.common.delete} title={t.common.delete} className="btn-icon-danger flex h-8 w-8 items-center justify-center rounded">
                    <Trash2 size={15} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <Pagination {...pagination} />
        </>
      )}
    </Card>
  )
}
