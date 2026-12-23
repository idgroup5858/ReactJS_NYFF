import { HandCoins, Pencil, UserRound } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Navigate, useParams } from 'react-router'
import { ApiError } from '@/api/http'
import { useHrAttendance, useHrStaffMonth } from '@/api/queries'
import Breadcrumbs from '@/components/ui/Breadcrumbs'
import { Card, CardHeader } from '@/components/ui/Card'
import Toggle from '@/components/ui/Toggle'
import { monthEnd, monthStart } from '@/domain/dates'
import type { HrAttendance, HrPayment, HrStaffMonth, ID } from '@/domain/types'
import { useT } from '@/i18n'
import { formatDateKey, formatDuration, formatMoney, formatNumber } from '@/lib/format'
import ListPlaceholder from '../orders/ListPlaceholder'
import { HR_TAB_PATHS, useHr } from './hrContext'
import { clockRange, monthLabel, workDaysText } from './hrText'
import { CameDays } from './MonthGrid'
import MonthPicker from './MonthPicker'
import PaymentModal from './PaymentModal'
import StaffDays from './StaffDays'
import StaffPayments from './StaffPayments'
import TermsModal from './TermsModal'
import { useHeld } from './useHeld'

function Row({ label, children, strong = false }: { label: ReactNode; children: ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 py-1.5 ${strong ? 'mt-1 border-t border-neutral-200 pt-2.5' : ''}`}>
      <dt className={strong ? 'font-bold text-neutral-900' : 'text-neutral-600'}>{label}</dt>
      <dd className={`text-right tabular-nums ${strong ? 'text-lg font-extrabold' : 'font-semibold'}`}>{children}</dd>
    </div>
  )
}

/** Shu oy jami: keldi, kechikdi, kelmadi, ishlagan vaqti, qo'shimcha ish, kech va erta vaqti. */
function Totals({ data }: { data: HrAttendance }) {
  const t = useT()
  const { totals } = data
  const late = data.days.filter((day) => day.status === 'late').length
  const tiles: { label: string; value: ReactNode; hint?: string; tone?: string }[] = [
    { label: t.hr.grid.came, value: <CameDays row={{ presentDays: totals.presentDays, workDays: totals.workDays, planName: data.plan?.name ?? null }} /> },
    { label: t.hr.grid.late, value: late, tone: late > 0 ? 'text-amber-700' : 'text-neutral-400' },
    { label: t.hr.grid.absent, value: totals.absentDays, tone: totals.absentDays > 0 ? 'text-red-700' : 'text-neutral-400' },
    { label: t.hr.staff.worked, value: formatDuration(totals.workSeconds, t), hint: totals.planSeconds > 0 ? t.hr.staff.planned(formatDuration(totals.planSeconds, t)) : undefined },
    { label: t.hr.staff.overtime, value: formatDuration(totals.overtimeSeconds, t), hint: totals.overtimeCount > 0 ? t.hr.staff.overtimeTimes(totals.overtimeCount) : undefined },
    { label: t.hr.staff.lost, value: formatDuration(totals.penaltySeconds, t), hint: t.hr.staff.lostHint, tone: totals.penaltySeconds > 0 ? 'text-red-700' : 'text-neutral-400' },
  ]
  return (
    <Card className="grid grid-cols-2 gap-px overflow-hidden bg-neutral-200! sm:grid-cols-3 xl:grid-cols-6">
      {tiles.map((tile) => (
        <div key={tile.label} className="bg-surface px-3 py-2.5 sm:px-4">
          <p className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase">{tile.label}</p>
          <p className={`text-base font-extrabold tabular-nums ${tile.tone ?? ''}`}>{tile.value}</p>
          {tile.hint && <p className="text-xs text-neutral-500 tabular-nums">{tile.hint}</p>}
        </div>
      ))}
    </Card>
  )
}

/** Oylik qanday chiqqani: belgilangan haq → 1 soat → ishlagani − jarima + qo'shimcha ish. */
function Calculation({ data, includeLeave, onIncludeLeave, onSetSalary }: { data: HrAttendance; includeLeave: boolean; onIncludeLeave: (value: boolean) => void; onSetSalary: () => void }) {
  const t = useT()
  const { salary, staff, plan, totals } = data
  const fixed = salary.mode === 'fixed'
  return (
    <Card>
      <CardHeader title={t.hr.staff.calcTitle} />
      <div className="p-4 pt-2.5">
        {staff.salary === 0 && (
          <button type="button" onClick={onSetSalary} className="mb-2 flex w-full cursor-pointer items-center justify-between gap-3 rounded bg-amber-100 px-3 py-2 text-left text-sm font-bold text-amber-900 hover:bg-amber-200">
            {t.hr.pay.notSet}
            <span className="flex items-center gap-1.5 text-xs">
              <Pencil size={13} />
              {t.hr.pay.setSalary}
            </span>
          </button>
        )}
        <dl className="text-sm">
          <Row label={fixed ? t.hr.terms.fixed : t.hr.staff.setSalary[plan?.payType ?? 'monthly']}>{formatMoney(staff.salary, t)}</Row>
          {!fixed && (
            <>
              <Row label={t.hr.staff.hourlyRate}>{formatMoney(salary.hourlyRate, t)}</Row>
              <Row label={t.hr.staff.planAmount}>{formatMoney(salary.planAmount, t)}</Row>
              <Row label={`${t.hr.staff.earned} (${formatDuration(totals.workSeconds, t)})`}>{formatMoney(salary.earned, t)}</Row>
              <Row label={t.hr.staff.penalty}>
                <span className={salary.penaltyAmount > 0 ? 'text-red-700' : 'text-neutral-400'}>{salary.penaltyAmount > 0 ? formatNumber(-salary.penaltyAmount) : 0}</span>
              </Row>
              <Row label={t.hr.staff.overtimeAmount}>
                <span className={salary.overtimeAmount > 0 ? 'text-emerald-700' : 'text-neutral-400'}>{salary.overtimeAmount > 0 ? `+${formatNumber(salary.overtimeAmount)}` : 0}</span>
              </Row>
            </>
          )}
          <Row label={t.hr.staff.total} strong>
            {formatMoney(salary.total, t)}
          </Row>
        </dl>
        {fixed ? (
          <p className="mt-1 text-xs text-neutral-500">{t.hr.terms.fixedHint}</p>
        ) : (
          <div className="mt-3 border-t border-neutral-100 pt-3">
            <Toggle checked={includeLeave} onChange={onIncludeLeave} label={t.hr.staff.includeLeave} />
            <p className="mt-0.5 text-xs text-neutral-500">{t.hr.staff.includeLeaveHint}</p>
          </div>
        )}
      </div>
    </Card>
  )
}

/** Shu oy puli: hisoblandi − berildi = berish kerak (yoki ortiqcha berilgan); bonus va qarz alohida. */
function Money({ money, onPay }: { money: HrStaffMonth; onPay: () => void }) {
  const t = useT()
  const over = money.toPay < 0
  return (
    <Card>
      <CardHeader title={t.hr.staff.moneyTitle(monthLabel(money.month, t))} />
      <div className="p-4 pt-2.5">
        <dl className="text-sm">
          <Row label={t.hr.staff.computed}>{formatMoney(money.salary.total, t)}</Row>
          <Row label={t.hr.staff.given}>{money.paid > 0 ? formatNumber(-money.paid) : 0}</Row>
          <Row label={over ? t.hr.staff.overpaid : t.hr.staff.toPay} strong>
            <span className={over ? 'text-sky-700' : money.toPay > 0 ? 'text-red-700' : 'text-emerald-700'}>{formatMoney(Math.abs(money.toPay), t)}</span>
          </Row>
          {money.bonus > 0 && <Row label={t.hr.staff.bonus}>{formatMoney(money.bonus, t)}</Row>}
          {money.debt > 0 && <Row label={t.hr.staff.debtMonth}>{formatMoney(money.debt, t)}</Row>}
          {money.debtTotal > 0 && <Row label={t.hr.staff.debtTotal}>{formatMoney(money.debtTotal, t)}</Row>}
        </dl>
        <button type="button" onClick={onPay} className="btn-primary mt-3 flex h-9 w-full items-center justify-center gap-2 rounded text-sm font-bold">
          <HandCoins size={16} />
          {t.hr.pay.give}
        </button>
      </div>
    </Card>
  )
}

/** Belgilangan shartlar: reja, ish haqi, qo'shimcha ish, jarima. */
function Terms({ data, onEdit }: { data: HrAttendance; onEdit: () => void }) {
  const t = useT()
  const { staff, plan } = data
  return (
    <Card>
      <CardHeader
        title={t.hr.staff.termsTitle}
        actions={
          <button type="button" onClick={onEdit} className="btn-ghost flex h-8 items-center gap-1.5 rounded px-3 text-xs font-semibold">
            <Pencil size={13} />
            {t.common.edit}
          </button>
        }
      />
      <dl className="p-4 pt-2.5 text-sm">
        <Row label={t.hr.plan}>
          {plan ? (
            <>
              {plan.name}
              <span className="block text-xs font-normal text-neutral-500">
                {clockRange(plan.checkIn, plan.checkOut)}, {workDaysText(plan.workDays, t)}
              </span>
            </>
          ) : (
            t.hr.noPlan
          )}
        </Row>
        <Row label={plan ? t.hr.terms.salary[plan.payType] : t.hr.terms.fixed}>
          {staff.salary > 0 ? formatMoney(staff.salary, t) : <span className="text-amber-700">{t.hr.pay.notSet}</span>}
        </Row>
        <Row label={t.hr.terms.overtime}>
          {staff.overtimeRate > 0 ? (
            <>
              {formatMoney(staff.overtimeRate, t)} <span className="text-xs font-normal text-neutral-500">{t.hr.terms.overtimeType[staff.overtimeType].toLowerCase()}</span>
            </>
          ) : (
            t.hr.staff.overtimeNone
          )}
        </Row>
        <Row label={t.hr.staff.penalty}>{staff.penaltyEnabled ? t.hr.staff.penaltyOn : t.hr.staff.penaltyOff}</Row>
      </dl>
    </Card>
  )
}

function StaffDetail({ staffId }: { staffId: ID }) {
  const t = useT()
  const { tab, month, branchName } = useHr()
  const [includeLeave, setIncludeLeave] = useState(false)
  const [editingTerms, setEditingTerms] = useState(false)
  /** `'new'` — yangi to'lov, to'lov — tahrirlash */
  const [payment, setPayment] = useState<HrPayment | 'new' | null>(null)
  const attendanceQuery = useHrAttendance(staffId, { from: monthStart(month), to: monthEnd(month), includeLeave: includeLeave || undefined })
  const moneyQuery = useHrStaffMonth(staffId, month)
  const attendance = useHeld(attendanceQuery)
  const money = useHeld(moneyQuery)
  const data = attendance.data
  const listPath = HR_TAB_PATHS[tab]

  if (attendanceQuery.error instanceof ApiError && attendanceQuery.error.code === 'not_found') return <Navigate to={listPath} replace />

  const crumbs = (
    <Breadcrumbs
      items={[
        { label: t.hr.title, to: HR_TAB_PATHS.attendance },
        ...(tab === 'attendance' ? [] : [{ label: t.hr.tabs[tab], to: listPath }]),
        { label: data?.staff.fullName ?? '…' },
      ]}
    />
  )
  const dim = (stale: boolean) => `transition-opacity ${stale ? 'opacity-50' : ''}`

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          {crumbs}
          {data && (
            <p className="mt-1 text-sm text-neutral-500 sm:pl-[46px]">
              №{data.staff.employeeNo} · {branchName(data.staff.branchId)} · {data.plan?.name ?? t.hr.noPlan}
              {data.staff.dismissedAt && (
                <span className="ml-2 rounded-chip bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-700">{t.hr.dismissedOn(formatDateKey(data.staff.dismissedAt))}</span>
              )}
            </p>
          )}
        </div>
        <MonthPicker />
      </div>

      {!data ? (
        <ListPlaceholder icon={UserRound} empty="" query={{ data, error: attendanceQuery.error }} />
      ) : (
        <>
          <div className={dim(attendance.stale)}>
            <Totals data={data} />
          </div>
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <div className={dim(attendance.stale)}>
              <Calculation data={data} includeLeave={includeLeave} onIncludeLeave={setIncludeLeave} onSetSalary={() => setEditingTerms(true)} />
            </div>
            <div className="space-y-4">
              {money.data ? (
                <div className={dim(money.stale)}>
                  <Money money={money.data} onPay={() => setPayment('new')} />
                </div>
              ) : (
                <ListPlaceholder icon={HandCoins} empty="" query={{ data: undefined, error: moneyQuery.error }} />
              )}
              <Terms data={data} onEdit={() => setEditingTerms(true)} />
            </div>
          </div>
          {money.data && (
            <div className={dim(money.stale)}>
              <StaffPayments payments={money.data.payments} resetKey={month} onAdd={() => setPayment('new')} onEdit={setPayment} />
            </div>
          )}
          <div className={dim(attendance.stale)}>
            <StaffDays days={data.days} resetKey={month} />
          </div>
        </>
      )}

      {editingTerms && data && <TermsModal staff={data.staff} onClose={() => setEditingTerms(false)} />}
      {payment && data && (
        <PaymentModal
          staffId={staffId}
          name={data.staff.fullName}
          payment={payment === 'new' ? null : payment}
          toPay={money.stale ? 0 : (money.data?.toPay ?? 0)}
          onClose={() => setPayment(null)}
        />
      )}
    </>
  )
}

/**
 * Xodim sahifasi: bir oy davomati va puli — jami, oylik hisobi, berilgan va qolgan pul, shartlari, to'lovlar va
 * kunma-kun ro'yxat. Oy tepada almashtiriladi (ro'yxatdagi oy bilan bitta). Orqaga — qaysi tabdan kirilgan bo'lsa
 * o'shanga.
 */
export default function StaffDetailPage() {
  const { staffId = '' } = useParams()
  // boshqa xodimga o'tilsa — oldingisining ma'lumoti bir lahza ham ko'rinmasin
  return <StaffDetail key={staffId} staffId={staffId} />
}
