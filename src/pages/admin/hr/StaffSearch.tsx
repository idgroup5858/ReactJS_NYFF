import { Search } from 'lucide-react'
import { inputClass } from '@/components/ui/styles'
import { useT } from '@/i18n'

/** Xodim qidirish maydoni: ism yoki tabel raqami. */
export default function StaffSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useT()
  return (
    <label className="relative block min-w-44 flex-1">
      <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400" />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={t.hr.search} aria-label={t.hr.search} className={`${inputClass} pl-9`} />
    </label>
  )
}
