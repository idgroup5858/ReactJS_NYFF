import { ArrowLeftRight, BarChart3, Boxes, CalendarCheck, ChefHat, ClipboardList, Clock, Package, PackagePlus, Receipt, ShoppingBag, Sparkles, Store, Users, UtensilsCrossed } from 'lucide-react'
import { useLowStock, useOverview } from '@/api/queries'
import { useCurrentUser } from '@/api/session'
import { useT } from '@/i18n'
import type { WarehouseTab } from '@/store/settingsStore'
import type { NavGroup, NavItem } from './Sidebar'

export type WarehouseNavItem = NavItem & { tab: WarehouseTab }

/**
 * Ombor bo'limlari: admin uchun — chap menyudagi guruh, ta'minotchi uchun — tepadagi tablar (planshetda chap menyu joy
 * olmasin). Belgi — kam qolganlar soni.
 */
export function useWarehouseNav(): WarehouseNavItem[] {
  const t = useT()
  const user = useCurrentUser()
  const isAdmin = user?.role === 'admin'
  // belgilar: admin — umumiy ko'rsatkichlardan; ta'minotchiga overview yopiq (403) — kam qolganlar ro'yxatidan
  const overview = useOverview({ enabled: isAdmin }).data
  const lowStock = useLowStock(undefined, { enabled: user !== null && !isAdmin }).data

  return [
    { tab: 'stock', to: '/ombor', label: t.stock.nav, icon: Boxes, end: true, badge: isAdmin ? overview?.lowStock : lowStock?.length },
    { tab: 'purchase', to: '/ombor/kirim', label: t.purchase.title, icon: PackagePlus },
    { tab: 'transfer', to: '/ombor/kochirish', label: t.transfer.title, icon: ArrowLeftRight },
    { tab: 'production', to: '/ombor/tayyorlash', label: t.production.title, icon: ChefHat },
    { tab: 'ingredients', to: '/ombor/mahsulotlar', label: t.ingredients.nav, icon: Package },
  ]
}

/**
 * Admin panel va ombor uchun bitta chap menyu: admin ikkala guruhni doim ko'radi (omborga o'tganda admin bo'limlari
 * yo'qolmaydi), ta'minotchi — faqat omborni (u omborda chap menyu o'rniga tablarni ko'radi — [useWarehouseNav]).
 */
export function useBackOfficeNav(): NavGroup[] {
  const t = useT()
  const user = useCurrentUser()
  const isAdmin = user?.role === 'admin'
  const overview = useOverview({ enabled: isAdmin }).data
  const warehouse: NavGroup = { title: t.modes.supplier.title, items: useWarehouseNav() }
  if (!isAdmin) return [warehouse]

  const admin: NavGroup = {
    title: t.modes.admin.title,
    items: [
      { to: '/admin', label: t.admin.nav.reports, icon: BarChart3, end: true },
      { to: '/admin/ai', label: t.admin.nav.ai, icon: Sparkles },
      { to: '/admin/buyurtmalar', label: t.admin.nav.orders, icon: ShoppingBag },
      { to: '/admin/smenalar', label: t.admin.nav.shifts, icon: Clock },
      // belgi — faqat eski (tasdiqlash bekor qilinishidan oldin yuborilgan) kutayotgan kirimlar; yangilari tasdiq kutmaydi
      { to: '/admin/kirimlar', label: t.admin.nav.purchases, icon: ClipboardList, badge: overview?.pendingPurchases },
      { to: '/admin/menyu', label: t.admin.nav.menu, icon: UtensilsCrossed },
      { to: '/admin/filiallar', label: t.admin.nav.branches, icon: Store },
      { to: '/admin/xodimlar', label: t.admin.nav.staff, icon: Users },
      { to: '/admin/hr', label: t.admin.nav.hr, icon: CalendarCheck },
      { to: '/admin/chiqimlar', label: t.admin.nav.expenses, icon: Receipt },
    ],
  }
  return [admin, warehouse]
}
