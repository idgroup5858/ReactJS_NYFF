import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { useBranches } from '@/api/queries'
import PageHeader from '@/components/ui/PageHeader'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { monthOf } from '@/domain/dates'
import type { DateKey, ID } from '@/domain/types'
import { useT } from '@/i18n'
import { useToday } from '@/lib/useNow'
import ConnectionHint from './ConnectionHint'
import { HR_TAB_PATHS, HR_TABS, type HrContext, type HrTab } from './hrContext'

/** Tab ichida xodim sahifasi: `/admin/hr/oylik/xodim/:staffId`. */
const STAFF_SEGMENT = '/xodim/'

/** Filialdan kelgan davomatga tayanadigan tablar — aloqa ogohlantirishi shularda kerak. */
const LIVE_TABS: HrTab[] = ['daily', 'attendance', 'pay', 'events']

/** Manzil qaysi tabniki: `/admin/hr/oylik/xodim/5` → oylik. */
function tabOf(pathname: string): HrTab {
  const path = pathname.split(STAFF_SEGMENT)[0].replace(/\/$/, '')
  return HR_TABS.find((tab) => HR_TAB_PATHS[tab] === path) ?? 'daily'
}

/** «Kunlik» dagi `?date=2026-12-24`; bugun, kelgusi yoki noto'g'ri sana — `null` (bugun). */
function dayOf(search: string, today: DateKey): DateKey | null {
  const date = new URLSearchParams(search).get('date') ?? ''
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date < today ? date : null
}

/**
 * HR davomat (admin): filiallardagi «NYFF HR» yuborgan kelib-ketish asosida bugun kim ishda, kim necha kun keldi, kimga
 * qancha pul berish kerak; oylik, ish rejasi, jarima, ruxsat va to'lov shu yerda boshqariladi. Tepadagi filial — hamma
 * tab uchun bitta, oy — «Kunlik» dan boshqalari uchun. Xodim sahifasi ochilganda tab o'rnida u ko'rinadi, tab o'chmaydi — filtrlari orqaga qaytganda
 * saqlanadi.
 */
export default function HrLayout() {
  const t = useT()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const today = useToday()
  const allBranches = useBranches().data ?? []
  const branches = allBranches.filter((branch) => branch.active)
  const [branch, setBranch] = useState<ID | 'all'>('all')
  /** `null` — joriy oy (oy almashsa o'zi suriladi) */
  const [month, setMonth] = useState<string | null>(null)
  /**
   * «Kunlik» dan ochilgan xodimda tanlangan oy — faqat o'sha sahifada: boshqa tabda tanlangan oy u yerda ko'rinmaydi,
   * xodim esa ko'rilayotgan kunning oyida ochilishi kerak (bugungi pul o'tgan oyga yozilib qolmasin)
   */
  const [dailyMonth, setDailyMonth] = useState<{ at: string; month: string } | null>(null)
  const tab = tabOf(pathname)
  const staffOpen = pathname.includes(STAFF_SEGMENT)
  const day = tab === 'daily' ? dayOf(search, today) : null
  const defaultMonth = monthOf(day ?? today)
  const dayQuery = day ? `?date=${day}` : ''
  const at = pathname + dayQuery
  const chosenMonth = tab !== 'daily' ? month : dailyMonth?.at === at ? dailyMonth.month : null
  // xodim sahifasi yopildi — qayta ochilganda ham yana o'z oyidan boshlansin
  if (!staffOpen && dailyMonth) setDailyMonth(null)

  const context: HrContext = {
    tab,
    branchId: branch === 'all' ? undefined : branch,
    branches,
    branchName: (id) => (id === null ? t.hr.allBranches : (allBranches.find((b) => b.id === id)?.name ?? '—')),
    day,
    month: chosenMonth ?? defaultMonth,
    setMonth: (value) => (tab === 'daily' ? setDailyMonth({ at, month: value }) : setMonth(value === defaultMonth ? null : value)),
    today,
    listPath: `${HR_TAB_PATHS[tab]}${dayQuery}`,
    staffPath: (staffId) => `${HR_TAB_PATHS[tab]}${STAFF_SEGMENT}${staffId}${dayQuery}`,
  }

  return (
    <div className="space-y-4">
      {!staffOpen && (
        // filial ko'p bo'lsa — sarlavha ostiga tushadi va o'zi suriladi (sahifa ekrandan toshmasin)
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <div className="min-w-0 flex-[1_1_14rem]">
            <PageHeader title={t.hr.title} description={t.hr.hint} />
          </div>
          {branches.length > 1 && (
            <div className="max-w-full min-w-0">
              <SegmentedControl<ID | 'all'>
                label={t.common.branch}
                value={branch}
                onChange={setBranch}
                options={[{ value: 'all', label: t.hr.allBranches }, ...branches.map((b) => ({ value: b.id, label: b.name }))]}
              />
            </div>
          )}
        </div>
      )}
      {!staffOpen && (
        <SegmentedControl<HrTab>
          label={t.hr.title}
          value={tab}
          // ochiq tab qayta bosilsa tarixga yozilmasin — "orqaga" bir marta bosilganda ishlasin
          onChange={(value) => value !== tab && void navigate(HR_TAB_PATHS[value])}
          options={HR_TABS.map((value) => ({ value, label: t.hr.tabs[value] }))}
        />
      )}
      {!staffOpen && LIVE_TABS.includes(tab) && <ConnectionHint branchId={context.branchId} />}
      <Outlet context={context} />
    </div>
  )
}
