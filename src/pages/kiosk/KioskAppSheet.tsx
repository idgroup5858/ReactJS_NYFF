import { ScanLine, X } from 'lucide-react'
import { useAppQr } from '@/components/kiosk/appQr'
import { BurgerMark, GooglePlayIcon } from '@/components/kiosk/PromoArt'
import { useT } from '@/i18n'
import { assetUrl } from '@/lib/assetUrl'

/**
 * Kiosk bosh sahifasining pastidagi oyna: "Ilovamizni yuklab oling" — Google Play QR kodi bilan. Ko'rinishi ilovaning
 * Play Market rasmlaridek: sariq fon (#fed501), yo'l-yo'l chiziqlar (#f6c500), xira burger (#dfbc03) va o'ngda telefon
 * (`/images/kiosk/app-phone.png` — o'sha rasmlardan kesib olingan, foni shaffof). Yuqori o'ngdagi X — yopadi; bosh sahifa
 * har safar qayta ochilganda (buyurtmadan / kutishdan keyin) oyna yana chiqadi — keyingi mijoz ham ko'radi.
 * Oyna sahifa ustida turadi (`fixed`) va til hamda "Shu yerda / Olib ketaman" tugmalarini yopadi — mijoz X ni bosib,
 * keyin buyurtma beradi. Tik kiosk ekranida (`lg:portrait:`) ekranning ~40% i — katta rasm tagigacha; QR va yozuvlar katta.
 */
export default function KioskAppSheet({ onClose }: { onClose: () => void }) {
  const t = useT()
  // undefined — yasalmoqda, null — yasab bo'lmadi (unda oyna umuman ko'rsatilmaydi)
  const qr = useAppQr()
  if (qr === null) return null

  return (
    <section
      aria-labelledby="kiosk-app-title"
      className="sheet-enter fixed inset-x-0 bottom-0 z-30 flex flex-col justify-center overflow-hidden rounded-t-[2.5rem] bg-[#fed501] text-coal shadow-[0_-24px_60px_-24px_rgba(0,0,0,0.45)] lg:portrait:min-h-[40vh] lg:portrait:rounded-t-[3rem]"
    >
      {/* bezak — Play Market rasmlaridagidek */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 bottom-[30%] h-[13%] bg-[#f6c500]" />
        <div className="absolute inset-x-0 bottom-[10%] h-[9%] bg-[#f6c500]" />
        <BurgerMark className="absolute top-[12%] -left-16 w-[30rem] -rotate-[8deg] text-[#dfbc03]" />
      </div>
      <img
        src={assetUrl('/images/kiosk/app-phone.png')}
        alt=""
        draggable={false}
        className="pointer-events-none absolute right-0 bottom-0 hidden h-[24rem] w-auto drop-shadow-[0_18px_28px_rgba(0,0,0,0.25)] select-none lg:block lg:portrait:h-[32rem]"
      />

      <button
        type="button"
        onClick={onClose}
        aria-label={t.common.close}
        className="absolute top-5 right-5 z-10 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-white text-coal shadow-card transition-transform active:scale-95"
      >
        <X size={28} strokeWidth={2.5} />
      </button>

      {/* tepada sarlavha va matn, pastda: QR + "kamerani qarating" + Google Play; o'ngda telefon rasmi */}
      <div className="relative px-6 pt-8 pb-9 sm:px-10 lg:portrait:py-14">
        <h2
          id="kiosk-app-title"
          className="pr-16 text-3xl leading-[1.05] font-black tracking-tight sm:text-4xl xl:text-5xl lg:portrait:text-6xl"
        >
          {t.kiosk.appTitle}
          <br />
          {t.kiosk.appAccent}
        </h2>
        <p className="mt-3 max-w-xl text-base text-coal/75 sm:text-lg lg:portrait:mt-4 lg:portrait:max-w-2xl lg:portrait:text-2xl">
          {t.kiosk.appText}
        </p>

        <div className="mt-6 flex items-center gap-6 sm:gap-8 lg:portrait:mt-10">
          <div className="shrink-0 rounded-3xl bg-white p-3 shadow-card lg:portrait:p-4">
            <div className="relative h-40 w-40 sm:h-52 sm:w-52 lg:portrait:h-[21rem] lg:portrait:w-[21rem]">
              {qr && <img src={qr} alt="" draggable={false} className="h-full w-full select-none" />}
              <span className="absolute top-1/2 left-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl bg-white shadow-[0_0_0_3px_#fff] lg:portrait:h-20 lg:portrait:w-20 lg:portrait:rounded-3xl">
                <GooglePlayIcon className="h-8 w-8 lg:portrait:h-13 lg:portrait:w-13" />
              </span>
            </div>
          </div>

          <div className="min-w-0 space-y-5 lg:portrait:max-w-[20rem] lg:portrait:space-y-7">
            <p className="flex items-center gap-2.5 text-base leading-snug font-bold sm:text-lg lg:portrait:gap-3 lg:portrait:text-2xl">
              <ScanLine className="h-6 w-6 shrink-0 lg:portrait:h-9 lg:portrait:w-9" />
              {t.kiosk.appScan}
            </p>
            {/* "Google Play" belgisi — bosilmaydi: kioskda havola ochilsa mijoz kiosk ekranidan chiqib ketadi, faqat QR */}
            <div className="inline-flex items-center gap-3 rounded-2xl bg-coal py-2.5 pr-5 pl-3.5 text-white shadow-card lg:portrait:gap-4 lg:portrait:rounded-3xl lg:portrait:py-3.5 lg:portrait:pr-7 lg:portrait:pl-5">
              <GooglePlayIcon className="h-8 w-8 shrink-0 lg:portrait:h-11 lg:portrait:w-11" />
              <span className="leading-none">
                <span className="block text-[11px] font-semibold tracking-wide text-white/75 uppercase lg:portrait:text-sm">
                  {t.kiosk.appStoreLine}
                </span>
                <span className="mt-1 block text-xl font-bold lg:portrait:text-3xl">Google Play</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
