import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { useBranches } from '@/api/queries'
import PageHeader from '@/components/ui/PageHeader'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { monthOf } from '@/domain/dates'
import type { ID } from '@/domain/types'
import { useT } from '@/i18n'
import { useToday } from '@/lib/useNow'
import ConnectionHint from './ConnectionHint'
import { HR_TAB_PATHS, HR_TABS, type HrContext, type HrTab } from './hrContext'

/** Tab ichida xodim sahifasi: `/admin/hr/oylik/xodim/:staffId`. */
const STAFF_SEGMENT = '/xodim/'

/** Filialdan kelgan davomatga tayanadigan tablar — aloqa ogohlantirishi shularda kerak. */
const LIVE_TABS: HrTab[] = ['attendance', 'pay', 'events']

/** Manzil qaysi tabniki: `/admin/hr/oylik/xodim/5` → oylik. */
function tabOf(pathname: string): HrTab {
  const path = pathname.split(STAFF_SEGMENT)[0].replace(/\/$/, '')
  return HR_TABS.find((tab) => HR_TAB_PATHS[tab] === path) ?? 'attendance'
}

/**
 * HR davomat (admin): filiallardagi «NYFF HR» yuborgan kelib-ketish asosida kim necha kun keldi, kimga qancha pul berish
 * kerak; oylik, ish rejasi, jarima, ruxsat va to'lov shu yerda boshqariladi. Tepadagi filial va oy — hamma tab uchun
 * bitta. Xodim sahifasi ochilganda tab o'rnida u ko'rinadi, tab o'chmaydi — filtrlari orqaga qaytganda saqlanadi.
 */
export default function HrLayout() {
  const t = useT()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const today = useToday()
  const allBranches = useBranches().data ?? []
  const branches = allBranches.filter((branch) => branch.active)
  const [branch, setBranch] = useState<ID | 'all'>('all')
  /** `null` — joriy oy (oy almashsa o'zi suriladi) */
  const [month, setMonth] = useState<string | null>(null)
  const tab = tabOf(pathname)
  const staffOpen = pathname.includes(STAFF_SEGMENT)

  const context: HrContext = {
    tab,
    branchId: branch === 'all' ? undefined : branch,
    branches,
    branchName: (id) => (id === null ? t.hr.allBranches : (allBranches.find((b) => b.id === id)?.name ?? '—')),
    month: month ?? monthOf(today),
    setMonth: (value) => setMonth(value === monthOf(today) ? null : value),
    today,
    staffPath: (staffId) => `${HR_TAB_PATHS[tab]}${STAFF_SEGMENT}${staffId}`,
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
