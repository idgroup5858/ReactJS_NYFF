import { toDataURL } from 'qrcode'
import { useEffect, useState } from 'react'

/** Mijozlar uchun Android ilova (Kotlin_NYFF) — Google Play sahifasi; kioskdagi QR shu manzilga olib boradi. */
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=pr.com.kotlin_nyff'

// bir marta yasaladi — pastki oyna ham, menyu tepasidagi banner ham shu rasmni ishlatadi
let qrOnce: Promise<string> | null = null
// 'H' — o'rtadagi Play belgisi QR ning bir qismini yopsa ham telefon o'qiy oladi
const appQr = () =>
  (qrOnce ??= toDataURL(PLAY_STORE_URL, { margin: 1, width: 480, errorCorrectionLevel: 'H', color: { dark: '#121212', light: '#ffffff' } }))

/** Google Play QR kodi (data URL): `undefined` — yasalmoqda, `null` — yasab bo'lmadi. */
export function useAppQr(): string | null | undefined {
  const [qr, setQr] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    let alive = true
    appQr().then(
      (url) => alive && setQr(url),
      () => alive && setQr(null),
    )
    return () => {
      alive = false
    }
  }, [])
  return qr
}
