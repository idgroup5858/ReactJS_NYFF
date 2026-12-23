import { useState, type FormEvent } from 'react'
import { api } from '@/api'
import { useHrStaff } from '@/api/queries'
import Field from '@/components/ui/Field'
import FormFooter from '@/components/ui/FormFooter'
import Modal from '@/components/ui/Modal'
import SearchPicker from '@/components/ui/SearchPicker'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { inputClass } from '@/components/ui/styles'
import { HR_LEAVE_TYPES, type HrLeave, type HrLeaveType, type ID } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import { formatClock } from '@/lib/format'
import { confirmDialog, showToast } from '@/lib/swal'
import BranchScopeSelect from './BranchScopeSelect'
import { useHr } from './hrContext'
import { leavePeriod, matchesStaff } from './hrText'

type Who = 'one' | 'everyone'

/**
 * Ruxsat berish / tahrirlash: kunlar (shu ish kunlari kelmagan hisoblanmaydi) yoki bir kundagi soatlar. Yangisi — bitta
 * xodimga yoki hammaga (bayram kuni): hamma filial yoki bitta filial.
 */
export default function LeaveModal({ leave, onCreated, onClose }: { leave: HrLeave | null; onCreated: () => void; onClose: () => void }) {
  const t = useT()
  const { branchId, branches, branchName, today } = useHr()
  const staffQuery = useHrStaff(undefined, { enabled: leave === null })
  const staff = staffQuery.data ?? []
  const [who, setWho] = useState<Who>('one')
  const [staffId, setStaffId] = useState<ID>('')
  const [scope, setScope] = useState<ID | null>(branchId ?? null)
  const [type, setType] = useState<HrLeaveType>(leave?.type ?? 'days')
  const [dateFrom, setDateFrom] = useState(leave?.dateFrom ?? today)
  const [dateTo, setDateTo] = useState(leave?.dateTo ?? today)
  const [date, setDate] = useState(leave?.date ?? today)
  const [timeFrom, setTimeFrom] = useState(formatClock(leave?.timeFrom ?? '09:00'))
  const [timeTo, setTimeTo] = useState(formatClock(leave?.timeTo ?? '12:00'))
  const [comment, setComment] = useState(leave?.comment ?? '')
  const [saving, setSaving] = useState(false)
  const chosen = staff.find((person) => person.id === staffId)
  const everyone = staff.filter((person) => scope === null || person.branchId === scope).length

  // filial tanlangan bo'lsa — faqat uning xodimlari; hamma filialda — filiallar bo'yicha guruhlangan
  const sectionsFor = (query: string) =>
    branches
      .filter((branch) => branchId === undefined || branch.id === branchId)
      .map((branch) => ({
        key: branch.id,
        title: branch.name,
        items: staff
          .filter((person) => person.branchId === branch.id && matchesStaff(query, person.fullName, person.employeeNo))
          .map((person) => ({ id: person.id, label: `${person.fullName} · №${person.employeeNo}` })),
      }))
      .filter((section) => section.items.length > 0)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    if (!leave && who === 'one' && !staffId) {
      showToast(t.hr.leave.choose, 'error')
      return
    }
    if (type === 'days' ? dateFrom > dateTo : timeFrom === timeTo) {
      showToast(t.errors.invalid_period, 'error')
      return
    }
    setSaving(true)
    const period = {
      type,
      dateFrom: type === 'days' ? dateFrom : null,
      dateTo: type === 'days' ? dateTo : null,
      date: type === 'hours' ? date : null,
      timeFrom: type === 'hours' ? timeFrom : null,
      timeTo: type === 'hours' ? timeTo : null,
      comment: comment.trim() || null,
    }
    try {
      if (leave) {
        await api.hr.updateLeave(leave.id, period)
        showToast(t.common.saved)
      } else {
        const { created } = await api.hr.createLeave(who === 'one' ? { staffId } : { allStaff: true, ...(scope && { branchId: scope }) }, period)
        showToast(t.hr.leave.created(created))
        onCreated()
      }
      onClose()
    } catch (error) {
      showToast(errorMessage(error), 'error')
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!leave) return
    if (!(await confirmDialog(t.hr.leave.deleteTitle, t.hr.leave.deleteText(leave.staffName, leavePeriod(leave, t)), t.common.delete))) return
    setSaving(true)
    try {
      await api.hr.removeLeave(leave.id)
      onClose()
    } catch (error) {
      showToast(errorMessage(error), 'error')
      setSaving(false)
    }
  }

  return (
    <Modal
      title={leave ? t.hr.leave.editTitle(leave.staffName) : t.hr.leave.addTitle}
      onClose={onClose}
      footer={<FormFooter formId="hr-leave" saving={saving} onDelete={leave ? () => void remove() : undefined} />}
    >
      <form id="hr-leave" onSubmit={(event) => void save(event)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {!leave && (
          <>
            <Field label={t.hr.leave.who}>
              <SegmentedControl<Who>
                label={t.hr.leave.who}
                value={who}
                onChange={setWho}
                options={[
                  { value: 'one', label: t.hr.leave.one },
                  { value: 'everyone', label: t.hr.leave.everyone },
                ]}
              />
            </Field>
            {who === 'one' ? (
              <Field label={t.hr.employee} htmlFor="hl-staff">
                <SearchPicker
                  id="hl-staff"
                  value={staffId}
                  onChange={setStaffId}
                  sectionsFor={sectionsFor}
                  current={chosen ? `${chosen.fullName} · ${branchName(chosen.branchId)}` : null}
                  placeholder={staffQuery.error && !staffQuery.data ? errorMessage(staffQuery.error) : t.hr.leave.choose}
                  searchPlaceholder={t.hr.search}
                  // xodimlar hali kelmagan bo'lsa "topilmadi" emas
                  empty={staffQuery.data ? t.hr.notFound : staffQuery.error ? errorMessage(staffQuery.error) : '…'}
                />
              </Field>
            ) : (
              <Field label={t.common.branch} htmlFor="hl-scope" hint={staffQuery.data && t.hr.leave.everyoneHint(everyone)}>
                <BranchScopeSelect id="hl-scope" value={scope} onChange={setScope} />
              </Field>
            )}
          </>
        )}
        <Field label={t.hr.leave.period} hint={t.hr.leave.typeHint[type]} className="sm:col-span-2">
          <SegmentedControl<HrLeaveType>
            label={t.hr.leave.period}
            value={type}
            onChange={setType}
            options={HR_LEAVE_TYPES.map((value) => ({ value, label: t.hr.leave.type[value] }))}
          />
        </Field>
        {type === 'days' ? (
          <>
            <Field label={t.hr.leave.from} htmlFor="hl-from">
              <input
                id="hl-from"
                type="date"
                required
                value={dateFrom}
                onChange={(event) => {
                  const value = event.target.value
                  setDateFrom(value)
                  // boshlanishi surilsa — tugashi undan oldin qolib ketmasin
                  if (value > dateTo) setDateTo(value)
                }}
                className={inputClass}
              />
            </Field>
            <Field label={t.hr.leave.to} htmlFor="hl-to">
              <input id="hl-to" type="date" required min={dateFrom} value={dateTo} onChange={(event) => setDateTo(event.target.value)} className={inputClass} />
            </Field>
          </>
        ) : (
          <>
            <Field label={t.common.date} htmlFor="hl-date">
              <input id="hl-date" type="date" required value={date} onChange={(event) => setDate(event.target.value)} className={inputClass} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t.hr.leave.timeFrom} htmlFor="hl-time-from">
                <input id="hl-time-from" type="time" required value={timeFrom} onChange={(event) => setTimeFrom(event.target.value)} className={inputClass} />
              </Field>
              <Field label={t.hr.leave.timeTo} htmlFor="hl-time-to">
                <input id="hl-time-to" type="time" required value={timeTo} onChange={(event) => setTimeTo(event.target.value)} className={inputClass} />
              </Field>
            </div>
          </>
        )}
        <Field label={t.common.note} htmlFor="hl-comment" hint={t.hr.leave.notice} className="sm:col-span-2">
          <input id="hl-comment" value={comment} maxLength={500} onChange={(event) => setComment(event.target.value)} className={inputClass} />
        </Field>
      </form>
    </Modal>
  )
}
