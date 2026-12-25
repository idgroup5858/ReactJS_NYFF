import { HandCoins, Pencil, TriangleAlert, UserRound } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Navigate, useParams } from 'react-router'
import { ApiError } from '@/api/http'
import { useHrAttendance, useHrStaffMonth } from '@/api/queries'
import Breadcrumbs from '@/components/ui/Breadcrumbs'
import { Card, CardHeader } from '@/components/ui/Card'
import Toggle from '@/components/ui/Toggle'
import { addDays, monthEnd, monthOf, monthStart } from '@/domain/dates'
import type { HrAttendance, HrDay, HrPastTerms, HrPayment, HrStaffMonth, ID } from '@/domain/types'
import { useT } from '@/i18n'
import { formatDateKey, formatDuration, formatMoney, formatNumber } from '@/lib/format'
import ListPlaceholder from '../orders/ListPlaceholder'
import { Unpaid } from './dayParts'
import { HR_TAB_PATHS, useHr } from './hrContext'
import { hasPenalty, planTime, workedFreely } from './hrPlan'
import { monthLabel, workDaysText } from './hrText'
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

const isFree = (data: HrAttendance) =>
  workedFreely(
    data.days.map((day) => day.status),
    data.plan,
  )

/** Kataklar soniga qarab ustunlar; toq bo'lsa oxirgisi kengayadi — bo'sh joy qolmasin. */
const TILE_GRID: Record<number, { columns: string; last: string }> = {
  3: { columns: 'sm:grid-cols-3', last: 'col-span-2 sm:col-span-1' },
  4: { columns: 'sm:grid-cols-4', last: '' },
  6: { columns: 'sm:grid-cols-3 xl:grid-cols-6', last: '' },
  7: { columns: 'sm:grid-cols-4 2xl:grid-cols-7', last: 'col-span-2 2xl:col-span-1' },
}

/**
 * Shu oy jami: keldi, kechikdi, kelmadi, ishlagan vaqti, qo'shimcha ish, kech va erta vaqti, tugma bosilmagan kunlar.
 * Erkin rejada kechikish va "kelmadi" yo'q — ishlagan kunlari va vaqti.
 */
function Totals({ data }: { data: HrAttendance }) {
  const t = useT()
  const { totals, plan } = data
  const free = isFree(data)
  const late = data.days.filter((day) => day.status === 'late').length
  const tiles: { label: string; value: ReactNode; hint?: string; tone?: string }[] = [
    {
      label: free ? t.hr.staff.daysWorked : t.hr.grid.came,
      value: <CameDays row={{ presentDays: totals.presentDays, workDays: totals.workDays, planName: free ? null : (plan?.name ?? null) }} />,
    },
    ...(free
      ? []
      : [
          { label: t.hr.grid.late, value: late, tone: late > 0 ? 'text-amber-700' : 'text-neutral-400' },
          { label: t.hr.grid.absent, value: totals.absentDays, tone: totals.absentDays > 0 ? 'text-red-700' : 'text-neutral-400' },
        ]),
    {
      label: t.hr.staff.worked,
      value: formatDuration(totals.workSeconds, t),
      hint:
        [
          !free && totals.planSeconds > 0 && t.hr.staff.planned(formatDuration(totals.planSeconds, t)),
          totals.unpaidSeconds > 0 && t.hr.daily.unpaid(formatDuration(totals.unpaidSeconds, t)),
        ]
          .filter(Boolean)
          .join(', ') || undefined,
    },
    ...(!free || plan?.overtimeIn || totals.overtimeSeconds > 0
      ? [{ label: t.hr.staff.overtime, value: formatDuration(totals.overtimeSeconds, t), hint: totals.overtimeCount > 0 ? t.hr.staff.overtimeTimes(totals.overtimeCount) : undefined }]
      : []),
    ...(free
      ? []
      : [{ label: t.hr.staff.lost, value: formatDuration(totals.penaltySeconds, t), hint: t.hr.staff.lostHint, tone: totals.penaltySeconds > 0 ? 'text-red-700' : 'text-neutral-400' }]),
    ...(free || totals.problemDays > 0
      ? [
          {
            label: t.hr.staff.problems,
            value: totals.problemDays > 0 ? t.hr.staff.problemDays(totals.problemDays) : 0,
            hint: totals.problemDays > 0 ? t.hr.staff.problemHint : undefined,
            tone: totals.problemDays > 0 ? 'text-red-700' : 'text-neutral-400',
          },
        ]
      : []),
  ]
  const grid = TILE_GRID[tiles.length]
  return (
    <Card className={`grid grid-cols-2 gap-px overflow-hidden bg-neutral-200! ${grid.columns}`}>
      {tiles.map((tile, index) => (
        <div key={tile.label} className={`bg-surface px-3 py-2.5 sm:px-4 ${index === tiles.length - 1 ? grid.last : ''}`}>
          <p className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase">{tile.label}</p>
          <p className={`text-base font-extrabold tabular-nums ${tile.tone ?? ''}`}>{tile.value}</p>
          {tile.hint && <p className="text-xs text-neutral-500 tabular-nums">{tile.hint}</p>}
        </div>
      ))}
    </Card>
  )
}

/** Stavkasi yo'q xodim — ishlagani uchun pul yozilmaydi: eng tepada, belgilash tugmasi bilan. */
function NoRate({ onSetSalary }: { onSetSalary: () => void }) {
  const t = useT()
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
      <TriangleAlert size={18} className="shrink-0" />
      <p className="min-w-0 flex-[1_1_12rem] text-sm font-bold">{t.hr.staff.noRate}</p>
      <button type="button" onClick={onSetSalary} className="btn-primary flex h-9 shrink-0 items-center gap-2 rounded px-4 text-sm font-bold">
        <Pencil size={15} />
        {t.hr.pay.setSalary}
      </button>
    </div>
  )
}

/** Hozir ishda: shu daqiqagacha ishlagani puli — jamiga hali kirmagan. */
function LiveNote({ day }: { day: HrDay | undefined }) {
  const t = useT()
  if (!day) return null
  return (
    <p className="mt-1.5 rounded bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 tabular-nums">
      {t.hr.staff.live(formatDuration(day.openSeconds ?? 0, t), formatMoney(day.openPay, t))}
      <Unpaid seconds={day.unpaidSeconds} />
    </p>
  )
}

/**
 * Oylik qanday chiqqani: belgilangan haq → 1 soat → ishlagani − jarima + qo'shimcha ish. O'tgan oyda — o'sha paytdagi
 * stavka; oy ichida o'zgargan bo'lsa — oxirgisi va izoh.
 */
function Calculation({ data, live, includeLeave, onIncludeLeave }: { data: HrAttendance; live: HrDay | undefined; includeLeave: boolean; onIncludeLeave: (value: boolean) => void }) {
  const t = useT()
  const { salary, staff, plan, totals, pastTerms, days } = data
  const fixed = salary.mode === 'fixed'
  const free = isFree(data)
  const first = days[0].date
  const last = days[days.length - 1].date
  const terms = pastTerms.find((item) => item.to >= last) ?? { salary: staff.salary, payType: plan?.payType ?? null }
  const changed = pastTerms.some((item) => item.to >= first && item.to < last)
  return (
    <Card>
      <CardHeader title={t.hr.staff.calcTitle} />
      <div className="p-4 pt-2.5">
        <dl className="text-sm">
          <Row label={terms.payType ? t.hr.staff.setSalary[terms.payType] : t.hr.terms.fixed}>{formatMoney(terms.salary, t)}</Row>
          {!fixed && (
            <>
              <Row label={t.hr.staff.hourlyRate}>{formatMoney(salary.hourlyRate, t)}</Row>
              {/* erkin rejada har kun ishlash shart emas — "hamma kun kelsa" va jarima yo'q */}
              {!free && <Row label={t.hr.staff.planAmount}>{formatMoney(salary.planAmount, t)}</Row>}
              <Row label={`${t.hr.staff.earned} (${formatDuration(totals.workSeconds - totals.unpaidSeconds, t)})`}>{formatMoney(salary.earned, t)}</Row>
              {(!free || salary.penaltyAmount > 0) && (
                <Row label={t.hr.staff.penalty}>
                  <span className={salary.penaltyAmount > 0 ? 'text-red-700' : 'text-neutral-400'}>{salary.penaltyAmount > 0 ? formatNumber(-salary.penaltyAmount) : 0}</span>
                </Row>
              )}
              {(!free || salary.overtimeAmount > 0) && (
                <Row label={t.hr.staff.overtimeAmount}>
                  <span className={salary.overtimeAmount > 0 ? 'text-emerald-700' : 'text-neutral-400'}>{salary.overtimeAmount > 0 ? `+${formatNumber(salary.overtimeAmount)}` : 0}</span>
                </Row>
              )}
            </>
          )}
          <Row label={t.hr.staff.total} strong>
            {formatMoney(salary.total, t)}
          </Row>
        </dl>
        <LiveNote day={live} />
        {changed && <p className="mt-1.5 text-xs text-neutral-500">{t.hr.staff.termsChanged}</p>}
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
function Money({ money, live, onPay }: { money: HrStaffMonth; live: HrDay | undefined; onPay: () => void }) {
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
        <LiveNote day={live} />
        <button type="button" onClick={onPay} className="btn-primary mt-3 flex h-9 w-full items-center justify-center gap-2 rounded text-sm font-bold">
          <HandCoins size={16} />
          {t.hr.pay.give}
        </button>
      </div>
    </Card>
  )
}

/** Avvalgi shart: "24.12.2026 gacha — 150 000 so'm kuniga", ostida rejasi va (bo'lsa) qo'shimcha ish haqi, jarima. */
function PastTerms({ terms }: { terms: HrPastTerms }) {
  const t = useT()
  const details = [
    terms.planName ?? t.hr.noPlan,
    terms.overtimeRate > 0 && `${t.hr.terms.overtime.toLowerCase()} ${formatMoney(terms.overtimeRate, t)} ${t.hr.terms.overtimeType[terms.overtimeType].toLowerCase()}`,
    terms.penaltyEnabled && t.hr.staff.penalized,
  ]
  return (
    <li className="flex items-baseline justify-between gap-3">
      <span className="shrink-0 text-neutral-600 tabular-nums">{t.hr.staff.until(formatDateKey(terms.to))}</span>
      <span className="text-right">
        <span className="font-semibold tabular-nums">{terms.salary > 0 ? `${formatMoney(terms.salary, t)} ${t.hr.per[terms.payType ?? 'monthly']}` : t.hr.pay.notSet}</span>
        <span className="block text-xs text-neutral-500">{details.filter(Boolean).join(' · ')}</span>
      </span>
    </li>
  )
}

/** Belgilangan shartlar: reja, ish haqi, qo'shimcha ish, jarima; o'zgargan bo'lsa — avvalgilari (yangisi tepada). */
function Terms({ data, onEdit }: { data: HrAttendance; onEdit: () => void }) {
  const t = useT()
  const { staff, plan, pastTerms } = data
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
      <div className="p-4 pt-2.5 text-sm">
        <dl>
          <Row label={t.hr.plan}>
            {plan ? (
              <>
                {plan.name}
                <span className="block text-xs font-normal text-neutral-500">
                  {planTime(plan, t)} · {workDaysText(plan.workDays, t)}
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
          <Row label={t.hr.staff.penalty}>{staff.penaltyEnabled && plan && hasPenalty(plan) ? t.hr.staff.penaltyOn : t.hr.staff.penaltyOff}</Row>
        </dl>
        {pastTerms.length > 0 && (
          <div className="mt-2 border-t border-neutral-100 pt-3">
            <p className="text-xs font-semibold text-neutral-500">{t.hr.staff.pastTerms}</p>
            <ul className="mt-1.5 space-y-2">
              {[...pastTerms].reverse().map((terms) => (
                <PastTerms key={terms.to} terms={terms} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  )
}

function StaffDetail({ staffId }: { staffId: ID }) {
  const t = useT()
  const { tab, month, today, listPath, branchName } = useHr()
  const [includeLeave, setIncludeLeave] = useState(false)
  const [editingTerms, setEditingTerms] = useState(false)
  /** `'new'` — yangi to'lov, to'lov — tahrirlash */
  const [payment, setPayment] = useState<HrPayment | 'new' | null>(null)
  // hozir ishda bo'lsa puli o'sib boradi, «Chiqish» bosilsa jamiga o'tadi; oyning 1-kuni kechagi tungi smena — o'tgan oyda
  const live = { refetchMs: month >= monthOf(addDays(today, -1)) ? 30_000 : undefined }
  const attendanceQuery = useHrAttendance(staffId, { from: monthStart(month), to: monthEnd(month), includeLeave: includeLeave || undefined }, live)
  const moneyQuery = useHrStaffMonth(staffId, month, live)
  const attendance = useHeld(attendanceQuery)
  const money = useHeld(moneyQuery)
  const data = attendance.data
  const openDay = data?.days.find((day) => day.openPay > 0)

  if (attendanceQuery.error instanceof ApiError && attendanceQuery.error.code === 'not_found') return <Navigate to={listPath} replace />

  const crumbs = (
    <Breadcrumbs
      items={[
        // birinchi tab — bo'limning o'zi
        ...(tab === 'daily' ? [{ label: t.hr.title, to: listPath }] : [{ label: t.hr.title, to: HR_TAB_PATHS.daily }, { label: t.hr.tabs[tab], to: listPath }]),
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
          {data.staff.salary === 0 && <NoRate onSetSalary={() => setEditingTerms(true)} />}
          <div className={dim(attendance.stale)}>
            <Totals data={data} />
          </div>
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <div className={dim(attendance.stale)}>
              <Calculation data={data} live={openDay} includeLeave={includeLeave} onIncludeLeave={setIncludeLeave} />
            </div>
            <div className="space-y-4">
              {money.data ? (
                <div className={dim(money.stale)}>
                  <Money money={money.data} live={openDay} onPay={() => setPayment('new')} />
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
