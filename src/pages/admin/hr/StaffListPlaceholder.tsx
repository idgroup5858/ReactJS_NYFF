import type { LucideIcon } from 'lucide-react'
import EmptyState from '@/components/ui/EmptyState'
import { useT } from '@/i18n'
import { monthOf } from '@/domain/dates'
import ListPlaceholder from '../orders/ListPlaceholder'
import { useHr } from './hrContext'

type Props = { icon: LucideIcon; query: { data: unknown; error: unknown }; searching: boolean }

/**
 * Xodimlar jadvali o'rnida: yuklanmoqda, xato, qidiruvga mos yo'q, o'tgan oyda hali xodim bo'lmagan yoki xodimlar umuman
 * qo'shilmagan (qayerda qo'shiladi).
 */
export default function StaffListPlaceholder({ icon, query, searching }: Props) {
  const t = useT()
  const { month, today } = useHr()
  if (query.data === undefined || searching) return <ListPlaceholder icon={icon} empty={t.hr.notFound} query={query} />
  if (month < monthOf(today)) return <EmptyState icon={icon} title={t.hr.staff.daysEmpty} />
  return <EmptyState icon={icon} title={t.hr.emptyTitle} message={t.hr.emptyText} />
}
