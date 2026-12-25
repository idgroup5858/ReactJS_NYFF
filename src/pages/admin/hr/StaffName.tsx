import { Link } from 'react-router'
import type { ID } from '@/domain/types'
import { useT } from '@/i18n'
import { useHr } from './hrContext'

type Props = {
  staffId: ID
  name: string
  employeeNo: number
  branchId: ID
  /** berilmasa — reja ko'rsatilmaydi; `null` — "Rejasiz" */
  planName?: string | null
  dismissed?: boolean
  /** shu kuni ishlamagan — ko'zga tashlanmasin */
  quiet?: boolean
}

/**
 * Jadval qatoridagi xodim: ismi (xodim sahifasiga havola), ostida tabel raqami, hamma filial ko'rilayotganda filiali
 * va ish rejasi.
 */
export default function StaffName({ staffId, name, employeeNo, branchId, planName, dismissed = false, quiet = false }: Props) {
  const t = useT()
  const { branchId: chosen, branchName, staffPath } = useHr()
  const details = [`№${employeeNo}`, chosen === undefined ? branchName(branchId) : null, planName === undefined ? null : (planName ?? t.hr.noPlan)]
  return (
    <>
      <Link
        to={staffPath(staffId)}
        // qatorning o'zi ham bosiladi — ikki marta o'tilmasin
        onClick={(event) => event.stopPropagation()}
        className={`block truncate hover:underline ${quiet ? 'font-medium text-neutral-500' : 'font-semibold text-neutral-900'}`}
        title={name}
      >
        {name}
      </Link>
      <span className="block truncate text-xs text-neutral-500">
        {details.filter(Boolean).join(' · ')}
        {dismissed && <span className="ml-1.5 rounded-chip bg-neutral-100 px-1.5 py-px font-semibold text-neutral-600">{t.hr.dismissed}</span>}
      </span>
    </>
  )
}
