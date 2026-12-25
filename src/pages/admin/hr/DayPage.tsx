import { CalendarCheck, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useOutlet, useSearchParams } from 'react-router'
import { useHrToday } from '@/api/queries'
import { Card, CardHeader } from '@/components/ui/Card'
import Pagination from '@/components/ui/Pagination'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { inputClass, thClass } from '@/components/ui/styles'
import { usePagination } from '@/components/ui/usePagination'
import { addDays } from '@/domain/dates'
import type { DateKey, HrTodayItem, ID } from '@/domain/types'
import { useT } from '@/i18n'
import { formatClock, formatDuration, formatMoney, formatNumber } from '@/lib/format'
import DayModal from './DayModal'
import { FixButton, SegmentSide, Unpaid } from './dayParts'
import { useHr } from './hrContext'
import { DAY_CHIP, matchesStaff, PROBLEM_CHIP } from './hrText'
import StaffListPlaceholder from './StaffListPlaceholder'
import StaffName from './StaffName'
import StaffSearch from './StaffSearch'
import { useHeld } from './useHeld'

/** 30 ga yaqin xodim — kun bitta sahifada ko'rinsin */
const ROWS = 50

type Group = 'all' | 'working' | 'came' | 'problem' | 'late' | 'absent' | 'leave' | 'notWorked'

/** "Keldi" — kech kelganlar ham (backend sanog'i bilan bir xil). */
const IN_GROUP: Record<Group, (item: HrTodayItem) => boolean> = {
  all: () => true,
  working: (item) => item.openSeconds !== null,
  came: (item) => item.status === 'present' || item.status === 'late',
  problem: (item) => item.problem !== null,
  late: (item) => item.status === 'late',
  absent: (item) => item.status === 'absent',
  leave: (item) => item.status === 'leave',
  notWorked: (item) => item.status === 'notWorked',
}
const GROUPS = Object.keys(IN_GROUP) as Group[]

/** Jadvaldagi tartib: tugma bosilmaganlar, hozir ishdagilar, kelganlar, kelmaganlar, ruxsatdagilar, qolganlar. */
const ORDER: Group[] = ['problem', 'working', 'came', 'absent', 'leave', 'all']
const rank = (item: HrTodayItem) => ORDER.findIndex((group) => IN_GROUP[group](item))

const chip = 'inline-block rounded-chip px-2 py-0.5 text-[11px] font-bold'

/** Kun puli: hozir ishda turganniki — shu daqiqagacha; stavkasi yo'q bo'lsa — belgilanadigan joyga havola. */
function Sum({ item }: { item: HrTodayItem }) {
  const t = useT()
  const { staffPath } = useHr()
  if (item.salary === 0) {
    return (
      <Link
        to={staffPath(item.staffId)}
        onClick={(event) => event.stopPropagation()}
        title={t.hr.pay.setSalary}
        className="inline-block max-w-26 rounded-chip bg-amber-100 px-1.5 py-1 text-center text-[11px] leading-tight font-bold whitespace-normal text-amber-900 hover:bg-amber-200"
      >
        {t.hr.pay.notSet}
      </Link>
    )
  }
  if (item.pay === null) {
    return (
      <span title={t.hr.daily.fixedPayHint} className="text-xs text-neutral-500">
        {t.hr.daily.fixedPay}
      </span>
    )
  }
  const sum = item.pay + item.openPay
  if (item.openSeconds !== null) {
    return (
      <span className="font-bold text-emerald-700">
        {formatNumber(sum)}
        <span className="block text-xs font-normal text-neutral-500">{t.hr.daily.soFar}</span>
      </span>
    )
  }
  if (sum === 0) return <span className="text-neutral-400">{item.problem ? 0 : '—'}</span>
  return <span className="font-bold">{formatNumber(sum)}</span>
}

/** Holati; tugma bosilmagan bo'lsa — nima bosilmagani va «To'g'rilash». [night] — kechagi smenasi hali tugamagan. */
function Status({ item, night, onFix }: { item: HrTodayItem; night: boolean; onFix: () => void }) {
  const t = useT()
  if (item.problem) {
    return (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className={`${chip} ${PROBLEM_CHIP}`}>{t.hr.problem[item.problem]}</span>
        <FixButton urgent onClick={onFix} />
      </span>
    )
  }
  // kecha kirib, hali chiqmagan — "Ishlamadi" bo'lib ko'rinmasin
  if (night && !IN_GROUP.came(item)) return <span className={`${chip} ${DAY_CHIP.present}`}>{t.hr.daily.before}</span>
  return (
    <span className={`${chip} ${DAY_CHIP[item.status]}`}>
      {item.status === 'late' && item.lateSeconds > 0 ? t.hr.daily.lateBy(formatDuration(item.lateSeconds, t)) : t.hr.day[item.status]}
    </span>
  )
}

/** Dam olish yoki ruxsat kuni kelgan — vaqti ko'rinadi, hisobga kirmaydi (yolg'iz «Chiqish» esa kechagi smenaniki). */
const uncounted = (item: HrTodayItem) => item.segments.length === 0 && item.firstIn !== null

/** Kirgan (yoki chiqqan) vaqtlari — ketib yana qaytgan bo'lsa, har biri alohida qatorda. */
function Times({ item, side }: { item: HrTodayItem; side: 'in' | 'out' }) {
  if (item.segments.length === 0) {
    const time = side === 'in' ? item.firstIn : item.lastOut
    return <span className="text-neutral-400 tabular-nums">{uncounted(item) && time ? formatClock(time) : '—'}</span>
  }
  return item.segments.map((segment, index) => (
    <span key={index} className="block leading-6">
      <SegmentSide segment={segment} side={side} date={item.date} problem={item.problem} />
    </span>
  ))
}

/** Tor ekranda kirdi / chiqdi / ishladi alohida ustun emas — ism ostida: "09:00 → 18:00", "9 soat". */
function CompactTimes({ item }: { item: HrTodayItem }) {
  const t = useT()
  const worked = item.workSeconds + (item.openSeconds ?? 0)
  if (item.segments.length === 0 && !uncounted(item)) return null
  return (
    <span className="mt-0.5 block text-sm">
      {item.segments.length === 0 ? (
        <span className="text-neutral-400 tabular-nums">
          {formatClock(item.firstIn!)} → {item.lastOut ? formatClock(item.lastOut) : '—'}
        </span>
      ) : (
        item.segments.map((segment, index) => (
          <span key={index} className="block">
            <SegmentSide segment={segment} side="in" date={item.date} problem={item.problem} /> →{' '}
            <SegmentSide segment={segment} side="out" date={item.date} problem={item.problem} />
          </span>
        ))
      )}
      {worked > 0 && <span className="block text-xs text-neutral-500">{formatDuration(worked, t)}</span>}
      <Unpaid seconds={item.unpaidSeconds} />
    </span>
  )
}

/** Kecha kirgan va hali chiqmaganlar (tungi smena): qachon kirgan, hozirgacha qancha ishlagan va puli. */
function SinceYesterday({ items, onFix }: { items: HrTodayItem[]; onFix: (item: HrTodayItem) => void }) {
  const t = useT()
  return (
    <Card className="overflow-hidden">
      <CardHeader title={`${t.hr.daily.before}: ${items.length}`} hint={t.hr.daily.beforeHint} />
      <ul className="divide-y divide-neutral-100 text-sm">
        {items.map((item) => {
          const since = item.segments.find((segment) => segment.state === 'open')?.in
          return (
            <li key={item.staffId} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5">
              <div className="min-w-0 flex-[1_1_10rem]">
                <StaffName staffId={item.staffId} name={item.fullName} employeeNo={item.employeeNo} branchId={item.branchId} />
              </div>
              <span className="text-xs text-neutral-600 tabular-nums">
                {since && t.hr.daily.cameYesterday(formatClock(since.time))}
                <span className="block font-semibold">{formatDuration(item.workSeconds + (item.openSeconds ?? 0), t)}</span>
                <Unpaid seconds={item.unpaidSeconds} />
              </span>
              <span className="ml-auto min-w-20 text-right tabular-nums">
                <Sum item={item} />
              </span>
              <FixButton urgent={false} onClick={() => onFix(item)} />
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

/**
 * Kunlik (birinchi tab): tanlangan kunda kim keldi, qachon kirdi va chiqdi, necha soat ishladi va qancha pul bo'ldi.
 * Bugun — har 30 soniyada yangilanadi, hozir ishda turganlarning puli shu daqiqagacha; «Chiqish» yoki «Kirish»
 * bosilmaganlar tepada, qizil — vaqti «To'g'rilash» oynasida yoziladi. Kun manzilda (`?date=`), bugun — sanasiz:
 * yarim tundan keyin server yangi kunni beradi.
 */
export default function DayPage() {
  const t = useT()
  const hr = useHr()
  const outlet = useOutlet(hr)
  const navigate = useNavigate()
  const { branchId, day, today, staffPath } = hr
  const [, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState<Group>('all')
  const [fixing, setFixing] = useState<HrTodayItem | null>(null)
  const yesterday = addDays(today, -1)
  // kechagi (tungi) smena hali tugamagan bo'lishi mumkin — kecha ham yangilanib turadi
  const query = useHrToday({ date: day ?? undefined, branchId }, { refetchMs: day === null || day === yesterday ? 30_000 : undefined })
  const { data, stale } = useHeld(query)
  const items = data?.items ?? []
  const before = data?.openBefore ?? []
  const night = new Set<ID>(before.map((item) => item.staffId))
  const count = (group: Group) => items.filter(IN_GROUP[group]).length
  // tanlangan guruhda hech kim qolmasa (masalan, hammasi to'g'rilandi) — hammasi ko'rinadi
  const group = count(chosen) > 0 ? chosen : 'all'
  const rows = items
    .filter((item) => IN_GROUP[group](item) && matchesStaff(search, item.fullName, item.employeeNo))
    .sort((a, b) => rank(a) - rank(b))
  const { pageItems, pagination } = usePagination(rows, `${day}|${branchId}|${search}|${group}`, ROWS)

  // xodim sahifasi ochiq — ro'yxat o'rnida u (tanlangan kun va qidiruv saqlanib turadi)
  if (outlet) return outlet

  const setDay = (date: DateKey) => setParams(date < today ? { date } : {}, { replace: true })
  const tiles = [
    { label: t.hr.daily.total, value: data && formatMoney(data.pay, t), hint: data?.working ? t.hr.daily.totalLive : undefined, className: 'col-span-2' },
    // o'tgan kunda "hozir ishda" — faqat kechagi smenasi tugamaganlar bo'lsa
    (day === null || !!data?.working) && {
      label: t.hr.daily.group.working,
      value: data?.working,
      hint: before.length > 0 && t.hr.daily.sinceYesterday(before.length),
      tone: 'text-emerald-700',
    },
    { label: t.hr.daily.group.came, value: data?.present, hint: data && t.hr.daily.ofTotal(data.total) },
    !!data?.problems && { label: t.hr.daily.group.problem, value: data.problems, hint: t.hr.daily.problemHint, tone: 'text-red-700' },
    !!data?.late && { label: t.hr.daily.group.late, value: data.late, tone: 'text-amber-700' },
    !!data?.absent && { label: t.hr.daily.group.absent, value: data.absent, tone: 'text-red-700' },
    !!data?.onLeave && { label: t.hr.daily.group.leave, value: data.onLeave, tone: 'text-sky-700' },
  ].filter((tile) => tile !== false)
  // 1024 px da hamma ustun surmasdan ko'rinsin — kataklar zichroq; undan torda vaqtlar va holat ism ostida
  const head = `${thClass} px-1.5! xl:px-3!`
  const cell = 'px-1.5 py-2 align-top xl:px-3'
  const wide = 'hidden lg:table-cell'

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl<'today' | 'yesterday' | 'other'>
          label={t.hr.daily.when}
          value={day === null ? 'today' : day === yesterday ? 'yesterday' : 'other'}
          onChange={(value) => setDay(value === 'yesterday' ? yesterday : today)}
          options={[
            { value: 'today', label: t.hr.daily.today },
            { value: 'yesterday', label: t.hr.daily.yesterday },
          ]}
        />
        <input
          type="date"
          value={day ?? today}
          max={today}
          onChange={(event) => event.target.value && setDay(event.target.value)}
          aria-label={t.hr.daily.date}
          title={t.hr.daily.date}
          className={`${inputClass} w-40!`}
        />
      </div>

      <div className={`grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] ${stale ? 'opacity-50' : ''}`}>
        {tiles.map((tile) => (
          <Card key={tile.label} className={`px-3 py-2.5 sm:px-4 ${tile.className ?? ''}`}>
            <p className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">{tile.label}</p>
            <p className={`text-base font-extrabold tabular-nums sm:text-lg ${tile.tone ?? ''}`}>{tile.value ?? '—'}</p>
            {tile.hint && <p className="text-xs text-neutral-500">{tile.hint}</p>}
          </Card>
        ))}
      </div>

      {!!data?.problemsBefore && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          <TriangleAlert size={16} className="shrink-0" />
          <span className="min-w-0 flex-1">{t.hr.daily.problemsBefore(data.problemsBefore)}</span>
          <button type="button" onClick={() => setDay(yesterday)} className="cursor-pointer font-semibold underline">
            {t.hr.daily.showYesterday}
          </button>
        </p>
      )}

      {before.length > 0 && <SinceYesterday items={before} onFix={setFixing} />}

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 p-3">
          <StaffSearch value={search} onChange={setSearch} />
          {items.length > 0 && (
            <SegmentedControl<Group>
              label={t.hr.daily.who}
              value={group}
              onChange={setChosen}
              options={GROUPS.filter((value) => count(value) > 0).map((value) => ({ value, label: `${t.hr.daily.group[value]}: ${count(value)}` }))}
            />
          )}
        </div>
        {rows.length === 0 ? (
          <div className="p-4">
            <StaffListPlaceholder icon={CalendarCheck} query={{ data, error: query.error }} searching={items.length > 0} />
          </div>
        ) : (
          <div className={`transition-opacity ${stale ? 'opacity-50' : ''}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-neutral-200">
                  <tr>
                    <th className={thClass}>{t.hr.employee}</th>
                    <th className={`${head} ${wide}`}>{t.hr.daily.in}</th>
                    <th className={`${head} ${wide}`}>{t.hr.daily.out}</th>
                    <th className={`${head} ${wide}`}>{t.hr.daily.worked}</th>
                    <th className={`${head} text-right!`}>{t.hr.daily.sum}</th>
                    <th className={`${head} ${wide}`}>{t.hr.daily.status}</th>
                    <th className={head} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {pageItems.map((item) => {
                    const worked = item.workSeconds + (item.openSeconds ?? 0)
                    // ishlamaganlar ko'zga tashlanmaydi: diqqat — kelganlar va muammolarda
                    const quiet = !IN_GROUP.came(item) && !item.problem && !night.has(item.staffId)
                    const status = <Status item={item} night={night.has(item.staffId)} onFix={() => setFixing(item)} />
                    return (
                      <tr
                        key={item.staffId}
                        onClick={() => void navigate(staffPath(item.staffId))}
                        className={`cursor-pointer transition-colors ${item.problem ? 'bg-red-50 hover:bg-red-100' : 'hover:bg-neutral-50'}`}
                      >
                        <td className="w-full max-w-0 px-3 py-2 align-top lg:w-auto lg:max-w-32 lg:min-w-32 xl:max-w-64 xl:min-w-56">
                          <StaffName staffId={item.staffId} name={item.fullName} employeeNo={item.employeeNo} branchId={item.branchId} quiet={quiet} />
                          <div className="lg:hidden">
                            <CompactTimes item={item} />
                            <div className="mt-1">{status}</div>
                          </div>
                        </td>
                        <td className={`${cell} ${wide}`}>
                          <Times item={item} side="in" />
                        </td>
                        <td className={`${cell} ${wide}`}>
                          <Times item={item} side="out" />
                        </td>
                        <td className={`${cell} ${wide} leading-6 whitespace-nowrap tabular-nums`}>
                          {worked > 0 ? formatDuration(worked, t) : <span className="text-neutral-400">—</span>}
                          <Unpaid seconds={item.unpaidSeconds} />
                        </td>
                        <td className={`${cell} text-right whitespace-nowrap tabular-nums`}>
                          <Sum item={item} />
                        </td>
                        <td className={`${cell} ${wide}`}>{status}</td>
                        <td className={`${cell} pr-3 text-right`}>{!item.problem && <FixButton urgent={false} onClick={() => setFixing(item)} />}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination {...pagination} />
          </div>
        )}
      </Card>

      {fixing && <DayModal staffId={fixing.staffId} date={fixing.date} onClose={() => setFixing(null)} />}
    </>
  )
}
