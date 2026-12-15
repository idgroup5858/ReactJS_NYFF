import { ScanLine } from 'lucide-react'
import { useT } from '@/i18n'
import { useAppQr } from './appQr'
import { BurgerMark, GooglePlayIcon } from './PromoArt'

/**
 * Kiosk reklamasining standart banneri (admin rasm qo'ymagan bo'lsa): "Ilovamizni yuklab oling!" — Google Play QR kodi
 * bilan, bosh sahifadagi pastki oyna uslubida (sariq fon, yo'l-yo'l chiziqlar, xira burger). O'lchamlar banner
 * balandligiga nisbatan (`cqh`) — kioskda ham, admin oldindan ko'rishida ham bir xil ko'rinadi.
 */
export default function AppPromoBanner() {
  const t = useT()
  const qr = useAppQr()
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#fed501] text-coal [container-type:size]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 bottom-[24%] h-[13%] bg-[#f6c500]" />
        <div className="absolute inset-x-0 bottom-[6%] h-[8%] bg-[#f6c500]" />
        <BurgerMark className="absolute top-[-8%] right-[-6cqh] h-[125%] w-auto -rotate-[8deg] text-[#dfbc03]" />
      </div>

      <div className="relative mx-auto flex h-full max-w-[250cqh] items-center justify-between gap-[8cqh] px-[8cqh]">
        <div className="min-w-0">
          <p className="text-[length:12cqh] leading-[1.05] font-black tracking-tight">{t.kiosk.adAppTitle}</p>
          <p className="mt-[3cqh] max-w-[125cqh] text-[length:5.2cqh] leading-snug text-coal/75">{t.kiosk.adAppText}</p>
          <div className="mt-[6cqh] flex flex-wrap items-center gap-x-[5cqh] gap-y-[3cqh]">
            {/* bosilmaydi — kioskda havola ochilsa mijoz kiosk ekranidan chiqib ketadi, faqat QR */}
            <span className="inline-flex items-center gap-[2.5cqh] rounded-[5cqh] bg-coal py-[2.2cqh] pr-[5cqh] pl-[3.5cqh] text-white shadow-card">
              <GooglePlayIcon className="h-[9cqh] w-[9cqh] shrink-0" />
              <span className="leading-none">
                <span className="block text-[length:3cqh] font-semibold tracking-wide text-white/75 uppercase">{t.kiosk.appStoreLine}</span>
                <span className="mt-[0.8cqh] block text-[length:6.5cqh] font-bold">Google Play</span>
              </span>
            </span>
            <span className="flex max-w-[62cqh] items-center gap-[2cqh] text-[length:4.6cqh] leading-snug font-bold">
              <ScanLine className="h-[7cqh] w-[7cqh] shrink-0" />
              {t.kiosk.appScan}
            </span>
          </div>
        </div>

        {qr !== null && (
          <div className="shrink-0 rounded-[6cqh] bg-white p-[2.5cqh] shadow-card">
            <div className="relative h-[68cqh] w-[68cqh]">
              {qr && <img src={qr} alt="" draggable={false} className="h-full w-full select-none" />}
              <span className="absolute top-1/2 left-1/2 flex h-[15cqh] w-[15cqh] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[4.5cqh] bg-white shadow-[0_0_0_3px_#fff]">
                <GooglePlayIcon className="h-[10cqh] w-[10cqh]" />
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
