import { HandCoins, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useOutlet } from 'react-router'
import { useHrMonth } from '@/api/queries'
import { Card } from '@/components/ui/Card'
import Pagination from '@/components/ui/Pagination'
import { thClass } from '@/components/ui/styles'
import Toggle from '@/components/ui/Toggle'
import { usePagination } from '@/components/ui/usePagination'
import type { HrMonthRow, HrStaff } from '@/domain/types'
import { useT } from '@/i18n'
import { formatMoney, formatNumber } from '@/lib/format'
import { useHr } from './hrContext'
import { matchesStaff } from './hrText'
import { CameDays } from './MonthGrid'
import MonthPicker from './MonthPicker'
import PaymentModal from './PaymentModal'
import StaffListPlaceholder from './StaffListPlaceholder'
import StaffName from './StaffName'
import StaffSearch from './StaffSearch'
import TermsModal from './TermsModal'
import { useHeld } from './useHeld'

const ROWS = 15

const isActive = (row: HrMonthRow) => row.staff.status === 'active'
const isUnset = (row: HrMonthRow) => isActive(row) && row.staff.salary === 0
const sum = (rows: HrMonthRow[], value: (row: HrMonthRow) => number) => rows.reduce((total, row) => total + value(row), 0)

/**
 * Oylik: shu oy kim qancha ishladi, qancha hisoblandi, berildi va yana qancha berish kerak. Oyligi belgilanmaganlar
 * ajralib turadi (bosilsa — belgilash oynasi). Tepadagi jami — tanlangan filial bo'yicha (qidiruvga bog'liq emas).
 */
export default function PayPage() {
  const t = useT()
  const hr = useHr()
  const outlet = useOutlet(hr)
  const navigate = useNavigate()
  const { month, branchId } = hr
  const [search, setSearch] = useState('')
  const [unsetOnly, setUnsetOnly] = useState(false)
  const [terms, setTerms] = useState<HrStaff | null>(null)
  const [paying, setPaying] = useState<HrStaff | null>(null)
  const query = useHrMonth({ month, branchId })
  const { data, stale } = useHeld(query)
  const all = data?.items ?? []
  const unset = all.filter(isUnset).length
  // hammasiga belgilab bo'linsa — filtr o'zi o'chadi (bo'sh jadval qolmasin)
  const onlyUnset = unsetOnly && unset > 0
  const rows = all.filter((row) => (!onlyUnset || isUnset(row)) && matchesStaff(search, row.staff.fullName, row.staff.employeeNo))
  const { pageItems, pagination } = usePagination(rows, `${month}|${branchId}|${search}|${onlyUnset}`, ROWS)

  // xodim sahifasi ochiq — jadval o'rnida u
  if (outlet) return outlet

  const mixed = all.some((row) => isActive(row) && row.staff.salary > 0 && (row.payType === 'daily' || row.payType === 'hourly'))
  const tiles = [
    { label: t.hr.pay.budget, value: sum(all.filter(isActive), (row) => row.staff.salary), hint: mixed ? t.hr.pay.budgetMixed : t.hr.pay.budgetHint },
    { label: t.hr.pay.given, value: sum(all, (row) => row.paid), hint: t.hr.pay.givenHint, tone: 'text-emerald-700' },
    { label: t.hr.pay.toPay, value: sum(all, (row) => Math.max(0, row.toPay)), tone: 'text-red-700' },
    { label: t.hr.pay.debts, value: sum(all, (row) => row.debtTotal), hint: t.hr.pay.debtsHint },
  ]
  // 1024 px da "Berish kerak" ham surmasdan ko'rinsin — kataklar zichroq
  const head = `${thClass} px-1.5! xl:px-3!`
  const cell = 'px-1.5 py-2 align-middle whitespace-nowrap xl:px-3'
  const right = `${cell} text-right tabular-nums`
  const muted = (value: number) => (value === 0 ? <span className="text-neutral-400">0</span> : formatNumber(value))

  return (
    <>
      <div className={`grid grid-cols-2 gap-3 transition-opacity lg:grid-cols-4 ${stale ? 'opacity-50' : ''}`}>
        {tiles.map((tile) => (
          <Card key={tile.label} className="px-3 py-2.5 sm:px-4">
            <p className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">{tile.label}</p>
            <p className={`text-base font-extrabold tabular-nums sm:text-lg ${tile.tone ?? ''}`}>{data ? formatMoney(tile.value, t) : '—'}</p>
            {tile.hint && <p className="text-xs text-neutral-500">{tile.hint}</p>}
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 p-3">
          <MonthPicker />
          <StaffSearch value={search} onChange={setSearch} />
          {unset > 0 && <Toggle checked={onlyUnset} onChange={setUnsetOnly} label={t.hr.pay.onlyNotSet(unset)} />}
        </div>
        {rows.length === 0 ? (
          <div className="p-4">
            <StaffListPlaceholder icon={HandCoins} query={{ data, error: query.error }} searching={all.length > 0} />
          </div>
        ) : (
          <div className={`transition-opacity ${stale ? 'opacity-50' : ''}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-neutral-200">
                  <tr>
                    <th className={`${thClass} sticky left-0 z-10 bg-surface`}>{t.hr.employee}</th>
                    <th className={`${head} text-right!`}>{t.hr.pay.salary}</th>
                    <th className={`${head} text-center!`}>{t.hr.pay.came}</th>
                    <th className={`${head} text-right!`}>{t.hr.pay.earned}</th>
                    <th className={`${head} hidden text-right! xl:table-cell`}>{t.hr.pay.penalty}</th>
                    <th className={`${head} text-right!`}>{t.hr.pay.given}</th>
                    <th className={`${head} text-right!`}>{t.hr.pay.toPay}</th>
                    <th className={head} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {pageItems.map((row) => (
                    <tr key={row.staff.id} onClick={() => void navigate(hr.staffPath(row.staff.id))} className="group cursor-pointer transition-colors hover:bg-neutral-50">
                      <td className="sticky left-0 z-10 max-w-36 min-w-36 bg-surface px-3 py-2 transition-colors group-hover:bg-neutral-50 sm:max-w-40 sm:min-w-40 xl:max-w-64 xl:min-w-56">
                        <StaffName
                          staffId={row.staff.id}
                          name={row.staff.fullName}
                          employeeNo={row.staff.employeeNo}
                          branchId={row.staff.branchId}
                          planName={row.planName}
                          dismissed={!isActive(row)}
                        />
                      </td>
                      <td className={right}>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            setTerms(row.staff)
                          }}
                          title={t.hr.pay.setSalary}
                          className={
                            row.staff.salary === 0
                              ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-chip bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 hover:bg-amber-200'
                              : 'inline-flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 font-semibold hover:bg-neutral-200/70'
                          }
                        >
                          {row.staff.salary === 0 ? (
                            t.hr.pay.notSet
                          ) : (
                            <span>
                              {formatNumber(row.staff.salary)}
                              {row.payType && row.payType !== 'monthly' && <span className="block text-right text-xs font-normal text-neutral-500">{t.hr.per[row.payType]}</span>}
                            </span>
                          )}
                          <Pencil size={12} className="shrink-0 opacity-60" />
                        </button>
                      </td>
                      <td className={`${cell} text-center`}>
                        <CameDays row={row} />
                      </td>
                      <td className={right}>
                        {muted(row.salary.total)}
                        {/* tor ekranda jarima alohida ustun emas — hisoblangani ostida */}
                        {row.salary.penaltyAmount > 0 && (
                          <span className="block text-xs text-red-700 xl:hidden">
                            {t.hr.pay.penalty.toLowerCase()} {formatNumber(-row.salary.penaltyAmount)}
                          </span>
                        )}
                      </td>
                      <td className={`${right} hidden xl:table-cell ${row.salary.penaltyAmount > 0 ? 'text-red-700' : ''}`}>
                        {row.salary.penaltyAmount > 0 ? formatNumber(-row.salary.penaltyAmount) : muted(0)}
                      </td>
                      <td className={right}>{muted(row.paid)}</td>
                      <td className={right}>
                        {row.toPay < 0 ? (
                          <span className="font-bold text-sky-700">
                            {formatNumber(-row.toPay)}
                            <span className="block text-xs font-semibold">{t.hr.pay.overpaid}</span>
                          </span>
                        ) : (
                          <span className={row.toPay > 0 ? 'font-extrabold' : ''}>{muted(row.toPay)}</span>
                        )}
                      </td>
                      <td className={`${cell} pr-3 text-right`}>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            setPaying(row.staff)
                          }}
                          aria-label={t.hr.pay.give}
                          title={t.hr.pay.give}
                          className="btn-ghost inline-flex h-8 items-center gap-1.5 rounded px-2 text-xs font-semibold xl:px-2.5"
                        >
                          <HandCoins size={14} />
                          <span className="hidden xl:inline">{t.hr.pay.give}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pagination} />
          </div>
        )}
      </Card>

      {terms && <TermsModal staff={terms} onClose={() => setTerms(null)} />}
      {paying && (
        <PaymentModal
          staffId={paying.id}
          name={paying.fullName}
          payment={null}
          // oy almashib, yangisi hali kelmagan bo'lsa — oldingi oyning summasi taklif qilinmaydi
          toPay={stale ? 0 : (all.find((row) => row.staff.id === paying.id)?.toPay ?? 0)}
          onClose={() => setPaying(null)}
        />
      )}
    </>
  )
}
