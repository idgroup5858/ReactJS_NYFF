/** katta-kichik harf va o' / o‘ / oʻ farqsiz */
const normalize = (text: string) => text.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'")

/** So'rovdagi so'zlarning hammasi [texts] dan bittasida bormi (tartibi muhim emas); bo'sh so'rov — hammasi mos. */
export function matchesWords(query: string, texts: string[]): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  return texts.some((item) => {
    const text = normalize(item)
    return words.every((word) => text.includes(word))
  })
}
