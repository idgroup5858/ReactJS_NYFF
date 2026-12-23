/** Til bayrog'i — SVG rasm: Windows'dagi Chrome bayroq emojilarini chizmaydi ("UZ", "RU" harflari chiqadi). */
export default function Flag({ src }: { src: string }) {
  return <img src={src} alt="" draggable={false} className="h-[1.125rem] w-6 shrink-0 rounded-[3px] object-cover ring-1 ring-black/10 select-none" />
}
