import { CalendarClock, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { api } from '@/api'
import { ApiError } from '@/api/http'
import { useHrPlans } from '@/api/queries'
import { Card } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import type { HrPlan } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import { confirmDialog, showToast } from '@/lib/swal'
import ListPlaceholder from '../orders/ListPlaceholder'
import { useHr } from './hrContext'
import { planTime } from './hrPlan'
import { clockRange, workDaysText } from './hrText'
import PlanModal from './PlanModal'

function PlanCard({ plan, onEdit, onRemove }: { plan: HrPlan; onEdit: () => void; onRemove: () => void }) {
  const t = useT()
  const { branchName } = useHr()
  const times = [
    { label: t.hr.plans.work, value: planTime(plan, t), penalty: plan.checkPenalty },
    plan.breakStart && { label: t.hr.plans.break, value: clockRange(plan.breakStart, plan.breakEnd), penalty: plan.breakPenalty },
    plan.overtimeIn && { label: t.hr.plans.overtime, value: clockRange(plan.overtimeIn, plan.overtimeOut), penalty: plan.overtimePenalty },
  ].filter((row) => !!row)
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-bold break-words text-neutral-950">{plan.name}</h3>
          <p className="mt-0.5 text-xs text-neutral-500">
            {branchName(plan.branchId)} · {t.hr.shift[plan.shift]} · {t.hr.payType[plan.payType]}
          </p>
        </div>
        <button type="button" onClick={onEdit} aria-label={t.common.edit} title={t.common.edit} className="btn-icon flex h-8 w-8 shrink-0 items-center justify-center rounded">
          <Pencil size={15} />
        </button>
        <button type="button" onClick={onRemove} aria-label={t.common.delete} title={t.common.delete} className="btn-icon-danger flex h-8 w-8 shrink-0 items-center justify-center rounded">
          <Trash2 size={15} />
        </button>
      </div>
      <dl className="mt-3 space-y-1.5 text-sm">
        {times.map((row) => (
          <div key={row.label} className="flex flex-wrap items-center gap-x-2">
            <dt className="min-w-28 text-neutral-500">{row.label}</dt>
            <dd className="flex items-center gap-2 font-semibold tabular-nums">
              {row.value}
              {row.penalty && (
                <span title={t.hr.plans.penaltyTitle} className="rounded-chip bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700">
                  {t.hr.plans.penalty}
                </span>
              )}
            </dd>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-x-2">
          <dt className="min-w-28 text-neutral-500">{t.hr.plans.workDays}</dt>
          <dd className="font-semibold">{workDaysText(plan.workDays, t)}</dd>
        </div>
      </dl>
      <p className={`mt-3 flex items-center gap-1.5 border-t border-neutral-100 pt-3 text-xs font-semibold ${plan.staffCount > 0 ? 'text-neutral-700' : 'text-neutral-400'}`}>
        <Users size={14} />
        {t.hr.plans.staffCount(plan.staffCount)}
      </p>
    </Card>
  )
}

/** Ish rejalari: hamma filial uchun va filialga xoslari (filial tanlangan bo'lsa — faqat unga tegishlilari). */
export default function PlansPage() {
  const t = useT()
  const { branchId } = useHr()
  const query = useHrPlans()
  const [editing, setEditing] = useState<HrPlan | 'new' | null>(null)
  const plans = (query.data ?? []).filter((plan) => branchId === undefined || plan.branchId === null || plan.branchId === branchId)
  const add = (
    <button type="button" onClick={() => setEditing('new')} className="btn-primary flex h-9 shrink-0 items-center gap-2 rounded px-4 text-sm font-bold">
      <Plus size={16} />
      {t.hr.plans.add}
    </button>
  )

  const remove = async (plan: HrPlan) => {
    // xodim biriktirilgan reja o'chmaydi — savol berib o'tirmasdan nima qilish kerakligi aytiladi
    if (plan.staffCount > 0) {
      showToast(t.hr.plans.inUse, 'error')
      return
    }
    if (!(await confirmDialog(t.hr.plans.deleteTitle, t.hr.plans.deleteText(plan.name), t.common.delete))) return
    try {
      await api.hr.removePlan(plan.id)
    } catch (error) {
      // soni 0 bo'lsa ham band — bo'shatilgan xodimda yoki kimningdir avvalgi shartida (soniga ular kirmaydi)
      showToast(error instanceof ApiError && error.code === 'in_use' ? t.hr.plans.inUsePast : errorMessage(error), 'error')
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-[1_1_16rem] text-sm text-neutral-500">{t.hr.plans.hint}</p>
        {plans.length > 0 && add}
      </div>
      {plans.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} onEdit={() => setEditing(plan)} onRemove={() => void remove(plan)} />
          ))}
        </div>
      ) : query.data ? (
        <EmptyState icon={CalendarClock} title={t.hr.plans.empty} message={t.hr.plans.emptyText} action={add} />
      ) : (
        <ListPlaceholder icon={CalendarClock} empty={t.hr.plans.empty} query={query} />
      )}
      {editing && <PlanModal plan={editing === 'new' ? null : editing} branchId={branchId ?? null} onClose={() => setEditing(null)} />}
    </>
  )
}
