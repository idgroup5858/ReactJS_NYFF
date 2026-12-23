import { TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { useHrBranches } from '@/api/queries'
import type { HrBranchLink, ID } from '@/domain/types'
import { useT } from '@/i18n'
import type { Dict } from '@/i18n/uz'
import { agoText, isFresh } from '@/lib/ago'
import { useNow } from '@/lib/useNow'

/** Filialdan davomat nega kelmayapti; `null` — hammasi joyida. */
function problemOf(link: HrBranchLink, now: Date, t: Dict): string | null {
  if (!link.hasKey) return t.hr.connection.noKey
  if (!link.hrSeenAt) return t.hr.connection.neverSeen
  if (!link.syncedAt) return t.hr.connection.oldApp
  return isFresh(link.syncedAt, now) ? null : t.hr.connection.offline(agoText(link.syncedAt, now, t))
}

/** Ma'lumot yubormayotgan filiallar (tanlangan filial bo'yicha) va nima qilish kerakligi. Hammasi joyida — ko'rinmaydi. */
export default function ConnectionHint({ branchId }: { branchId: ID | undefined }) {
  const t = useT()
  const now = useNow(30_000)
  const links = useHrBranches({ refetchMs: 30_000 }).data ?? []
  const problems = links
    .filter((link) => branchId === undefined || link.id === branchId)
    .map((link) => ({ ...link, problem: problemOf(link, now, t) }))
    .filter((link) => link.problem !== null)
  if (problems.length === 0) return null

  return (
    <div role="status" className="flex flex-wrap items-start gap-x-4 gap-y-2 rounded-card border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
      <TriangleAlert size={18} className="mt-px shrink-0" />
      <div className="min-w-0 flex-[1_1_16rem] text-sm">
        <p className="font-bold">{t.hr.connection.title}</p>
        <ul className="mt-1 space-y-0.5">
          {problems.map((link) => (
            <li key={link.id}>
              <span className="font-semibold">{link.name}</span> — {link.problem}
            </li>
          ))}
        </ul>
      </div>
      {problems.some((link) => !link.hasKey || !link.hrSeenAt) && (
        <Link to="/admin/filiallar" className="btn-ghost flex h-8 shrink-0 items-center rounded px-3 text-xs font-semibold">
          {t.hr.connection.toBranches}
        </Link>
      )}
    </div>
  )
}
