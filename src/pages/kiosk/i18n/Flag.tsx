/** Til bayrog'i — SVG rasm: Windows'dagi Chrome bayroq emojilarini chizmaydi ("UZ", "RU" harflari chiqadi). */
export default function Flag({ src, size = 'md' }: { src: string; size?: 'md' | 'lg' }) {
  return <img src={src} alt="" draggable={false} className={`shrink-0 rounded-[3px] object-cover ring-1 ring-black/10 select-none ${size === 'lg' ? 'h-[1.3125rem] w-7' : 'h-[1.125rem] w-6'}`} />
}
