import type {
  AiChatStart,
  AiExchange,
  Branch,
  Category,
  CustomerOrder,
  DateKey,
  DeliveryRoute,
  Expense,
  FaceIdRequest,
  ExpenseKind,
  HrBotEventMode,
  HrBotStatus,
  HrEventRow,
  HrLeave,
  HrPayment,
  HrPenalty,
  HrPlan,
  HrStaff,
  ID,
  ImageFile,
  ImageFolder,
  KioskAds,
  Ingredient,
  IngredientGroup,
  IngredientUsage,
  LatLng,
  LocalizedText,
  Order,
  OrderType,
  Page,
  PaymentMethod,
  PaymentSplit,
  Product,
  Production,
  ProductionItem,
  Purchase,
  RecipeLine,
  Role,
  ShiftWithSummary,
  StockItem,
  StockReset,
  StockUnit,
  TelegramBotSlot,
  TelegramStatus,
  Transfer,
  TvOrder,
  User,
  Warehouse,
  WorkHours,
  YieldNorm,
} from '@/domain/types'
import type { ScreenKind } from '@/store/screenCodes'
import { http } from './http'
import { telegramPath } from './queries'
import { invalidate } from './query'

/**
 * Ilovaning buyruqlari — backend REST (`API.md`). Komponentlar serverga faqat shu funksiyalar orqali yozadi; o'qish —
 * `queries.ts` dagi hook'lar. Kim bajarayotgani (kassir, admin, ta'minotchi) tokendan olinadi — id'lar yuborilmaydi.
 * Har buyruqdan keyin unga bog'liq ro'yxatlar qaytadan yuklanadi (`invalidate`).
 */

export interface OrderLineInput {
  productId: ID
  qty: number
}

export interface NewOrderInput {
  /** kassa bergan id (`ord_` + 16 hex): javob kelmay qolsa shu id bilan qayta yuborilgani ikki marta yozilmaydi */
  id?: ID
  type: OrderType
  items: OrderLineInput[]
  note?: string
  payment: PaymentMethod
  /** aralash to'lov (kamida 2 tur, yig'indisi = buyurtma summasi) */
  split?: PaymentSplit
}

export interface KioskOrderInput {
  /** kiosk ochilgan filial (`/kiosk/:branchId`) */
  branchId: ID
  type: 'dine_in' | 'takeaway'
  items: OrderLineInput[]
  note?: string
  /** `null` — "kassada to'layman" (buyurtma kassirni kutadi) */
  payment: 'card' | 'click' | null
}

export interface IngredientGroupInput {
  id?: ID
  /** o'zbekchasi majburiy (`name_required`) */
  name: LocalizedText
  /** ikonka manzili; bo'sh satr — ikonkasiz */
  icon: string
  /** `false` — kioskdagi taom tarkibida ko'rinmaydi */
  inComposition: boolean
}

export interface IngredientInput {
  id?: ID
  name: LocalizedText
  /** mavjud guruh id'si — aks holda `invalid_input` */
  group: ID
  /**
   * tahrirda boshqa birlik — faqat admin (`forbidden`); qoldiq, retsept va hujjatlardagi sonlar o'zgarmaydi. kg / l ↔
   * dona: narx yuborilmasa bo'shaydi, tasdiq kutayotgan eski kirimda bo'lsa — `pending_purchase`
   */
  unit: StockUnit
  /**
   * 1 birlik (qadoq bo'lsa — 1 dona) narxi (admin va ta'minotchi); berilmasa — o'zgarmaydi (qadoq hajmi o'zgarsa server yangi
   * birlikka qayta hisoblaydi), `null` — narxsiz
   */
  lastPrice?: number | null
  /** qadoq hajmi asosiy birlikda (600 — 1 dona = 600 g), butun 1…1 000 000; `null` — qadoqsiz */
  packSize: number | null
  /** sarf materiali — yangi partiya kelganda eski qoldiq "Sarflandi"; berilmasa — o'zgarmaydi */
  consumable?: boolean
  /**
   * norma (faqat admin — boshqa qiymat yuborgan ta'minotchi `forbidden`): kirimda chiqqanlari omborga qo'shiladi;
   * berilmasa — o'zgarmaydi, `null` — normasiz. Chiqqanlar shu mahsulot bilan bir o'lchamda, o'z normasi yo'q
   */
  yieldNorm?: YieldNorm | null
  /** pishganda chiqishi — 1000 g dan necha g, butun 1…10 000 (faqat admin, kg / l); berilmasa — o'zgarmaydi */
  cookYield?: number | null
  active: boolean
}

export interface UserInput {
  id?: ID
  name: string
  surname: string
  role: Role
  /** kassir va oshpaz yordamchisi — kamida bitta filial (server: `branch_required`); boshqa rollarda `[]` */
  branchIds: ID[]
  /**
   * kassir (FaceID): filial id → tabel raqami (o'sha filial HR'idagi / terminaldagi raqam, butun son); bo'sh filial —
   * raqamsiz. Server: band — `employee_no_taken`, noto'g'ri — `invalid_employee_no`
   */
  employeeNos?: Record<ID, number>
  /** kassir, oshpaz yordamchisi, ta'minotchi: yangi xodimda majburiy; tahrirda bo'sh — eski PIN qoladi */
  pin?: string
  /** admin va kuryer: kirish emaili va paroli (tahrirda bo'sh parol — eskisi qoladi) */
  email?: string
  password?: string
  active: boolean
}

export interface BranchInput {
  id?: ID
  name: string
  address: string
  phone: string
  active: boolean
  /** berilmasa — o'zgarmaydi; `null` — 24/7 */
  workHours?: WorkHours | null
}

export interface DeliveryInput {
  location: LatLng | null
  zone: LatLng[]
  fee: number
  fallbackBranchId: ID | null
  onlineEnabled: boolean
}

export interface CategoryInput {
  id?: ID
  name: LocalizedText
  image: string
  icon: string
  active: boolean
}

export interface ProductInput {
  id?: ID
  categoryId: ID
  name: LocalizedText
  image: string
  recipe: RecipeLine[]
  /** barcha filiallarda bir xil narx, butun son > 0 */
  price: number
  /** taom vaqtincha sotilmaydigan filiallar */
  unavailableBranchIds: ID[]
  active: boolean
  /** `false` — oshxona chekiga chiqmaydi (tayyor ichimlik) */
  kitchen: boolean
  /** `true` — truck chekiga chiqadi */
  truck: boolean
  /** `true` — faqat zalda beriladi (choynakdagi choy) */
  dineInOnly: boolean
}

export interface DocumentLine {
  ingredientId: ID
  /** ombor birligida (kg / l / dona); qadoq hajmi berilgan mahsulotda — donada */
  qty: number
}

export interface PurchaseLine extends DocumentLine {
  /** 1 birlik (qadoqli — 1 dona) narxi, so'm — mahsulotning "oxirgi narxi" shunga yangilanadi */
  price: number
}

export interface NewExpenseInput {
  branchId: ID
  kind: ExpenseKind
  /** faqat `kind: 'ingredient'` da (majburiy) */
  ingredientId?: ID
  amount: number
  date: DateKey
  note?: string
}

/** Xodimning haq shartlari — faqat yuborilgan maydon o'zgaradi. */
export type HrTermsInput = Partial<Pick<HrStaff, 'salary' | 'overtimeRate' | 'overtimeType' | 'planId' | 'penaltyEnabled'>> & {
  /**
   * qaysi kundan (kelgusi kun — `invalid_period`): oldingi kunlar avvalgi shartda qoladi, keyingilarida faqat yuborilgan
   * maydon almashadi; `null` — hamma kunlarga; berilmasa — faqat hozirgi shart tuzatiladi
   */
  from?: DateKey | null
}

/** Qo'lda yoziladigan o'tish: `time` — "HH:MM"; kelgusi vaqt — `invalid_period`. */
export type HrEventInput = Pick<HrEventRow, 'date' | 'time' | 'status'>

export type HrPlanInput = Omit<HrPlan, 'id' | 'staffCount'> & { id?: ID }

export type HrPenaltyInput = Omit<HrPenalty, 'id'> & { id?: ID }

/** Ruxsat muddati: kunlar (`dateFrom`–`dateTo`) yoki bir kundagi soatlar (`date`, `timeFrom`–`timeTo`). */
export type HrLeavePeriod = Pick<HrLeave, 'type' | 'dateFrom' | 'dateTo' | 'date' | 'timeFrom' | 'timeTo' | 'comment'>

/** Kimga: bitta xodim yoki hamma ([branchId] berilsa — shu filialdagilar). */
export type HrLeaveTarget = { staffId: ID } | { allStaff: true; branchId?: ID }

export type HrPaymentInput = Pick<HrPayment, 'type' | 'amount' | 'method' | 'comment' | 'date' | 'time'>

/** Buyruqdan keyin bog'liq ro'yxatlarni yangilab, natijani qaytaradi. */
async function then<T>(promise: Promise<T>, ...prefixes: string[]): Promise<T> {
  const result = await promise
  invalidate(...prefixes)
  return result
}

/** Buyurtma o'zgarsa — ro'yxatlar, TV, smena tushumi, qoldiq va hisobotlar. */
const ORDER_KEYS = ['orders:', 'tv:', 'shift:', 'shifts', 'stock', 'movements', 'reports']

/** Reja, jarima, ruxsat yoki haq o'zgarsa — davomat holati va hisoblangan oylik hamma joyda yangilanadi. */
const HR_CALC_KEYS = ['hr:today', 'hr:month', 'hr:attendance:', 'hr:pay:']
/** To'lov davomatga ta'sir qilmaydi — faqat berilgan va qolgan pul. */
const HR_MONEY_KEYS = ['hr:month', 'hr:pay:']
/** Filial yoki uning HR kaliti o'zgarsa — HR aloqasi va HR boti filiallari ro'yxati. */
const HR_BRANCH_KEYS = ['hr:branches', 'telegram:hr']

export const api = {
  orders: {
    create: (input: NewOrderInput) => then(http.post<Order>('/orders', input), ...ORDER_KEYS),
    /** kiosk — PINsiz, filial kiosk kodi bilan (noto'g'ri / yangilangan — `wrong_kiosk_code`), filial so'rovda */
    createKiosk: (input: KioskOrderInput, kioskCode: string) =>
      http.post<CustomerOrder>('/kiosk/orders', input, { token: null, kioskCode }),
    /** kiosk buyurtmasining pulini olish / mobil buyurtmani qabul qilish (mobilda to'lov — mijoz tanlagani) */
    confirm: (orderId: ID, payment?: PaymentMethod, split?: PaymentSplit) =>
      then(http.post<Order>(`/orders/${orderId}/confirm`, { payment, split }), ...ORDER_KEYS),
    ready: (orderId: ID) => then(http.post<Order>(`/orders/${orderId}/ready`), ...ORDER_KEYS),
    reopen: (orderId: ID) => then(http.post<Order>(`/orders/${orderId}/reopen`), ...ORDER_KEYS),
    cancel: (orderId: ID) => then(http.post<Order>(`/orders/${orderId}/cancel`), ...ORDER_KEYS),
    /** dostavkani kuryerdan olish ("Yetkazib bo'lmadi" bilan qaytgan va h.k.) — yana kuryerlarning "Yangi" ro'yxatiga */
    releaseCourier: (orderId: ID) => then(http.post<Order>(`/orders/${orderId}/release-courier`), 'orders:'),
  },
  shifts: {
    /** admin: kassir yopmay ketgan smenani yopish */
    close: (shiftId: ID) => then(http.post<ShiftWithSummary>(`/shifts/${shiftId}/close`), 'shift:', 'shifts', 'branches'),
  },
  /**
   * FaceID: kassir terminaldan o'tolmadi — admindan Telegram orqali ruxsat (10 daqiqa). Bot ulanmagan —
   * `faceid_request_unavailable`. Javob kutilayotgan so'rov bo'lsa — o'sha qaytadi.
   */
  faceId: {
    /** kirish / blok ekranidan — PIN bilan (kassir hali kirmagan) */
    requestByPin: (userId: ID, pin: string, branchId: ID) =>
      http.post<FaceIdRequest>('/auth/faceid-request', { userId, pin, branchId }, { token: null }),
    /** ochiq kassadan — "Smenani topshirish" uchun */
    requestForShift: () => http.post<FaceIdRequest>('/shifts/current/faceid-request'),
    /** admin javobini kutish */
    status: (id: ID) => http.get<FaceIdRequest>(`/auth/faceid-request/${id}`, undefined, { token: null }),
  },
  purchases: {
    /** darhol omborga qo'shiladi (tasdiqlash yo'q), oxirgi narxlar yangilanadi */
    create: (input: { warehouseId: ID; items: PurchaseLine[]; note?: string }) =>
      then(http.post<Purchase>('/purchases', input), 'purchases', 'ingredients', 'stock', 'movements', 'reports'),
    /** faqat eski (tasdiq kutayotgan) kirim */
    approve: (purchaseId: ID, prices: Record<ID, number>) =>
      then(http.post<Purchase>(`/purchases/${purchaseId}/approve`, { prices }), 'purchases', 'ingredients', 'stock', 'movements', 'reports'),
    reject: (purchaseId: ID) => then(http.post<Purchase>(`/purchases/${purchaseId}/reject`), 'purchases', 'reports'),
  },
  transfers: {
    create: (input: { fromWarehouseId: ID; toWarehouseId: ID; items: DocumentLine[]; note?: string }) =>
      then(http.post<Transfer>('/transfers', input), 'transfers', 'stock', 'movements', 'reports'),
  },
  productions: {
    /**
     * Tayyorlash — doim markaziy omborda: sarflanganlar ([items]) ayriladi, tayyor mahsulot ([ingredientId], [qty])
     * qo'shiladi; miqdorlar qadoqsiz (kg / l / dona). Tayyor mahsulotning oxirgi narxi tannarxdan yangilanadi.
     * [packed] — "chelak bilan": [qty] va qadoqli kg / l sarflangan — qadoqda, 1 chelak og'irligini server hisoblaydi.
     */
    create: (input: { ingredientId: ID; qty: number; items: ProductionItem[]; note?: string; packed?: boolean }) =>
      then(http.post<Production>('/productions', input), 'productions', 'ingredients', 'stock', 'movements'),
    /** shu mahsulotning oxirgi tayyorlashi — formadagi "sarflandi" ro'yxatini oldindan to'ldirish uchun */
    last: async (ingredientId: ID): Promise<Production | null> =>
      (await http.get<Page<Production>>('/productions', { ingredientId, limit: 1 })).items[0] ?? null,
  },
  /** Ombor guruhlari — faqat admin (ta'minotchiga server `forbidden`). Kioskdagi taom tarkibi ham o'zgaradi (`menu:`). */
  ingredientGroups: {
    save: ({ id, ...input }: IngredientGroupInput) =>
      then(
        id ? http.patch<IngredientGroup>(`/ingredient-groups/${id}`, input) : http.post<IngredientGroup>('/ingredient-groups', input),
        'ingredient-groups',
        'menu:',
      ),
    /** ichidagi mahsulotlar "Boshqa" ga o'tadi; "Boshqa" ning o'zi — `invalid_input` */
    remove: (id: ID) => then(http.delete<void>(`/ingredient-groups/${id}`), 'ingredient-groups', 'ingredients', 'menu:'),
    move: (id: ID, direction: -1 | 1) => then(http.post<void>(`/ingredient-groups/${id}/move`, { direction }), 'ingredient-groups'),
  },
  ingredients: {
    save: ({ id, ...input }: IngredientInput) =>
      then(
        id ? http.patch<Ingredient>(`/ingredients/${id}`, input) : http.post<Ingredient>('/ingredients', input),
        'ingredients',
        'menu:',
        // "Sarf materiali" — "kam qoldi" ro'yxati va bosh sahifa soni o'zgaradi
        'stock',
        'reports',
      ),
    /** retseptda, kirimda, ko'chirishda, harakatda yo'q mahsulot — qoldiq yozuvlari bilan (aks holda `in_use`) */
    remove: (id: ID) => then(http.delete<void>(`/ingredients/${id}`), 'ingredients', 'stock', 'reports'),
    /** admin: guruh ichida bir pog'ona yuqoriga (-1) yoki pastga (+1); chetda bo'lsa o'zgarmaydi */
    move: (id: ID, direction: -1 | 1) => then(http.post<void>(`/ingredients/${id}/move`, { direction }), 'ingredients'),
    /** admin, birlikni o'zgartirishdan oldin: retseptlari bor taomlar, qoldiq / chegara, hujjatlar soni (har safar yangi) */
    usage: (id: ID) => http.get<IngredientUsage>(`/ingredients/${id}/usage`),
    /** ogohlantirish chegarasi — asosiy birlikda (g / ml / dona) */
    setMinQty: (warehouseId: ID, ingredientId: ID, minQty: number) =>
      then(http.put<StockItem>(`/stock/${warehouseId}/${ingredientId}/min-qty`, { minQty }), 'stock', 'reports'),
  },
  stock: {
    /**
     * admin: qoldiqni 0 ga tushirish — [ingredientId] berilsa bitta mahsulot, aks holda butun ombor (minus ham, plus
     * ham); tarixda "Tuzatish №N". Hammasi allaqachon 0 — `count` 0, hech narsa yozilmaydi.
     */
    reset: (warehouseId: ID, ingredientId?: ID) =>
      then(
        http.post<StockReset>(ingredientId ? `/stock/${warehouseId}/${ingredientId}/reset` : `/stock/${warehouseId}/reset`),
        'stock',
        'movements',
        'reports',
      ),
    /**
     * admin va ta'minotchi: qoldiqni qo'lda yozish — [qty] yangi qoldiq, asosiy birlikda (g / ml / dona), butun ≥ 0;
     * farqi tarixda "Tuzatish №N". Hozirgisi bilan bir xil — `count` 0, hech narsa yozilmaydi.
     */
    setQty: (warehouseId: ID, ingredientId: ID, qty: number) =>
      then(http.put<StockReset>(`/stock/${warehouseId}/${ingredientId}/qty`, { qty }), 'stock', 'movements', 'reports'),
  },
  users: {
    changeOwnPin: (oldPin: string, newPin: string) => http.put<void>('/auth/pin', { oldPin, newPin }),
    save: ({ id, ...input }: UserInput) =>
      then(id ? http.patch<User>(`/users/${id}`, input) : http.post<User>('/users', input), 'users', 'staff:'),
    /** faqat hech qayerda izi yo'q xodim (aks holda `in_use` — bloklash kerak) */
    remove: (id: ID) => then(http.delete<void>(`/users/${id}`), 'users', 'staff:'),
  },
  branches: {
    save: ({ id, ...input }: BranchInput) =>
      then(id ? http.patch<Branch>(`/branches/${id}`, input) : http.post<Branch>('/branches', input), 'branches', 'warehouses', 'menu:', ...HR_BRANCH_KEYS),
    /** faqat ishlatilmagan filial — ombori ham o'chadi (aks holda `in_use`) */
    remove: (id: ID) => then(http.delete<void>(`/branches/${id}`), 'branches', 'warehouses', 'stock', 'products', 'menu:', ...HR_BRANCH_KEYS),
    saveDelivery: (branchId: ID, input: DeliveryInput) =>
      then(http.put<Branch>(`/branches/${branchId}/delivery`, input), 'branches'),
    setOnline: (branchId: ID, enabled: boolean) =>
      then(http.put<Branch>(`/branches/${branchId}/online`, { enabled }), 'branches'),
    /** FaceID tekshiruvi (kassir smenani terminaldan o'tib ochadi / topshiradi) — terminal buzilsa darhol o'chiriladi */
    setFaceId: (branchId: ID, enabled: boolean) =>
      then(http.put<Branch>(`/branches/${branchId}/faceid`, { enabled }), 'branches'),
    /** oshpaz yordamchisi yo'q filial — kassir ham "Tayyor" / "Qaytarish" bosadi */
    setCashierMarksReady: (branchId: ID, enabled: boolean) =>
      then(http.put<Branch>(`/branches/${branchId}/cashier-ready`, { enabled }), 'branches'),
    /**
     * markaziy omborga juda yaqin filial — sotuv markaziy ombordan ayriladi; yoqilganda filial omboridagi minuslar 0 ga
     * ("Tuzatish"), plusdagilar markaziy omborga ("Ko'chirish")
     */
    setStockFromCentral: (branchId: ID, enabled: boolean) =>
      then(
        http.put<Branch>(`/branches/${branchId}/stock-from-central`, { enabled }),
        'branches',
        'transfers',
        'stock',
        'movements',
        'reports',
      ),
    /** switch yoqilishidan oldin (tasdiq oynasiga): filial omborida nechta mahsulot minusda (0 ga) va plusda (markazga) */
    stockMergePreview: async (branchId: ID): Promise<{ minus: number; plus: number }> => {
      const warehouses = await http.get<Warehouse[]>('/warehouses')
      const warehouse = warehouses.find((w) => w.kind === 'branch' && w.branchId === branchId)
      if (!warehouse) return { minus: 0, plus: 0 }
      const stock = await http.get<StockItem[]>('/stock', { warehouseId: warehouse.id })
      return { minus: stock.filter((s) => s.qty < 0).length, plus: stock.filter((s) => s.qty > 0).length }
    },
    /** filial HR tizimi kalitini yangilash — eskisi bilan HR endi ulana olmaydi */
    renewHrKey: (branchId: ID) => then(http.post<{ key: string }>(`/branches/${branchId}/hr-key`), `hr-key:${branchId}`, ...HR_BRANCH_KEYS),
    /**
     * filialning HR davomatdagi hamma ma'lumotini tozalash — HR dasturi boshidan yuboradi; admin panelda to'lov
     * kiritilgan bo'lsa — `in_use`
     */
    resetHr: (branchId: ID) => then(http.post<void>(`/hr-admin/branches/${branchId}/reset`), 'hr:'),
    /** offline kassa (Electron) kalitini yangilash — eskisi bilan kassa kompyuteri endi ulana olmaydi */
    renewOfflineKey: (branchId: ID) => then(http.post<{ key: string }>(`/branches/${branchId}/offline-key`), `offline-key:${branchId}`),
    /** joriy TV / kiosk kodi (hali yo'q bo'lsa server yaratadi) — admin "Navbat ekrani" / "Kiosk" ni kodsiz ochishi uchun */
    screenCode: (kind: ScreenKind, branchId: ID) => http.get<{ code: string }>(`/branches/${branchId}/${kind}-code`),
    /** kodni yangilash — TV lar darhol uziladi, kiosk keyingi mijozdan oldin; ikkalasi ham yangi kodni so'raydi */
    renewScreenCode: (kind: ScreenKind, branchId: ID) =>
      then(http.post<{ code: string }>(`/branches/${branchId}/${kind}-code`), `${kind}-code:${branchId}`),
  },
  tv: {
    /** TV da kiritilgan kodni tekshirish: to'g'ri bo'lsa — navbat, aks holda `wrong_tv_code` */
    queue: (branchId: ID, tvCode: string) =>
      http.get<{ preparing: TvOrder[]; ready: TvOrder[] }>('/tv/queue', { branchId }, { token: null, tvCode }),
  },
  kiosk: {
    /** kiosk kodi to'g'rimi (kiritilganda va har yangi mijozdan oldin): aks holda `wrong_kiosk_code` */
    check: (branchId: ID, kioskCode: string) => http.get<{ ok: true }>('/kiosk/check', { branchId }, { token: null, kioskCode }),
  },
  delivery: {
    /** xaritadagi nuqta qaysi filialga tushadi va yetkazish narxi (keshlanmaydi — har safar hozirgi holat) */
    route: (point: LatLng) => http.get<DeliveryRoute>('/delivery/route', { lat: point.lat, lng: point.lng }, { token: null }),
  },
  menu: {
    saveCategory: ({ id, ...input }: CategoryInput) =>
      then(id ? http.patch<Category>(`/categories/${id}`, input) : http.post<Category>('/categories', input), 'categories', 'menu:'),
    saveProduct: ({ id, ...input }: ProductInput) =>
      then(id ? http.patch<Product>(`/products/${id}`, input) : http.post<Product>('/products', input), 'products', 'menu:'),
    /** bo'sh kategoriya / hech qachon sotilmagan taom (aks holda `in_use`) */
    removeCategory: (id: ID) => then(http.delete<void>(`/categories/${id}`), 'categories', 'menu:'),
    removeProduct: (id: ID) => then(http.delete<void>(`/products/${id}`), 'products', 'menu:'),
    moveCategory: (id: ID, direction: -1 | 1) =>
      then(http.post<void>(`/categories/${id}/move`, { direction }), 'categories', 'menu:'),
    moveProduct: (id: ID, direction: -1 | 1) => then(http.post<void>(`/products/${id}/move`, { direction }), 'products', 'menu:'),
  },
  images: {
    /** Kompyuterdan rasm: server o'zining `uploads/<folder>` papkasiga saqlaydi, nomini tozalaydi (`cola-zero.png`). */
    upload: (file: File, folder: ImageFolder) => {
      const form = new FormData()
      form.append('folder', folder)
      form.append('file', file)
      return then(http.upload<ImageFile>('/images', form), 'images')
    },
    /** Faylni serverdan o'chirish (`/images/products/cola.png`); taomda, kategoriyada yoki kioskda bo'lsa — `image_in_use`. */
    remove: (path: string) => {
      const [, , folder = '', name = ''] = path.split('/')
      return then(http.delete<void>(`/images/${encodeURIComponent(folder)}/${encodeURIComponent(name)}`), 'images')
    },
    /** Kiosk bosh ekranidagi 3 ta rasm (o'rtadagi, tepadagi, pastdagi); bo'sh — doirada ikonka. */
    saveKiosk: (images: string[]) => then(http.put<{ images: string[] }>('/kiosk/images', { images }), 'kiosk-images'),
    /** Kiosk menyusi tepasidagi reklama (ko'pi bilan 10 ta rasm, 2–60 soniya); bo'sh ro'yxat — standart ilova banneri. */
    saveKioskAds: (ads: KioskAds) => then(http.put<KioskAds>('/kiosk/ads', ads), 'kiosk-ads'),
  },
  expenses: {
    create: (input: NewExpenseInput) => then(http.post<Expense>('/expenses', input), 'expenses', 'reports'),
    delete: (id: ID) => then(http.delete<void>(`/expenses/${id}`), 'expenses', 'reports'),
  },
  /**
   * HR davomat (faqat admin). Xodimning o'zi (ism, tabel raqami, yuz rasmi) filialdagi «NYFF HR» da yuritiladi. To'lov va
   * ruxsat saqlanganda xodimga Telegram xabari boradi.
   */
  hr: {
    saveTerms: (staffId: ID, input: HrTermsInput) =>
      // reja almashsa — rejalardagi xodimlar soni ham
      then(http.patch<HrStaff>(`/hr-admin/staff/${staffId}`, input), ...HR_CALC_KEYS, 'hr:staff', 'hr:plans'),
    /** «Kirish» / «Chiqish» bosilmay qolgan — vaqtini qo'lda yozish */
    createEvent: (staffId: ID, input: HrEventInput) =>
      then(http.post<HrEventRow>(`/hr-admin/staff/${staffId}/events`, input), ...HR_CALC_KEYS, 'hr:events'),
    /** adashib bosilgan o'tishni hisobdan chiqarish (`true`) yoki qaytarish */
    ignoreEvent: (staffId: ID, occurredAt: string, ignored: boolean) =>
      then(
        http.patch<HrEventRow>(`/hr-admin/staff/${staffId}/events/${encodeURIComponent(occurredAt)}`, { ignored }),
        ...HR_CALC_KEYS,
        'hr:events',
      ),
    /** faqat qo'lda yozilgani o'chadi (terminalniki — `forbidden`) */
    removeEvent: (staffId: ID, occurredAt: string) =>
      then(http.delete<void>(`/hr-admin/staff/${staffId}/events/${encodeURIComponent(occurredAt)}`), ...HR_CALC_KEYS, 'hr:events'),
    savePlan: ({ id, ...input }: HrPlanInput) =>
      then(id ? http.patch<HrPlan>(`/hr-admin/plans/${id}`, input) : http.post<HrPlan>('/hr-admin/plans', input), 'hr:plans', ...HR_CALC_KEYS),
    /** xodimga biriktirilgan reja o'chmaydi — `in_use` */
    removePlan: (id: ID) => then(http.delete<void>(`/hr-admin/plans/${id}`), 'hr:plans'),
    savePenalty: ({ id, ...input }: HrPenaltyInput) =>
      then(
        id ? http.patch<HrPenalty>(`/hr-admin/penalties/${id}`, input) : http.post<HrPenalty>('/hr-admin/penalties', input),
        'hr:penalties',
        ...HR_CALC_KEYS,
      ),
    removePenalty: (id: ID) => then(http.delete<void>(`/hr-admin/penalties/${id}`), 'hr:penalties', ...HR_CALC_KEYS),
    /** `created` — nechta xodimga yozildi */
    createLeave: (target: HrLeaveTarget, period: HrLeavePeriod) =>
      then(http.post<{ created: number }>('/hr-admin/leaves', { ...target, ...period }), 'hr:leaves', ...HR_CALC_KEYS),
    updateLeave: (id: ID, period: HrLeavePeriod) =>
      then(http.patch<HrLeave>(`/hr-admin/leaves/${id}`, period), 'hr:leaves', ...HR_CALC_KEYS),
    removeLeave: (id: ID) => then(http.delete<void>(`/hr-admin/leaves/${id}`), 'hr:leaves', ...HR_CALC_KEYS),
    createPayment: (staffId: ID, input: HrPaymentInput) =>
      then(http.post<HrPayment>('/hr-admin/payments', { staffId, ...input }), ...HR_MONEY_KEYS),
    updatePayment: (id: ID, input: HrPaymentInput) => then(http.patch<HrPayment>(`/hr-admin/payments/${id}`, input), ...HR_MONEY_KEYS),
    removePayment: (id: ID) => then(http.delete<void>(`/hr-admin/payments/${id}`), ...HR_MONEY_KEYS),
  },
  /** Hamma filial uchun bitta HR boti: kirish-chiqish va to'lov xabarlari. Token filial botiniki bo'lsa ham bo'ladi. */
  hrBot: {
    /** boshqa bot ulansa — rahbarlar va havolalar tozalanadi */
    connect: (token: string) => then(http.put<HrBotStatus>('/telegram/hr/token', { token }), 'telegram:hr'),
    disconnect: () => then(http.delete<void>('/telegram/hr/token'), 'telegram:hr'),
    saveSettings: (input: { language?: HrBotStatus['language']; eventMode?: HrBotEventMode }) =>
      then(http.patch<HrBotStatus>('/telegram/hr/settings', input), 'telegram:hr'),
    /** yangi rahbar havolasi ([branchId]siz — hamma filial uchun): eskisi ishlamay qoladi, ulanganlar qoladi */
    renewLink: (branchId?: ID) => then(http.post<HrBotStatus>('/telegram/hr/link', { branchId }), 'telegram:hr'),
    removeManager: (id: number) => then(http.delete<void>(`/telegram/hr/managers/${id}`), 'telegram:hr'),
    /** sinov xabari — nechta rahbarga ketdi */
    test: () => http.post<{ sent: number }>('/telegram/hr/test'),
  },
  ai: {
    /** yangi suhbat — sahifa har ochilganda va "Yangi suhbat" da: oldingisi serverda o'chadi, salom qaytadi */
    start: () => http.post<AiChatStart>('/ai/chat'),
    /** savol → AI javobi (bir necha soniya); kunning birinchi savolida oldidan salom */
    ask: (text: string) => http.post<AiExchange>('/ai/messages', { text }),
    /** javob kutilayotganda ko'rsatiladigan ibora — savol turiga qarab (darhol, AI'siz) */
    waiting: (text: string) => http.post<{ text: string }>('/ai/waiting', { text }),
  },
  /** Ikki bot: `main` — asosiy (smena hisoboti, AI, FaceID, zaxira), `stock` — ombor boti (kirim, kam qoldi). */
  telegram: {
    /** bot tokeni (@BotFather) — server tekshiradi, saqlaydi va botni ishga tushiradi; ikkinchi botniki — `telegram_bot_taken` */
    connect: (token: string, bot: TelegramBotSlot = 'main') =>
      then(http.put<TelegramStatus>(`${telegramPath(bot)}/token`, { token }), 'telegram'),
    disconnect: (bot: TelegramBotSlot = 'main') => then(http.delete<void>(`${telegramPath(bot)}/token`), 'telegram'),
    /** yangi start link — eskisi ishlamay qoladi, ulangan chatlar qoladi */
    regenerateLink: (bot: TelegramBotSlot = 'main') => then(http.post<TelegramStatus>(`${telegramPath(bot)}/link`), 'telegram'),
    unlink: (chatId: string, bot: TelegramBotSlot = 'main') =>
      then(http.delete<void>(`${telegramPath(bot)}/chats/${chatId}`), 'telegram'),
  },
}
