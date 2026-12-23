import { CalendarOff, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useOutlet } from 'react-router'
import { api } from '@/api'
import { useHrLeaves } from '@/api/queries'
import { Card } from '@/components/ui/Card'
import Pagination from '@/components/ui/Pagination'
import { tdClass, thClass } from '@/components/ui/styles'
import type { HrLeave } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import { formatDateTime } from '@/lib/format'
import { confirmDialog, showToast } from '@/lib/swal'
import { useDebounced } from '@/lib/useDebounced'
import { usePageState, useServerPage } from '@/pages/warehouse/serverPagination'
import ListPlaceholder from '../orders/ListPlaceholder'
import { useHr } from './hrContext'
import { leavePeriod } from './hrText'
import LeaveModal from './LeaveModal'
import StaffName from './StaffName'
import StaffSearch from './StaffSearch'

/** Ruxsatlar: kimga, qachon, izoh; yangisi birinchi (server qidiradi va sahifalaydi). */
export default function LeavesPage() {
  const t = useT()
  const hr = useHr()
  const outlet = useOutlet(hr)
  const { branchId } = hr
  const [search, setSearch] = useState('')
  const query = useDebounced(search.trim())
  /** `null` — yopiq, `'new'` — yangi, ruxsat — tahrirlash */
  const [editing, setEditing] = useState<HrLeave | 'new' | null>(null)
  const pageState = usePageState(`${branchId}|${query}`)
  const leaves = useHrLeaves({ branchId, search: query, page: pageState.page, limit: pageState.limit })
  const { list, pagination } = useServerPage(leaves.data, pageState)
  const items = list?.items ?? []

  // xodim sahifasi ochiq — ro'yxat o'rnida u
  if (outlet) return outlet

  const remove = async (leave: HrLeave) => {
    if (!(await confirmDialog(t.hr.leave.deleteTitle, t.hr.leave.deleteText(leave.staffName, leavePeriod(leave, t)), t.common.delete))) return
    try {
      await api.hr.removeLeave(leave.id)
    } catch (error) {
      showToast(errorMessage(error), 'error')
    }
  }

  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 p-3">
          <StaffSearch value={search} onChange={setSearch} />
          <button type="button" onClick={() => setEditing('new')} className="btn-primary flex h-9 items-center gap-2 rounded px-4 text-sm font-bold">
            <Plus size={16} />
            {t.hr.leave.add}
          </button>
        </div>
        {items.length === 0 ? (
          <div className="p-4">
            <ListPlaceholder icon={CalendarOff} empty={query ? t.hr.notFound : t.hr.leave.empty} query={{ data: list, error: leaves.error }} />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-neutral-200">
                  <tr>
                    <th className={thClass}>{t.hr.employee}</th>
                    <th className={thClass}>{t.hr.leave.period}</th>
                    <th className={`${thClass} hidden sm:table-cell`}>{t.common.note}</th>
                    <th className={`${thClass} hidden xl:table-cell`}>{t.hr.leave.createdAt}</th>
                    <th className={thClass} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {items.map((leave) => (
                    <tr key={leave.id}>
                      <td className="max-w-36 min-w-36 px-3 py-2 sm:max-w-56 sm:min-w-44">
                        <StaffName staffId={leave.staffId} name={leave.staffName} employeeNo={leave.employeeNo} branchId={leave.branchId} />
                      </td>
                      <td className={`${tdClass} whitespace-normal! tabular-nums sm:whitespace-nowrap!`}>
                        {leavePeriod(leave, t)}
                        {/* telefonda izoh alohida ustun emas — muddat ostida */}
                        {leave.comment && <span className="block text-xs text-neutral-500 sm:hidden">{leave.comment}</span>}
                      </td>
                      <td className="hidden max-w-64 min-w-32 px-3 py-2 text-neutral-600 sm:table-cell">{leave.comment ?? '—'}</td>
                      <td className={`${tdClass} hidden text-xs text-neutral-500 tabular-nums xl:table-cell`}>{formatDateTime(leave.createdAt)}</td>
                      <td className={`${tdClass} text-right`}>
                        <button type="button" onClick={() => setEditing(leave)} aria-label={t.common.edit} title={t.common.edit} className="btn-icon inline-flex h-8 w-8 items-center justify-center rounded">
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(leave)}
                          aria-label={t.common.delete}
                          title={t.common.delete}
                          className="btn-icon-danger ml-1 inline-flex h-8 w-8 items-center justify-center rounded"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pagination} />
          </>
        )}
      </Card>
      {editing && <LeaveModal leave={editing === 'new' ? null : editing} onCreated={pageState.reset} onClose={() => setEditing(null)} />}
    </>
  )
}
