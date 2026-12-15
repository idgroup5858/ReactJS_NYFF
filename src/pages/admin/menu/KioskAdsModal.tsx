import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '@/api'
import { useKioskAds } from '@/api/queries'
import AdSlideView from '@/components/kiosk/AdSlideView'
import AppPromoBanner from '@/components/kiosk/AppPromoBanner'
import FormFooter from '@/components/ui/FormFooter'
import Modal from '@/components/ui/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { inputClass } from '@/components/ui/styles'
import type { AdFit, AdPosition, KioskAdSlide, KioskAds } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import { showToast } from '@/lib/swal'
import ImagePicker from './ImagePicker'

/** server ham shularni tekshiradi (`invalid_input`) */
const MAX_SLIDES = 10
const INTERVAL = { min: 2, max: 60, fallback: 5 }
const FITS: AdFit[] = ['cover', 'contain', 'fill']
const POSITIONS: AdPosition[] = ['top', 'center', 'bottom']
const NEW_SLIDE: KioskAdSlide = { image: '', fit: 'cover', position: 'center' }
const EMPTY: KioskAds = { slides: [], intervalSec: INTERVAL.fallback }
const iconButton = 'btn-icon flex h-8 w-8 shrink-0 items-center justify-center rounded disabled:cursor-not-allowed disabled:opacity-40'

/**
 * Admin: kiosk menyusi tepasidagi reklama — rasmlar ro'yxati (tartibi, har birining joylashuvi: to'ldirish / to'liq
 * sig'dirish / cho'zish, to'ldirishda — qaysi qismi ko'rinsin) va almashish oralig'i. Tepada — kioskda qanday
 * ko'rinishi (banner nisbatida). Rasm qo'yilmasa — kioskning standart "Ilovani yuklab oling" (QR) banneri.
 */
export default function KioskAdsModal({ onClose }: { onClose: () => void }) {
  const t = useT()
  const current = useKioskAds().data
  const [draft, setDraft] = useState<KioskAds | null>(null)
  const ads = draft ?? current ?? EMPTY
  const slides = ads.slides
  const [selected, setSelected] = useState(0)
  const [saving, setSaving] = useState(false)
  const slide: KioskAdSlide | undefined = slides[selected]

  const update = (patch: Partial<KioskAds>) => setDraft({ ...ads, ...patch })
  const updateSlide = (patch: Partial<KioskAdSlide>) => update({ slides: slides.map((item, index) => (index === selected ? { ...item, ...patch } : item)) })

  const add = () => {
    if (slides.length >= MAX_SLIDES) return
    update({ slides: [...slides, NEW_SLIDE] })
    setSelected(slides.length)
  }
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= slides.length) return
    const next = [...slides]
    ;[next[index], next[target]] = [next[target], next[index]]
    update({ slides: next })
    setSelected(target)
  }
  const remove = (index: number) => {
    update({ slides: slides.filter((_, i) => i !== index) })
    setSelected((value) => Math.max(0, value > index ? value - 1 : Math.min(value, slides.length - 2)))
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    // yuklanmasdan saqlansa — bo'sh ro'yxat yozilib qolmasin
    if (saving || (!draft && !current)) return
    setSaving(true)
    try {
      const seconds = Math.round(ads.intervalSec) || INTERVAL.fallback
      await api.images.saveKioskAds({
        // rasmi tanlanmagan qator saqlanmaydi
        slides: slides.filter((item) => item.image),
        intervalSec: Math.min(INTERVAL.max, Math.max(INTERVAL.min, seconds)),
      })
      showToast(t.common.saved)
      onClose()
    } catch (error) {
      showToast(errorMessage(error), 'error')
    } finally {
      setSaving(false)
    }
  }

  const m = t.admin.menu
  return (
    <Modal title={m.kioskAds} onClose={onClose} size="lg" footer={<FormFooter formId="kiosk-ads-form" saving={saving} />}>
      <form id="kiosk-ads-form" onSubmit={(event) => void save(event)} className="space-y-4">
        <p className="text-sm text-neutral-500">{m.kioskAdsHint}</p>

        {/* kioskdagi banner nisbatida (1080×422): tanlangan rasm yoki — rasm yo'q bo'lsa — standart banner */}
        <div>
          <p className="mb-1.5 text-xs font-bold text-neutral-500">{m.adsPreview}</p>
          <div className="aspect-[1080/422] w-full overflow-hidden rounded-card border border-neutral-200">
            {slide?.image ? (
              <AdSlideView slide={slide} />
            ) : slides.length === 0 ? (
              <AppPromoBanner />
            ) : (
              <div className="flex h-full items-center justify-center bg-neutral-100 px-4 text-center text-sm text-neutral-500">{m.adNoImage}</div>
            )}
          </div>
        </div>

        {slides.length === 0 ? (
          <p className="rounded-card border border-dashed border-neutral-300 p-3 text-center text-sm text-neutral-500">{m.adsDefault}</p>
        ) : (
          <ul className="space-y-2">
            {slides.map((item, index) => (
              <li
                key={index}
                className={`flex items-center gap-2 rounded-card border-2 p-2 transition-colors ${index === selected ? 'border-select bg-brand-50' : 'border-neutral-200'}`}
              >
                <button type="button" onClick={() => setSelected(index)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
                  <span className="aspect-[1080/422] w-28 shrink-0 overflow-hidden rounded border border-neutral-200 bg-neutral-100">
                    {item.image && <AdSlideView slide={item} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">{m.adSlide(index + 1)}</span>
                    <span className="block truncate text-xs text-neutral-500">
                      {item.image ? `${item.image.split('/').pop()} · ${m.adFits[item.fit]}` : m.adNoImage}
                    </span>
                  </span>
                </button>
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={m.adMoveUp} title={m.adMoveUp} className={iconButton}>
                  <ArrowUp size={16} />
                </button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === slides.length - 1} aria-label={m.adMoveDown} title={m.adMoveDown} className={iconButton}>
                  <ArrowDown size={16} />
                </button>
                <button type="button" onClick={() => remove(index)} aria-label={m.adRemove} title={m.adRemove} className="btn-icon-danger flex h-8 w-8 shrink-0 items-center justify-center rounded">
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={add}
            disabled={slides.length >= MAX_SLIDES}
            className="btn-ghost flex h-10 cursor-pointer items-center gap-2 rounded px-4 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ImagePlus size={16} />
            {m.addAd}
          </button>
          <span className="text-xs text-neutral-500">{m.adsLimit(MAX_SLIDES)}</span>
        </div>

        {slide && (
          <div className="space-y-3 rounded-card border border-neutral-200 p-3">
            <p className="text-sm font-bold">{m.adSlide(selected + 1)}</p>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-neutral-500">{m.adFit}</p>
                <SegmentedControl
                  label={m.adFit}
                  value={slide.fit}
                  onChange={(fit) => updateSlide({ fit })}
                  options={FITS.map((value) => ({ value, label: m.adFits[value] }))}
                />
              </div>
              {slide.fit === 'cover' && (
                <div className="space-y-1">
                  <p className="text-xs font-bold text-neutral-500">{m.adPosition}</p>
                  <SegmentedControl
                    label={m.adPosition}
                    value={slide.position}
                    onChange={(position) => updateSlide({ position })}
                    options={POSITIONS.map((value) => ({ value, label: m.adPositions[value] }))}
                  />
                </div>
              )}
            </div>
            <p className="text-xs text-neutral-500">{m.adFitHint}</p>
            <ImagePicker value={slide.image} onChange={(image) => updateSlide({ image })} folder="ads" />
          </div>
        )}

        <label className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-bold">{m.adInterval}</span>
          <span className="w-24">
            <input
              type="number"
              inputMode="numeric"
              min={INTERVAL.min}
              max={INTERVAL.max}
              step={1}
              value={ads.intervalSec || ''}
              onChange={(event) => update({ intervalSec: Number(event.target.value) })}
              className={inputClass}
            />
          </span>
          <span className="text-xs text-neutral-500">{m.adIntervalHint}</span>
        </label>
      </form>
    </Modal>
  )
}
