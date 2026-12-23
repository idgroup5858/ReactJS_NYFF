import { selectClass } from '@/components/ui/styles'
import type { ID } from '@/domain/types'
import { useT } from '@/i18n'
import { useHr } from './hrContext'

/** Qayerga tegishli: hamma filial (`null`) yoki bitta filial — reja, jarima va "hammaga" ruxsat uchun. */
export default function BranchScopeSelect({ id, value, onChange }: { id: string; value: ID | null; onChange: (branchId: ID | null) => void }) {
  const t = useT()
  const { branches, branchName } = useHr()
  // yopilgan filialniki bo'lsa ham nomi ko'rinsin
  const options = value === null || branches.some((branch) => branch.id === value) ? branches : [...branches, { id: value, name: branchName(value) }]
  return (
    <select id={id} value={value ?? ''} onChange={(event) => onChange(event.target.value || null)} className={selectClass}>
      <option value="">{t.hr.allBranches}</option>
      {options.map((branch) => (
        <option key={branch.id} value={branch.id}>
          {branch.name}
        </option>
      ))}
    </select>
  )
}
