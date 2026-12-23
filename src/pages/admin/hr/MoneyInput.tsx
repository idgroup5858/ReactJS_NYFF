import { inputClass } from '@/components/ui/styles'
import { formatNumber } from '@/lib/format'

type Props = {
  id: string
  /** faqat raqamlar; bo'sh — kiritilmagan */
  value: string
  onChange: (digits: string) => void
  autoFocus?: boolean
}

/** Pul maydoni: "1 250 000" ko'rinishida, qiymati — faqat raqamlar. */
export default function MoneyInput({ id, value, onChange, autoFocus }: Props) {
  return (
    <input
      id={id}
      inputMode="numeric"
      autoComplete="off"
      autoFocus={autoFocus}
      placeholder="0"
      value={value === '' ? '' : formatNumber(Number(value))}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 11))}
      className={`${inputClass} tabular-nums`}
    />
  )
}
