import { useIngredientGroups } from '@/api/queries'
import SearchPicker, { type PickerOption, type PickerSection } from '@/components/ui/SearchPicker'
import type { ID, Ingredient, IngredientGroup } from '@/domain/types'
import { useLocalize, useT } from '@/i18n'
import { matchesWords } from '@/lib/search'
import { compareIngredients, groupSections } from './groupSections'

/** Ro'yxat boshidagi qo'shimcha bo'lim (masalan chiqim turlari): berilgan tartibda, mahsulot guruhlaridan oldin. */
export type ExtraSection = { title: string; items: PickerOption[] }

/**
 * Avval qo'shimcha bo'lim, keyin mahsulot guruhlari tartibida, guruh ichida admin surgan tartibda («Mahsulotlar» dagi
 * ↑ / ↓, 2026-11-24 gacha — alifbo). So'zlarning hammasi nomda bo'lishi kerak (mahsulotda — istalgan tildagi nomida).
 * Guruhlar hali yuklanmagan bo'lsa ([groups] — `undefined`) — sarlavhasiz bitta ro'yxat.
 */
function buildSections(
  ingredients: Ingredient[],
  query: string,
  localize: (text: Ingredient['name']) => string,
  groups: IngredientGroup[] | undefined,
  extra?: ExtraSection,
): PickerSection[] {
  const matches = (names: string[]) => matchesWords(query, names)
  const head = extra ? [{ key: 'extra', title: extra.title, items: extra.items.filter((option) => matches([option.label])) }] : []
  const options = (items: Ingredient[]) =>
    items
      .filter((item) => matches(Object.values(item.name)))
      .sort(compareIngredients)
      .map((item) => ({ id: item.id, label: localize(item.name) }))
  const sections = groups
    ? groupSections(groups, ingredients, (item) => item.group).map(({ group, items }) => ({ key: group.id, title: localize(group.name), items: options(items) }))
    : [{ key: 'all', title: '', items: options(ingredients) }]
  return [...head, ...sections].filter((section) => section.items.length > 0)
}

type Props = {
  value: ID
  onChange: (id: ID) => void
  /** tanlash mumkin bo'lganlar (faollar) */
  ingredients: Ingredient[]
  /** tanlangan mahsulot — ro'yxatda bo'lmasa ham (nofaol) nomi ko'rinadi */
  selected?: Ingredient
  /** ro'yxat boshida mahsulot bo'lmagan tanlovlar (masalan chiqimda: svet, gaz...) — `value` ulardan biri bo'lishi mumkin */
  extra?: ExtraSection
  /** tugma id si — `<label htmlFor>` bilan bog'lash uchun */
  id?: string
  className?: string
}

/**
 * Mahsulot tanlash (qidiruvli — [SearchPicker]): mahsulot guruhlari bo'yicha. `extra` — ro'yxat boshida mahsulot
 * bo'lmagan tanlovlar (chiqim turlari), qidiruv ularga ham ishlaydi.
 */
export default function IngredientPicker({ value, onChange, ingredients, selected, extra, id, className }: Props) {
  const t = useT()
  const localize = useLocalize()
  const groups = useIngredientGroups().data
  return (
    <SearchPicker
      value={value}
      onChange={onChange}
      sectionsFor={(query) => buildSections(ingredients, query, localize, groups, extra)}
      current={extra?.items.find((option) => option.id === value)?.label ?? (selected ? localize(selected.name) : null)}
      placeholder={t.purchase.chooseIngredient}
      searchPlaceholder={t.stock.search}
      empty={t.stock.emptySearch}
      id={id}
      className={className}
    />
  )
}
