import { Bot, Copy, QrCode, RefreshCw, Send, Unlink, Users } from 'lucide-react'
import { useState } from 'react'
import { api } from '@/api'
import { useHrBotStatus } from '@/api/queries'
import { Card, CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Field from '@/components/ui/Field'
import Modal from '@/components/ui/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { tdClass, thClass } from '@/components/ui/styles'
import type { HrBotBranch, HrBotEventMode, HrBotStatus } from '@/domain/types'
import { errorMessage, useT } from '@/i18n'
import type { Dict } from '@/i18n/uz'
import { agoText, isFresh } from '@/lib/ago'
import { formatDateTime } from '@/lib/format'
import { showToast } from '@/lib/swal'
import { useNow } from '@/lib/useNow'
import { confirmThen, copyLink } from './telegramActions'
import { BotCard, ConnectCard, LinkBox } from './telegramParts'

/** «Start» bosgan rahbar shu oraliqda ro'yxatda o'zi chiqadi. */
const REFETCH_MS = 5_000

/** Filial umumiy bot orqali xabar yuboryaptimi: ulanmagan, dasturi eski, aloqa yo'q yoki ishlayapti. */
function branchState(branch: HrBotBranch, now: Date, t: Dict): { text: string; hint?: string; tone: string } {
  const texts = t.ai.telegram.hr
  if (!branch.hrSeenAt) return { text: texts.never, hint: texts.neverHint, tone: 'text-neutral-500' }
  if (!isFresh(branch.hrSeenAt, now)) return { text: texts.offline(agoText(branch.hrSeenAt, now, t)), hint: texts.offlineHint, tone: 'text-amber-700' }
  if (!branch.botSeenAt) return { text: texts.update, hint: texts.updateHint, tone: 'text-amber-700' }
  return { text: texts.ready, tone: 'text-emerald-700' }
}

/** Xabarlar sozlamasi: tili va kelib-ketish xabari qanchalik tez-tez. */
function Settings({ status }: { status: HrBotStatus }) {
  const t = useT()
  const texts = t.ai.telegram.hr
  const [saving, setSaving] = useState(false)

  const save = async (input: Parameters<typeof api.hrBot.saveSettings>[0]) => {
    if (saving) return
    setSaving(true)
    try {
      await api.hrBot.saveSettings(input)
      showToast(t.common.saved)
    } catch (error) {
      showToast(errorMessage(error), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader title={texts.settingsTitle} />
      <div className="space-y-4 p-4">
        <Field label={texts.eventMode} hint={texts.eventModeHint[status.eventMode]}>
          <SegmentedControl<HrBotEventMode>
            label={texts.eventMode}
            value={status.eventMode}
            onChange={(eventMode) => void save({ eventMode })}
            options={[
              { value: 'all', label: texts.eventModes.all },
              { value: 'first', label: texts.eventModes.first },
            ]}
          />
        </Field>
        <Field label={texts.language}>
          <SegmentedControl<HrBotStatus['language']>
            label={texts.language}
            value={status.language}
            onChange={(language) => void save({ language })}
            options={[
              { value: 'uz', label: texts.languages.uz },
              { value: 'ru', label: texts.languages.ru },
            ]}
          />
        </Field>
      </div>
    </Card>
  )
}

/** Filiallar: umumiy bot bilan ishlayaptimi va faqat shu filial xabarlari uchun rahbar linki. */
function Branches({ branches }: { branches: HrBotBranch[] }) {
  const t = useT()
  const texts = t.ai.telegram.hr
  const now = useNow(30_000)
  const [qrId, setQrId] = useState<string | null>(null)
  const opened = branches.find((branch) => branch.id === qrId)
  const button = 'btn-ghost inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-semibold'

  return (
    <Card>
      <CardHeader title={texts.branchesTitle} hint={texts.branchesHint} />
      <ul className="divide-y divide-neutral-100">
        {branches.map((branch) => {
          const state = branchState(branch, now, t)
          const { link } = branch
          return (
            <li key={branch.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-[1_1_12rem]">
                <p className="font-semibold text-neutral-900">{branch.name}</p>
                <p className={`text-xs font-semibold ${state.tone}`}>{state.text}</p>
                {state.hint && <p className="text-xs text-neutral-500">{state.hint}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {link ? (
                  <>
                    <button type="button" onClick={() => void copyLink(link)} className={button}>
                      <Copy size={13} />
                      {t.ai.telegram.copy}
                    </button>
                    <button type="button" onClick={() => setQrId(branch.id)} className={button}>
                      <QrCode size={13} />
                      {texts.qr}
                    </button>
                  </>
                ) : (
                  <CreateLink branchId={branch.id} className={button} />
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {opened?.link && (
        <Modal title={texts.qrTitle(opened.name)} onClose={() => setQrId(null)} size="wide">
          <LinkBox link={opened.link} hint={texts.branchesHint} renewText={texts.regenerateText} onRenew={() => api.hrBot.renewLink(opened.id)} />
        </Modal>
      )}
    </Card>
  )
}

/** Link hali yaratilmagan bo'lsa — birinchi marta olish. */
function CreateLink({ branchId, className }: { branchId?: string; className: string }) {
  const t = useT()
  const [creating, setCreating] = useState(false)
  const create = async () => {
    setCreating(true)
    try {
      await api.hrBot.renewLink(branchId)
    } catch (error) {
      showToast(errorMessage(error), 'error')
    } finally {
      setCreating(false)
    }
  }
  return (
    <button type="button" onClick={() => void create()} disabled={creating} className={className}>
      <RefreshCw size={13} />
      {t.ai.telegram.hr.createLink}
    </button>
  )
}

/** Ulangan rahbarlar: ismi, qaysi filial xabarlari, qachon ulangani; uzish. */
function Managers({ status }: { status: HrBotStatus }) {
  const t = useT()
  const texts = t.ai.telegram.hr
  const branchName = (id: string | null) => (id === null ? t.hr.allBranches : (status.branches.find((branch) => branch.id === id)?.name ?? '—'))
  return (
    <Card>
      <CardHeader title={texts.managersTitle} hint={texts.staffNote} />
      {status.managers.length === 0 ? (
        <div className="p-4">
          <EmptyState icon={Users} title={texts.managersEmpty} message={texts.managersEmptyHint} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-200">
              <tr>
                <th className={thClass}>{texts.manager}</th>
                <th className={thClass}>{texts.scope}</th>
                <th className={thClass}>{t.ai.telegram.linkedAt}</th>
                <th className={thClass} />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {status.managers.map((manager) => (
                <tr key={manager.id}>
                  <td className={tdClass}>
                    <span className="font-semibold">{manager.name || manager.chatId}</span>
                    {manager.username && <span className="block text-xs text-neutral-500">@{manager.username}</span>}
                  </td>
                  <td className={tdClass}>{branchName(manager.branchId)}</td>
                  <td className={`${tdClass} tabular-nums`}>{formatDateTime(manager.linkedAt)}</td>
                  <td className={`${tdClass} text-right`}>
                    <button
                      type="button"
                      onClick={() =>
                        void confirmThen([texts.removeTitle, texts.removeText(manager.name || manager.chatId), t.ai.telegram.unlink], () => api.hrBot.removeManager(manager.id))
                      }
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
  )
}

function Connected({ status }: { status: HrBotStatus }) {
  const t = useT()
  const texts = t.ai.telegram.hr
  const [testing, setTesting] = useState(false)

  const test = async () => {
    if (testing) return
    if (status.managers.length === 0) {
      showToast(texts.testNobody, 'info')
      return
    }
    setTesting(true)
    try {
      const { sent } = await api.hrBot.test()
      showToast(sent > 0 ? texts.testSent(sent) : texts.testFailed, sent > 0 ? 'success' : 'error')
    } catch (error) {
      showToast(errorMessage(error), 'error')
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="space-y-5">
          <Card>
            <CardHeader title={texts.linkTitle} hint={texts.linkSub} />
            <div className="p-4">
              {status.link ? (
                <LinkBox link={status.link} hint={texts.linkHint} renewText={texts.regenerateText} onRenew={() => api.hrBot.renewLink()} />
              ) : (
                <CreateLink className="btn-primary flex h-9 items-center gap-2 rounded px-4 text-sm font-bold" />
              )}
            </div>
          </Card>
          <Managers status={status} />
        </div>
        <div className="space-y-5">
          <BotCard
            title={t.ai.telegram.bots.hr}
            bot={status.bot!}
            running={status.running}
            connect={(token) => api.hrBot.connect(token)}
            replaceHint={texts.replaceHint}
            disconnectText={texts.disconnectText}
            disconnect={() => api.hrBot.disconnect()}
            actions={
              <button type="button" onClick={() => void test()} disabled={testing} className="btn-ghost flex h-9 items-center gap-2 rounded px-3 text-xs font-semibold">
                <Send size={14} />
                {texts.test}
              </button>
            }
          />
          <Settings status={status} />
          <Branches branches={status.branches} />
        </div>
      </div>
    </div>
  )
}

/**
 * HR boti: hamma filial uchun bitta bot — xodimlar kelib-ketishi, to'lov va ruxsat xabarlari. Rahbar umumiy link bilan
 * (hamma filial) yoki filial linki bilan (faqat o'sha filial) ulanadi. Xabarni filialdagi «NYFF HR» yuboradi — har
 * filialning holati ko'rinib turadi.
 */
export default function HrBotPanel() {
  const t = useT()
  const status = useHrBotStatus({ refetchMs: REFETCH_MS })
  if (!status.data) return <EmptyState icon={Bot} title={status.error ? errorMessage(status.error) : ' '} />
  if (status.data.bot) return <Connected status={status.data} />
  return <ConnectCard title={t.ai.telegram.hr.connectTitle} note={t.ai.telegram.hr.newBot} connect={(token) => api.hrBot.connect(token)} />
}
