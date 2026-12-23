import { currentDict, errorMessage } from '@/i18n'
import { copyText } from '@/lib/clipboard'
import { confirmDialog, showToast } from '@/lib/swal'

/** Tasdiqlangandan keyin buyruq; xato — xabar. [question] — sarlavha, matn, tugma. */
export async function confirmThen(question: [string, string, string], action: () => Promise<unknown>): Promise<void> {
  if (!(await confirmDialog(...question))) return
  try {
    await action()
  } catch (error) {
    showToast(errorMessage(error), 'error')
  }
}

export async function copyLink(link: string): Promise<void> {
  try {
    await copyText(link)
    showToast(currentDict().ai.telegram.copied)
  } catch (error) {
    showToast(errorMessage(error), 'error')
  }
}
