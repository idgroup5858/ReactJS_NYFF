import type { LocalizedText } from '@/domain/types'
import type { ForeignLang } from './langs'

/** Tarjimalar tartibi: turk, xitoy, koreys, hind, urdu. */
type Names = readonly [tr: string, zh: string, ko: string, hi: string, ur: string]
type NameIndex = 0 | 1 | 2 | 3 | 4
const INDEX: Record<ForeignLang, NameIndex> = { tr: 0, zh: 1, ko: 2, hi: 3, ur: 4 }

/**
 * Kiosk menyusi lug'ati: kategoriya, taom va tarkib nomlari. Kalit — admin paneldagi O'ZBEKCHA nom (kichik harfda),
 * o'lchamsiz: "Burger 2x", "Gazsiz 0.5 L", "Qora choy (olib ketish)" — o'lcham va belgi o'zi qo'shiladi ([translate]).
 *
 * Yangi taom bu yerda bo'lmasa — inglizcha nomi chiqadi; tarjimasi kerak bo'lsa shu yerga bitta qator qo'shiladi.
 * Brendlar (Cola, Fanta, Pepsi, Lipton, Flash…) ataylab yo'q — o'z nomida qoladi. Go'sht turi menyuda yozilmagan —
 * tarjimada ham taxmin qilinmagan ("go'shtli kotlet"). "Kokteyl" — sutli kokteyl (milkshake), alkogol emas.
 * Turkchada "Shaverma" — "Döner dürüm": turklar uni shunday ataydi.
 */
const NAMES: Record<string, Names> = {
  // ── kategoriyalar ──
  'hot-doglar': ['Hot dog', '热狗', '핫도그', 'हॉट डॉग', 'ہاٹ ڈاگ'],
  'kfc va kartoshka': ['KFC tavuk ve patates', 'KFC 炸鸡和薯条', 'KFC 치킨 & 감자튀김', 'KFC चिकन और फ़्राइज़', 'چکن KFC اور فرائز'],
  ichimliklar: ['İçecekler', '饮料', '음료', 'ड्रिंक्स', 'مشروبات'],
  kofe: ['Kahve', '咖啡', '커피', 'कॉफ़ी', 'کافی'],
  choy: ['Çay', '茶', '차', 'चाय', 'چائے'],
  'moxito va kokteyl': ['Mojito ve milkshake', '莫吉托和奶昔', '모히토 & 셰이크', 'मोहितो और शेक', 'موہیتو اور شیک'],
  desert: ['Tatlılar', '甜点', '디저트', 'डेज़र्ट', 'ڈیزرٹ'],

  // ── burger, hot-dog, shaverma, KFC ──
  burger: ['Burger', '汉堡', '버거', 'बर्गर', 'برگر'],
  'bbq burger': ['Barbekü burger', 'BBQ 汉堡', '바비큐 버거', 'बारबेक्यू बर्गर', 'باربی کیو برگر'],
  'hot dog': ['Hot dog', '热狗', '핫도그', 'हॉट डॉग', 'ہاٹ ڈاگ'],
  'hot dog mini': ['Mini hot dog', '迷你热狗', '미니 핫도그', 'मिनी हॉट डॉग', 'منی ہاٹ ڈاگ'],
  'hot dog kotlet': ['Köfteli hot dog', '肉饼热狗', '고기 패티 핫도그', 'मीट पैटी हॉट डॉग', 'میٹ پیٹی ہاٹ ڈاگ'],
  'hot dog vegan': ['Vejetaryen hot dog', '素食热狗', '채식 핫도그', 'वेज हॉट डॉग', 'سبزی والا ہاٹ ڈاگ'],
  'tovuqli hot dog': ['Tavuklu hot dog', '鸡肉热狗', '치킨 핫도그', 'चिकन हॉट डॉग', 'چکن ہاٹ ڈاگ'],
  shaverma: ['Döner dürüm', '沙威玛', '샤와르마', 'शवरमा', 'شوارما'],
  'shaverma pishloqli': ['Peynirli döner dürüm', '芝士沙威玛', '치즈 샤와르마', 'चीज़ शवरमा', 'چیز شوارما'],
  'shaverma 2x pishloqli': ['Peynirli döner dürüm 2x', '芝士沙威玛 2x', '치즈 샤와르마 2x', 'चीज़ शवरमा 2x', 'چیز شوارما \u20662x\u2069'],
  'shaverma vegan': ['Vejetaryen dürüm', '素食沙威玛', '채식 샤와르마', 'वेज शवरमा', 'سبزی والا شوارما'],
  kfc: ['KFC tavuk kanadı', 'KFC 炸鸡翅', 'KFC 치킨 윙', 'KFC चिकन विंग्स', 'چکن ونگز KFC'],
  'kartoshka fri': ['Patates kızartması', '薯条', '감자튀김', 'फ़्रेंच फ़्राइज़', 'فرنچ فرائز'],
  'kartoshka aydaxo': ['Elma dilim patates', '爱达荷薯角', '아이다호 웨지감자', 'आइडाहो पोटैटो वेजेज़', 'آئیڈاہو پوٹیٹو ویجز'],
  sosiska: ['Sosis', '香肠', '소시지', 'सॉसेज', 'ساسیج'],
  katlet: ['Köfte', '肉饼', '고기 패티', 'मीट पैटी', 'گوشت کی پیٹی'],
  pishloq: ['Peynir', '芝士', '치즈', 'चीज़', 'پنیر'],
  'sous (сырный)': ['Peynir sosu', '芝士酱', '치즈 소스', 'चीज़ सॉस', 'چیز ساس'],
  'sous (чесночный)': ['Sarımsaklı sos', '蒜香酱', '갈릭 소스', 'गार्लिक सॉस', 'گارلک ساس'],
  'sous bbq': ['Barbekü sosu', '烧烤酱', '바비큐 소스', 'बारबेक्यू सॉस', 'باربی کیو ساس'],

  // ── ichimliklar ──
  gazsiz: ['Gazsız su', '无气饮用水', '생수', 'पानी (बिना गैस)', 'پانی (بغیر گیس)'],
  'cola shishali': ['Cola (cam şişe)', 'Cola（玻璃瓶）', 'Cola (유리병)', 'Cola (काँच की बोतल)', 'Cola (شیشے کی بوتل)'],
  'fanta shishali': ['Fanta (cam şişe)', 'Fanta（玻璃瓶）', 'Fanta (유리병)', 'Fanta (काँच की बोतल)', 'Fanta (شیشے کی بوتل)'],
  'quyma kola': ['Bardak kola', '现打可乐', '컵 콜라', 'फ़ाउंटेन कोला', 'فاؤنٹین کولا'],
  'maxi chay': ['Maxi Tea', 'Maxi Tea', 'Maxi Tea', 'Maxi Tea', 'Maxi Tea'],
  'sharbat сок сочная долина': ['Sochnaya Dolina meyve suyu', 'Sochnaya Dolina 果汁', 'Sochnaya Dolina 주스', 'Sochnaya Dolina जूस', 'جوس Sochnaya Dolina'],
  'moxito banka': ['Mojito (kutu)', '莫吉托（罐装）', '모히토 (캔)', 'मोहितो (कैन)', 'موہیتو (کین)'],
  'moxito blue krasa': ['Mojito Blue Krasa', '莫吉托 Blue Krasa', '모히토 Blue Krasa', 'मोहितो Blue Krasa', 'موہیتو Blue Krasa'],
  'moxito classic': ['Klasik mojito', '经典莫吉托', '클래식 모히토', 'क्लासिक मोहितो', 'کلاسک موہیتو'],
  'moxito apelsinli': ['Portakallı mojito', '橙子莫吉托', '오렌지 모히토', 'ऑरेंज मोहितो', 'اورنج موہیتو'],
  'moxito qulupnayli': ['Çilekli mojito', '草莓莫吉托', '딸기 모히토', 'स्ट्रॉबेरी मोहितो', 'اسٹرابیری موہیتو'],
  'kokteyl shokoladli': ['Çikolatalı milkshake', '巧克力奶昔', '초콜릿 셰이크', 'चॉकलेट शेक', 'چاکلیٹ شیک'],
  'kokteyl oreo': ['Oreo milkshake', '奥利奥奶昔', '오레오 셰이크', 'ओरियो शेक', 'اوریو شیک'],
  'kokteyl bananli': ['Muzlu milkshake', '香蕉奶昔', '바나나 셰이크', 'बनाना शेक', 'بنانا شیک'],

  // ── choy ──
  'qora choy': ['Siyah çay', '红茶', '홍차', 'ब्लैक टी', 'بلیک ٹی'],
  "ko'k choy": ['Yeşil çay', '绿茶', '녹차', 'ग्रीन टी', 'گرین ٹی'],
  'limon choy': ['Limonlu çay', '柠檬茶', '레몬차', 'लेमन टी', 'لیمن ٹی'],
  'karkade choyi': ['Hibiskus çayı', '洛神花茶', '히비스커스차', 'हिबिस्कस टी', 'ہبسکس ٹی'],
  'imbir choyi': ['Zencefil çayı', '姜茶', '생강차', 'अदरक की चाय', 'ادرک کی چائے'],
  'mango choyi': ['Mango çayı', '芒果茶', '망고차', 'मैंगो टी', 'مینگو ٹی'],
  'malinali choy': ['Ahududulu çay', '覆盆子茶', '라즈베리차', 'रास्पबेरी टी', 'رسبری ٹی'],
  'mevali choy': ['Meyve çayı', '水果茶', '과일차', 'फ्रूट टी', 'فروٹ ٹی'],
  'rezavor choy': ['Orman meyveli çay', '莓果茶', '베리차', 'बेरी टी', 'بیری ٹی'],
  'sutli choy': ['Sütlü çay', '奶茶', '밀크티', 'दूध वाली चाय', 'دودھ والی چائے'],

  // ── kofe ──
  'kofe caffito 3.1': ["Caffito kahve (3'ü 1 arada)", 'Caffito 三合一咖啡', 'Caffito 커피 (3-in-1)', 'Caffito कॉफ़ी (3-in-1)', 'کافی Caffito (3-in-1)'],
  'kofe nescafe 3.1': ["Nescafe kahve (3'ü 1 arada)", 'Nescafe 三合一咖啡', 'Nescafe 커피 (3-in-1)', 'Nescafe कॉफ़ी (3-in-1)', 'کافی Nescafe (3-in-1)'],
  'kofe magma 3.1': ["Magma kahve (3'ü 1 arada)", 'Magma 三合一咖啡', 'Magma 커피 (3-in-1)', 'Magma कॉफ़ी (3-in-1)', 'کافی Magma (3-in-1)'],
  ekspresso: ['Espresso', '浓缩咖啡', '에스프레소', 'एस्प्रेसो', 'ایسپریسو'],
  kappuchino: ['Cappuccino', '卡布奇诺', '카푸치노', 'कैपुचीनो', 'کیپوچینو'],
  amerikano: ['Americano', '美式咖啡', '아메리카노', 'अमेरिकानो', 'امریکانو'],
  latte: ['Latte', '拿铁', '카페라떼', 'लाते', 'لاٹے'],
  'flat white': ['Flat white', '澳白咖啡', '플랫 화이트', 'फ़्लैट व्हाइट', 'فلیٹ وائٹ'],
  raf: ['Raf kahve', '拉夫咖啡', '라프 커피', 'राफ़ कॉफ़ी', 'راف کافی'],

  // ── desert ──
  'gonkong vafli': ['Hong Kong waffle', '港式鸡蛋仔', '홍콩 와플', 'हांगकांग वॉफ़ल', 'ہانگ کانگ وافل'],
  'vafli desert': ['Waffle tatlısı', '华夫饼甜点', '와플 디저트', 'वॉफ़ल डेज़र्ट', 'وافل ڈیزرٹ'],
  'san-sebastyan': ['San Sebastian cheesecake', '圣塞巴斯蒂安芝士蛋糕', '산세바스티안 치즈케이크', 'सैन सेबेस्टियन चीज़केक', 'سان سیباسٹین چیز کیک'],

  // ── tarkib ──
  'burger noni': ['Burger ekmeği', '汉堡面包', '버거 번', 'बर्गर बन', 'برگر بن'],
  'hot-dog noni': ['Hot dog ekmeği', '热狗面包', '핫도그 번', 'हॉट डॉग बन', 'ہاٹ ڈاگ بن'],
  "go'sht katlet": ['Köfte', '肉饼', '고기 패티', 'मीट पैटी', 'گوشت کی پیٹی'],
  sir: ['Peynir', '芝士', '치즈', 'चीज़', 'پنیر'],
  'sarimsoqlii sous': ['Sarımsaklı sos', '蒜香酱', '갈릭 소스', 'गार्लिक सॉस', 'گارلک ساس'],
  'sarimsoqli sous': ['Sarımsaklı sos', '蒜香酱', '갈릭 소스', 'गार्लिक सॉस', 'گارلک ساس'],
  'salat list': ['Marul', '生菜', '양상추', 'सलाद पत्ता', 'سلاد پتہ'],
  pomidor: ['Domates', '番茄', '토마토', 'टमाटर', 'ٹماٹر'],
  bodring: ['Salatalık', '黄瓜', '오이', 'खीरा', 'کھیرا'],
  'tuzlangan bodring': ['Salatalık turşusu', '酸黄瓜', '오이 피클', 'खीरे का अचार', 'کھیرے کا اچار'],
  karam: ['Lahana', '卷心菜', '양배추', 'पत्ता गोभी', 'بند گوبھی'],
  chimchi: ['Kimchi', '韩式泡菜', '김치', 'किमची', 'کمچی'],
  ketchup: ['Ketçap', '番茄酱', '케첩', 'केचप', 'کیچپ'],
  'mayonez sirni': ['Peynirli mayonez', '芝士蛋黄酱', '치즈 마요네즈', 'चीज़ मेयोनीज़', 'چیز مایونیز'],
  'shaverma xamiri': ['Dürüm lavaşı', '沙威玛面饼', '샤와르마 빵', 'शवरमा रोटी', 'شوارما روٹی'],
  'shaverma sousi': ['Döner sosu', '沙威玛酱', '샤와르마 소스', 'शवरमा सॉस', 'شوارما ساس'],
  'tovuq qanotlari': ['Tavuk kanadı', '鸡翅', '닭 날개', 'चिकन विंग्स', 'چکن ونگز'],
  "tovuq go'shti marinovka": ['Marine edilmiş tavuk', '腌制鸡肉', '양념 닭고기', 'मैरिनेटेड चिकन', 'میرینیٹڈ چکن'],
  'kartoshka free': ['Patates kızartması', '薯条', '감자튀김', 'फ़्रेंच फ़्राइज़', 'فرنچ فرائز'],
  aydaxo: ['Elma dilim patates', '爱达荷薯角', '아이다호 웨지감자', 'आइडाहो पोटैटो वेजेज़', 'آئیڈاہو پوٹیٹو ویجز'],
  limon: ['Limon', '柠檬', '레몬', 'नींबू', 'لیموں'],
  'choy qora tudor': ['Tudor siyah çay', 'Tudor 红茶', 'Tudor 홍차', 'Tudor ब्लैक टी', 'بلیک ٹی Tudor'],
  'choy kok tudor': ['Tudor yeşil çay', 'Tudor 绿茶', 'Tudor 녹차', 'Tudor ग्रीन टी', 'گرین ٹی Tudor'],
  'kofe cafito': ['Caffito kahve', 'Caffito 咖啡', 'Caffito 커피', 'Caffito कॉफ़ी', 'کافی Caffito'],
  'kofe nescafe': ['Nescafe kahve', 'Nescafe 咖啡', 'Nescafe 커피', 'Nescafe कॉफ़ी', 'کافی Nescafe'],
  'kofe stakan 3v1': ['Kahve bardağı', '咖啡杯', '커피 컵', 'कॉफ़ी कप', 'کافی کپ'],
  'gazsiz suv': ['Gazsız su', '无气饮用水', '생수', 'पानी (बिना गैस)', 'پانی (بغیر گیس)'],
  'sharbat сочная долина': ['Sochnaya Dolina meyve suyu', 'Sochnaya Dolina 果汁', 'Sochnaya Dolina 주스', 'Sochnaya Dolina जूस', 'جوس Sochnaya Dolina'],
  'moxito stakan plastmast': ['Plastik bardak', '塑料杯', '플라스틱 컵', 'प्लास्टिक कप', 'پلاسٹک کپ'],
}

/** Nom oxiridagi qavsli belgilar. */
const MARKS: Record<string, Names> = {
  'olib ketish': [' (paket)', '（外带）', ' (포장)', ' (पार्सल)', ' (پارسل)'],
  katta: [' (büyük)', '（大）', ' (대)', ' (बड़ा)', ' (بڑا)'],
}

/** "Cola  0.5 L " → "cola 0.5 l"; o'zbekcha apostroflar (ʻ ’ ‘ `) — bitta ko'rinishda. */
const normalize = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[ʻʼ’‘`´]/g, "'")

const MARK = /^(.+?) ?\(([^()]+)\)$/
const COUNT = /^(.+?) ?\(?([xх])(\d+)\)?$/
const SIZE = /^(.+?) (\d+(?:[.,]\d+)?) ?(x|х|l|л|ml|мл)$/
const UNITS: Record<string, string> = { x: 'x', х: 'x', l: ' L', л: ' L', ml: ' ml', мл: ' ml' }

/** Lug'atdagi tarjima; bo'lmasa oxiridagi belgi / soni / o'lchamini ajratib qidiradi. Topilmasa — `null`. */
function translate(key: string, index: NameIndex): string | null {
  const exact = Object.hasOwn(NAMES, key) ? NAMES[key][index] : null
  if (exact) return exact

  const mark = MARK.exec(key)
  if (mark && Object.hasOwn(MARKS, mark[2])) {
    const base = translate(mark[1], index)
    return base && base + MARKS[mark[2]][index]
  }
  const count = COUNT.exec(key)
  if (count) {
    const base = translate(count[1], index)
    return base && `${base} (x${count[3]})`
  }
  const size = SIZE.exec(key)
  if (size) {
    const base = translate(size[1], index)
    const measure = `${size[2].replace(',', '.')}${UNITS[size[3]]}`
    // urduda o'lcham alohida chapdan o'ngga (LRI…PDI) — aks holda "0.5 L" ekranda "L 0.5" bo'lib chiqadi
    return base && `${base} ${index === INDEX.ur ? `\u2066${measure}\u2069` : measure}`
  }
  return null
}

/** Taom, kategoriya yoki tarkib nomi chet tilida: lug'at → inglizcha nomi → o'zbekchasi. */
export const translateName = (name: LocalizedText, lang: ForeignLang): string => translate(normalize(name.uz), INDEX[lang]) ?? (name.en || name.uz)
