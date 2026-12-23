import { useEffect, useState } from 'react'

/** Yozib bo'linganidan [delayMs] keyin yangilanadigan qiymat — server qidiruvi har harfda so'rov yubormasin. */
export function useDebounced<T>(value: T, delayMs = 300): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delayMs)
    return () => window.clearTimeout(timer)
  }, [value, delayMs])
  return settled
}
