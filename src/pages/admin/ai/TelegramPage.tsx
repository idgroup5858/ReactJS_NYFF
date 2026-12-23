import { Bot, CalendarCheck, Package, Unlink } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { api } from '@/api'
import { useTelegramStatus } from '@/api/queries'
import { Card, CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { tdClass, thClass } from '@/components/ui/styles'
import type { TelegramBotSlot, TelegramStatus } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import type { Dict } from '@/i18n/uz'
import { formatDateTime } from '@/lib/format'
import HrBotPanel from './HrBotPanel'
import { confirmThen } from './telegramActions'
import { BotCard, ConnectCard, LinkBox } from './telegramParts'

/** Bot turiga qarab farq qiladigan matnlar (qolgani ikkalasida bir xil). */
const botTexts = (t: Dict, slot: TelegramBotSlot) => {
  const tg = t.ai.telegram
  return slot === 'stock'
    ? { ...tg.stock, title: tg.bots.stock }
    : { connectTitle: tg.connectTitle, newBot: null, linkHint: tg.linkHint, disconnectText: tg.disconnectText, unlinkText: tg.unlinkText, title: tg.bots.main }
}

function Connected({ slot, status }: { slot: TelegramBotSlot; status: TelegramStatus }) {
  const t = useT()
  const texts = botTexts(t, slot)

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <Card>
          <CardHeader title={t.ai.telegram.linkTitle} hint={t.ai.telegram.personal} />
          <div className="p-4">
            <LinkBox link={status.link ?? ''} hint={texts.linkHint} renewText={t.ai.telegram.regenerateText} onRenew={() => api.telegram.regenerateLink(slot)} />
          </div>
        </Card>
        <BotCard
          title={texts.title}
          bot={status.bot!}
          running={status.running}
          connect={(token) => api.telegram.connect(token, slot)}
          disconnectText={texts.disconnectText}
          disconnect={() => api.telegram.disconnect(slot)}
        />
      </div>

      <Card>
        <CardHeader title={t.ai.telegram.chatsTitle} />
        {status.chats.length === 0 ? (
          <div className="p-4">
            <EmptyState icon={Unlink} title={t.ai.telegram.chatsEmpty} message={texts.linkHint} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-neutral-200">
                <tr>
                  <th className={thClass}>{t.ai.telegram.telegramUser}</th>
                  <th className={thClass}>{t.ai.telegram.admin}</th>
                  <th className={thClass}>{t.ai.telegram.linkedAt}</th>
                  <th className={thClass} />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {status.chats.map((chat) => (
                  <tr key={chat.chatId}>
                    <td className={tdClass}>
                      <span className="font-semibold">{chat.name || chat.chatId}</span>
                      {chat.username && <span className="block text-xs text-neutral-500">@{chat.username}</span>}
                    </td>
                    <td className={tdClass}>{chat.userName}</td>
                    <td className={`${tdClass} tabular-nums`}>{formatDateTime(chat.linkedAt)}</td>
                    <td className={`${tdClass} text-right`}>
                      <button
                        type="button"
                        onClick={() => void confirmThen([t.ai.telegram.unlinkTitle, texts.unlinkText, t.ai.telegram.unlink], () => api.telegram.unlink(chat.chatId, slot))}
                        className="btn-icon-danger inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-semibold"
                      >
                        <Unlink size={13} />
                        {t.ai.telegram.unlink}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

/** Bitta bot: token kiritilmagan bo'lsa — @BotFather qadamlari; ulangan bo'lsa — start link, bot holati va chatlar. */
function BotPanel({ slot }: { slot: TelegramBotSlot }) {
  const t = useT()
  const status = useTelegramStatus(slot)
  if (!status.data) {
    return <EmptyState icon={Bot} title={status.error ? errorMessage(status.error) : ' '} />
  }
  if (status.data.bot) return <Connected slot={slot} status={status.data} />
  const texts = botTexts(t, slot)
  return <ConnectCard title={texts.connectTitle} note={texts.newBot} connect={(token) => api.telegram.connect(token, slot)} />
}

/** Sahifadagi botlar: asosiy va ombor — bir xil oynada, HR boti — o'z oynasida (rahbarlar, filiallar). */
type BotTab = TelegramBotSlot | 'hr'

const isBotTab = (value: string | null): value is BotTab => value === 'main' || value === 'stock' || value === 'hr'

/**
 * Telegram botlar — uchta: asosiy (smena hisoboti, AI savollar, FaceID, zaxira), ombor boti (yangi kirim, kam qolgan
 * mahsulotlar; ulanmagan bo'lsa — ular asosiy botga) va HR boti (hamma filial xodimlarining kelib-ketishi, to'lov va
 * ruxsat). Har biri o'z tokeni, start linki (QR bilan, muddatsiz) va chatlari bilan. Direktor linkni ochib "Start"
 * bosadi. Tanlangan bot — `?bot=stock` / `?bot=hr` (sahifa yangilansa ham qoladi).
 */
export default function TelegramPage() {
  const t = useT()
  const [params, setParams] = useSearchParams()
  const param = params.get('bot')
  const tab: BotTab = isBotTab(param) ? param : 'main'
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SegmentedControl<BotTab>
          label={t.ai.tabs.telegram}
          value={tab}
          onChange={(value) => setParams(value === 'main' ? {} : { bot: value }, { replace: true })}
          options={[
            { value: 'main', label: <><Bot size={14} />{t.ai.telegram.bots.main}</> },
            { value: 'stock', label: <><Package size={14} />{t.ai.telegram.bots.stock}</> },
            { value: 'hr', label: <><CalendarCheck size={14} />{t.ai.telegram.bots.hr}</> },
          ]}
        />
        <p className="min-w-0 flex-[1_1_18rem] text-sm text-neutral-500">{t.ai.telegram.botHint[tab]}</p>
      </div>
      {tab === 'hr' ? <HrBotPanel /> : <BotPanel key={tab} slot={tab} />}
    </div>
  )
}
