import { Bot, Copy, ExternalLink, KeyRound, RefreshCw, Unplug } from 'lucide-react'
import { toDataURL } from 'qrcode'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Card, CardHeader } from '@/components/ui/Card'
import { inputClass } from '@/components/ui/styles'
import { errorMessage, useT } from '@/i18n'
import { showToast } from '@/lib/swal'
import { confirmThen, copyLink } from './telegramActions'

/** Hamma Telegram botlarda (asosiy, ombor, HR) bir xil qismlar: token, start link QR bilan, bot kartochkasi. */

/** Start link QR kodi — brauzerda yasaladi (linkda maxfiy kod bor — tashqi xizmatga yuborilmaydi). */
export function LinkQr({ link }: { link: string }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    toDataURL(link, { margin: 1, width: 440, errorCorrectionLevel: 'M' })
      .then((url) => alive && setSrc(url))
      .catch(() => alive && setSrc(null))
    return () => {
      alive = false
    }
  }, [link])
  return (
    <div className="flex h-[220px] w-[220px] shrink-0 items-center justify-center rounded-card border border-neutral-200 bg-white p-2">
      {src && <img src={src} alt="QR" width={204} height={204} />}
    </div>
  )
}

/** Token bilan ulash buyrug'i — har botning o'ziniki. */
type Connect = (token: string) => Promise<unknown>

/** Token maydoni — birinchi ulash va almashtirish uchun. */
export function TokenForm({ connect, submitLabel, onDone }: { connect: Connect; submitLabel: string; onDone?: () => void }) {
  const t = useT()
  const [token, setToken] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      await connect(token.trim())
      setToken('')
      showToast(t.ai.telegram.connected)
      onDone?.()
    } catch (error) {
      showToast(errorMessage(error), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-2 sm:flex-row">
      <input
        type="password"
        value={token}
        onChange={(event) => setToken(event.target.value)}
        placeholder="123456789:AA…"
        aria-label={t.ai.telegram.token}
        autoComplete="off"
        spellCheck={false}
        className={`${inputClass} font-mono`}
      />
      <button type="submit" disabled={!token.trim() || saving} className="btn-primary flex h-10 shrink-0 items-center justify-center gap-2 rounded px-5 text-sm font-bold">
        <KeyRound size={15} />
        {submitLabel}
      </button>
    </form>
  )
}

/** Bot hali ulanmagan: @BotFather qadamlari va token maydoni; [note] — qaysi bot kerakligi. */
export function ConnectCard({ title, note, connect }: { title: string; note: string | null; connect: Connect }) {
  const t = useT()
  return (
    <Card className="max-w-2xl">
      <CardHeader title={title} />
      <div className="space-y-4 p-4">
        <ol className="space-y-2.5">
          {t.ai.telegram.steps.map((step, index) => (
            <li key={step} className="flex items-start gap-3 text-sm text-neutral-700">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-taxi text-xs font-bold text-coal">{index + 1}</span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        {note && <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-900">{note}</p>}
        <TokenForm connect={connect} submitLabel={t.ai.telegram.connect} />
      </div>
    </Card>
  )
}

/** QR, matnli link va tugmalar: Telegram'da ochish, nusxalash, yangilash (eskisi ishlamay qoladi — tasdiq bilan). */
export function LinkBox({ link, hint, renewText, onRenew }: { link: string; hint: string; renewText: string; onRenew: () => Promise<unknown> }) {
  const t = useT()
  return (
    <div className="flex flex-col gap-5 md:flex-row md:items-center">
      <LinkQr link={link} />
      <div className="min-w-0 flex-1 space-y-3">
        <p className="text-sm text-neutral-600">{hint}</p>
        <p className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2 font-mono text-xs break-all text-neutral-800 select-all">{link}</p>
        <div className="flex flex-wrap gap-2">
          <a href={link} target="_blank" rel="noreferrer" className="btn-primary flex h-10 items-center gap-2 rounded px-4 text-sm font-bold">
            <ExternalLink size={15} />
            {t.ai.telegram.open}
          </a>
          <button type="button" onClick={() => void copyLink(link)} className="btn-ghost flex h-10 items-center gap-2 rounded px-4 text-sm font-semibold">
            <Copy size={15} />
            {t.ai.telegram.copy}
          </button>
          <button
            type="button"
            onClick={() => void confirmThen([t.ai.telegram.regenerateTitle, renewText, t.ai.telegram.regenerate], onRenew)}
            className="btn-ghost flex h-10 items-center gap-2 rounded px-4 text-sm font-semibold"
          >
            <RefreshCw size={15} />
            {t.ai.telegram.regenerate}
          </button>
        </div>
      </div>
    </div>
  )
}

type BotCardProps = {
  title: string
  bot: { name: string; username: string }
  running: boolean
  connect: Connect
  /** token almashtirilayotganda ogohlantirish */
  replaceHint?: string
  disconnectText: string
  disconnect: () => Promise<unknown>
  /** tokenni almashtirish yonidagi qo'shimcha tugmalar */
  actions?: ReactNode
}

/** Bot kartochkasi: nomi, ishlayaptimi, tokenni almashtirish va botni o'chirish. */
export function BotCard({ title, bot, running, connect, replaceHint, disconnectText, disconnect, actions }: BotCardProps) {
  const t = useT()
  const [replacing, setReplacing] = useState(false)
  return (
    <Card>
      <CardHeader
        title={title}
        actions={
          <span
            className={`inline-flex items-center gap-1.5 rounded-chip px-2 py-1 text-xs font-semibold ${
              running ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-500'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${running ? 'bg-emerald-500' : 'bg-neutral-400'}`} />
            {running ? t.ai.telegram.running : t.ai.telegram.stopped}
          </span>
        }
      />
      <div className="space-y-4 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-coal text-taxi">
            <Bot size={20} />
          </span>
          <div className="min-w-0">
            <p className="truncate font-bold text-neutral-900">{bot.name}</p>
            <a href={`https://t.me/${bot.username}`} target="_blank" rel="noreferrer" className="text-sm text-neutral-500 hover:text-neutral-900 hover:underline">
              @{bot.username}
            </a>
          </div>
        </div>
        {!running && <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-900">{t.ai.telegram.stoppedHint}</p>}
        {replacing ? (
          <div className="space-y-2">
            {replaceHint && <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-900">{replaceHint}</p>}
            <TokenForm connect={connect} submitLabel={t.common.save} onDone={() => setReplacing(false)} />
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {actions}
            <button type="button" onClick={() => setReplacing(true)} className="btn-ghost flex h-9 items-center gap-2 rounded px-3 text-xs font-semibold">
              <KeyRound size={14} />
              {t.ai.telegram.replaceToken}
            </button>
            <button
              type="button"
              onClick={() => void confirmThen([t.ai.telegram.disconnectTitle, disconnectText, t.ai.telegram.disconnect], disconnect)}
              className="btn-icon-danger flex h-9 items-center gap-2 rounded px-3 text-xs font-semibold"
            >
              <Unplug size={14} />
              {t.ai.telegram.disconnect}
            </button>
          </div>
        )}
      </div>
    </Card>
  )
}
