import type {
  Branch,
  Category,
  ConsumptionStat,
  CourierStatus,
  DateKey,
  Expense,
  HrAttendance,
  HrBotStatus,
  HrBranchLink,
  HrEventRow,
  HrLeave,
  HrMonth,
  HrPenalty,
  HrPlan,
  HrStaff,
  HrStaffMonth,
  HrToday,
  ID,
  ImageFile,
  KioskAds,
  Ingredient,
  IngredientGroup,
  Menu,
  MovementKind,
  MovementWithRef,
  Order,
  OrderSource,
  OrderStatus,
  OrdersSummary,
  OrderType,
  Overview,
  Page,
  PaymentMethod,
  Product,
  Production,
  ProductProfit,
  Purchase,
  PurchaseStatus,
  Role,
  SalesReport,
  Shift,
  ShiftsSummary,
  ShiftWithSummary,
  StaffMember,
  StockItem,
  TelegramBotSlot,
  TelegramStatus,
  Transfer,
  TvOrder,
  User,
  Warehouse,
} from '@/domain/types'
import type { ScreenKind } from '@/store/screenCodes'
import { http } from './http'
import { useQuery } from './query'

/**
 * Serverdan o'qish (hook'lar). Kalit prefikslari `index.ts` dagi `invalidate` lar va `realtime.ts` dagi jonli
 * prefikslar (`orders:`, `tv:`, `shift:`) bilan bir xil bo'lishi shart.
 */

type Params = Record<string, string | number | boolean | null | undefined>

/** `enabled: false` — hali so'ralmaydi (masalan rol mos emas); `refetchMs` — ochiq turganda davriy yangilash. */
export interface HookOptions {
  enabled?: boolean
  refetchMs?: number
}

const on = (key: string, options: HookOptions) => (options.enabled === false ? null : key)

/** So'rov parametrlari kalitga — tartibi bir xil (bir xil so'rov — bitta kesh yozuvi). */
function keyOf(prefix: string, params: Params = {}): string {
  const parts = Object.keys(params)
    .filter((name) => params[name] !== undefined && params[name] !== null && params[name] !== '')
    .sort()
    .map((name) => `${name}=${params[name]}`)
  return parts.length ? `${prefix}?${parts.join('&')}` : prefix
}

// ───────────────────────── Tashkilot ─────────────────────────

/** Filiallar va hozirgi online holati (`onlineState`) — kirish ekrani, mobil ilova, admin. */
export const useBranches = (options: HookOptions = {}) =>
  useQuery(on('branches', options), () => http.get<Branch[]>('/branches', undefined, { token: null }), options)

/** Admin: filial offline kassasi (Electron ilova) kaliti — hali yo'q bo'lsa server yaratadi. */
export const useOfflineKey = (branchId: ID, options: HookOptions = {}) =>
  useQuery(on(`offline-key:${branchId}`, options), () => http.get<{ key: string }>(`/branches/${branchId}/offline-key`))

/** Admin: filial HR tizimi ("NYFF HR", FaceID) kaliti — hali yo'q bo'lsa server yaratadi. */
export const useHrKey = (branchId: ID, options: HookOptions = {}) =>
  useQuery(on(`hr-key:${branchId}`, options), () => http.get<{ key: string }>(`/branches/${branchId}/hr-key`))

/** Admin: filial TV / kiosk kodi (8 raqam) — hali yo'q bo'lsa server yaratadi. */
export const useScreenCode = (kind: ScreenKind, branchId: ID) =>
  useQuery(`${kind}-code:${branchId}`, () => http.get<{ code: string }>(`/branches/${branchId}/${kind}-code`))

export const useWarehouses = () => useQuery('warehouses', () => http.get<Warehouse[]>('/warehouses'))

/** Kirish ekrani: faol xodimlar (PINsiz); filial bo'yicha — kassirlarda shu filialdagi ochiq smena (`openShiftAt`). */
export const useStaffList = (params: { branchId?: ID | null; role?: Role | null }, options: HookOptions = {}) =>
  useQuery(on(keyOf('staff:', params), options), () => http.get<StaffMember[]>('/auth/staff', params, { token: null }), options)

/** Admin va ta'minotchi: barcha xodimlar (ismlar uchun). */
export const useUsers = () => useQuery('users', () => http.get<User[]>('/users'))

/** Kassir va admin: kuryerlar ismi (kuryer bosqichi yonida) — ochiq kirish ro'yxatida kuryerlar yo'q. */
/** Kuryerlar va holati ("Ishdaman", qo'ldagi buyurtmalar) — socket'da kelmaydi, kerak joyda `refetchMs` bilan. */
export const useCouriers = (options: HookOptions = {}) =>
  useQuery(on('users:couriers', options), () => http.get<CourierStatus[]>('/users/couriers'), options)

// ───────────────────────── Menyu ─────────────────────────

/**
 * Kiosk, mobil: shu filialda sotuvdagi taomlar (narxi bilan) va ular bor kategoriyalar. Kassa — `{ all: true }`:
 * sotilmaydigan faol taomlar ham (`price: null` — "Sotilmaydi") va hamma faol kategoriyalar.
 */
export const useMenu = (branchId: ID | null | undefined, options: { all?: boolean } = {}) =>
  useQuery(
    branchId ? keyOf(`menu:${branchId}`, { all: options.all }) : null,
    () => http.get<Menu>('/menu', { branchId, all: options.all }, { token: null }),
    // kassa kun bo'yi ochiq turadi (oynaga qaytilmaydi) — admin o'zgartirgan narx / "sotuvda" daqiqada yetib keladi
    { refetchMs: options.all ? 60_000 : undefined },
  )

/** Admin: barcha kategoriyalar / taomlar (faol emaslari ham, retsept, narx va vaqtincha sotilmaydigan filiallari bilan). */
export const useCategories = () => useQuery('categories', () => http.get<Category[]>('/categories'))
export const useProducts = () => useQuery('products', () => http.get<Product[]>('/products'))
/** Admin: serverning `uploads` papkasidagi taom va kategoriya rasmlari (qo'lda tashlanganlari ham), eng yangisi birinchi. */
export const useImages = () => useQuery('images', () => http.get<ImageFile[]>('/images'))
/** Kiosk bosh ekranidagi 3 ta rasm (o'rtadagi, tepadagi, pastdagi) — ochiq: kiosk tokensiz o'qiydi, admin almashtiradi. */
export const useKioskImages = () =>
  useQuery('kiosk-images', async () => (await http.get<{ images: string[] }>('/kiosk/images', undefined, { token: null })).images)
/**
 * Kiosk menyusi tepasidagi reklama — ochiq (kiosk tokensiz o'qiydi). Kiosk har yangi mijozda menyuni qayta ochadi —
 * 15 soniyadan eski bo'lsa qayta yuklanadi, admin o'zgartirgani shunda yetib keladi.
 */
export const useKioskAds = () => useQuery('kiosk-ads', () => http.get<KioskAds>('/kiosk/ads', undefined, { token: null }))

// ───────────────────────── Ombor ─────────────────────────

export const useIngredients = () => useQuery('ingredients', () => http.get<Ingredient[]>('/ingredients'))

/** Ombor guruhlari (`sortOrder` bo'yicha) — admin va ta'minotchi o'qiydi, faqat admin boshqaradi. */
export const useIngredientGroups = () => useQuery('ingredient-groups', () => http.get<IngredientGroup[]>('/ingredient-groups'))

/** Qoldiqlar (asosiy birlikda); [warehouseId] berilmasa — hamma omborlar (bitta ombor kerak bo'lsa — `enabled`). */
export const useStock = (warehouseId?: ID, options: HookOptions = {}) =>
  useQuery(on(keyOf('stock', { warehouseId }), options), () => http.get<StockItem[]>('/stock', { warehouseId }), options)

/** Ogohlantirishdagi qoldiqlar (chegaradan kam). */
export const useLowStock = (warehouseId?: ID, options: HookOptions = {}) =>
  useQuery(on(keyOf('stock-low', { warehouseId }), options), () => http.get<StockItem[]>('/stock/low', { warehouseId }), options)

/** Harakatlar (yangisi birinchi) — hujjat raqami (`refNumber`) va ko'chirishda ikkinchi ombor (`refWarehouseId`) bilan. */
export const useMovements = (params: { warehouseId?: ID; ingredientId?: ID; kind?: MovementKind; refId?: ID; page?: number; limit?: number }, enabled = true) =>
  useQuery(enabled ? keyOf('movements', params) : null, () => http.get<Page<MovementWithRef>>('/movements', params))

export const usePurchases = (params: { status?: PurchaseStatus; warehouseId?: ID; page?: number; limit?: number } = {}) =>
  useQuery(keyOf('purchases', params), () => http.get<Page<Purchase>>('/purchases', params))

export const useTransfers = (params: { warehouseId?: ID; page?: number; limit?: number } = {}) =>
  useQuery(keyOf('transfers', params), () => http.get<Page<Transfer>>('/transfers', params))

/** Tayyorlashlar (yangisi birinchi); [ingredientId] — shu mahsulot tayyorlanganlari. */
export const useProductions = (params: { ingredientId?: ID; page?: number; limit?: number } = {}) =>
  useQuery(keyOf('productions', params), () => http.get<Page<Production>>('/productions', params))

// ───────────────────────── Buyurtmalar ─────────────────────────

/**
 * Ishdagi buyurtmalar (kassada to'lanmagan kiosk, qabul kutayotgan mobil, tayyorlanayotganlar), eskisi birinchi.
 * Kassir va oshpaz yordamchisi — o'z filiali (branchId kerak emas); admin — [branchId] majburiy.
 */
export const useActiveOrders = (branchId?: ID | null) =>
  useQuery(keyOf('orders:active', { branchId }), () => http.get<Order[]>('/orders/active', { branchId }))

/** Yaqinda (5 daqiqada) tayyor bo'lganlar, yangisi birinchi. */
export const useReadyOrders = (branchId?: ID | null) =>
  useQuery(keyOf('orders:ready', { branchId }), () => http.get<Order[]>('/orders/ready', { branchId }))

/** Kuryer ishidagi dostavkalar (kuryer kutayotgan, olingan, yo'ldagi, qaytgan — hali yetkazilmagan), eskisi birinchi. */
export const useDeliveryOrders = (branchId?: ID | null) =>
  useQuery(keyOf('orders:delivery', { branchId }), () => http.get<Order[]>('/orders/delivery', { branchId }))

export interface OrdersParams {
  branchId?: ID
  status?: OrderStatus
  source?: OrderSource
  type?: OrderType
  shiftId?: ID
  /** aralash to'lovda o'sha qismi bor buyurtma ham */
  payment?: PaymentMethod
  cashierId?: ID
  /** filialdagi kunlik raqam */
  number?: number
  /** yaratilgan vaqti (ISO): `from` kiradi, `to` kirmaydi */
  from?: string
  to?: string
  page?: number
  limit?: number
}

/** Admin: buyurtmalar (yangisi birinchi), sahifalangan; `summary` — filtrlangan hammasi bo'yicha jami. */
export const useOrders = (params: OrdersParams) =>
  useQuery(keyOf('orders:list', { ...params }), () =>
    http.get<Page<Order> & { summary: OrdersSummary }>('/orders', { ...params }),
  )

export const useOrder = (id: ID | null | undefined) =>
  useQuery(id ? `orders:one:${id}` : null, () => http.get<Order>(`/orders/${id}`))

/**
 * TV navbat — PINsiz, filial TV kodi bilan ([tvCode] yo'q bo'lsa so'ralmaydi). Kod noto'g'ri / yangilangan — 401
 * `wrong_tv_code`; to'g'ri kod, lekin filial faol emas — 404.
 */
export const useTvQueue = (branchId: ID | null, tvCode: string | null, options: HookOptions = {}) =>
  useQuery(
    branchId && tvCode ? on(`tv:${branchId}:${tvCode}`, options) : null,
    () => http.get<{ preparing: TvOrder[]; ready: TvOrder[] }>('/tv/queue', { branchId }, { token: null, tvCode: tvCode ?? '' }),
    options,
  )

// ───────────────────────── Smenalar ─────────────────────────

/** Kassirning ochiq smenasi (`null` — yo'q). */
export const useCurrentShift = (enabled = true) =>
  useQuery(enabled ? 'shift:current' : null, async () => (await http.get<{ shift: Shift | null }>('/shifts/current')).shift)

/** Smena, tushumi va buyurtmalari (admin; kassir — faqat o'ziniki). */
export const useShift = (id: ID | null | undefined) =>
  useQuery(id ? `shift:${id}` : null, () => http.get<ShiftWithSummary & { orders: Order[] }>(`/shifts/${id}`))

/**
 * Admin: smenalar — oraliq (ISO) bilan kesishganlari, ochiqlari tepada; `summary` — filtrlangan hammasi bo'yicha jami.
 */
export const useShifts = (params: { branchId?: ID; cashierId?: ID; open?: boolean; from?: string; to?: string; page?: number; limit?: number }) =>
  useQuery(keyOf('shifts', params), () => http.get<Page<ShiftWithSummary> & { summary: ShiftsSummary }>('/shifts', params))

// ───────────────────────── Chiqim va hisobot ─────────────────────────

export const useExpenses = (params: { branchId?: ID; from?: DateKey; to?: DateKey } = {}) =>
  useQuery(keyOf('expenses', params), () => http.get<Expense[]>('/expenses', params))

/** Sotuv hisoboti: [branchId] `null` — butun tarmoq. */
export const useSalesReport = (range: { from: DateKey; to: DateKey; branchId?: ID | null } | null) =>
  useQuery(range ? keyOf('reports:sales', range) : null, () => http.get<SalesReport>('/reports/sales', range!))

/** Taomlar foydasi (sotuv paytidagi tannarx bilan): [branchId] `null` — butun tarmoq; [range] `null` — so'ralmaydi. */
export const useProductProfit = (range: { from: DateKey; to: DateKey; branchId?: ID | null } | null) =>
  useQuery(range ? keyOf('reports:products', range) : null, () => http.get<ProductProfit[]>('/reports/products', range!))

/** Xo'jalik sarflari (sarf materiallari "Sarflandi"): [branchId] `null` — hamma omborlar; [range] `null` — so'ralmaydi. */
export const useConsumption = (range: { from: DateKey; to: DateKey; branchId?: ID | null } | null) =>
  useQuery(range ? keyOf('reports:consumption', range) : null, () => http.get<ConsumptionStat[]>('/reports/consumption', range!))

/** Admin bosh sahifasi ko'rsatkichlari — faqat admin (boshqa rolda `enabled: false`). */
export const useOverview = (options: HookOptions = {}) =>
  useQuery(on('reports:overview', options), () => http.get<Overview>('/reports/overview'), options)

// ───────────────────────── HR davomat (faqat admin) ─────────────────────────

/** Filiallar HR dasturi bilan aloqasi: kalit bormi, oxirgi murojaat va oxirgi kelgan davomat. */
export const useHrBranches = (options: HookOptions = {}) =>
  useQuery(on('hr:branches', options), () => http.get<HrBranchLink[]>('/hr-admin/branches'), options)

/** Bir kun ([date] berilmasa — bugun): kim keldi, qancha ishladi, qancha pul bo'ldi; [branchId] berilmasa — hamma filial. */
export const useHrToday = (params: { date?: DateKey; branchId?: ID }, options: HookOptions = {}) =>
  useQuery(on(keyOf('hr:today', params), options), () => http.get<HrToday>('/hr-admin/today', params), options)

/** Bir oy: har xodimning kunlari, jami va oyligi (sahifalanmaydi — qidiruv va sahifalash ekranda). */
export const useHrMonth = (params: { month: string; branchId?: ID }, options: HookOptions = {}) =>
  useQuery(on(keyOf('hr:month', params), options), () => http.get<HrMonth>('/hr-admin/month', params), options)

/** Faol xodimlar — tanlash ro'yxati uchun. */
export const useHrStaff = (branchId?: ID, options: HookOptions = {}) =>
  useQuery(on(keyOf('hr:staff', { branchId }), options), () => http.get<HrStaff[]>('/hr-admin/staff', { branchId }), options)

/** Xodimning kunma-kun davomati; [includeLeave] — ruxsat kunlari ham oylikka qo'shilgan hisob. */
export const useHrAttendance = (staffId: ID, params: { from: DateKey; to: DateKey; includeLeave?: boolean }, options: HookOptions = {}) =>
  useQuery(on(keyOf(`hr:attendance:${staffId}`, params), options), () => http.get<HrAttendance>(`/hr-admin/staff/${staffId}/attendance`, params), options)

/** Xodimning bir oylik puli va shu oy to'lovlari. */
export const useHrStaffMonth = (staffId: ID, month: string, options: HookOptions = {}) =>
  useQuery(on(keyOf(`hr:pay:${staffId}`, { month }), options), () => http.get<HrStaffMonth>(`/hr-admin/staff/${staffId}/month`, { month }), options)

export const useHrPlans = () => useQuery('hr:plans', () => http.get<HrPlan[]>('/hr-admin/plans'))

export const useHrPenalties = () => useQuery('hr:penalties', () => http.get<HrPenalty[]>('/hr-admin/penalties'))

/** Ruxsatlar (yangisi birinchi). */
export const useHrLeaves = (params: { branchId?: ID; staffId?: ID; search?: string; page?: number; limit?: number }) =>
  useQuery(keyOf('hr:leaves', params), () => http.get<Page<HrLeave>>('/hr-admin/leaves', params))

/** Terminaldan o'tishlar (yangisi birinchi). */
export const useHrEvents = (params: { branchId?: ID; from?: DateKey; to?: DateKey; search?: string; page?: number; limit?: number }, options: HookOptions = {}) =>
  useQuery(on(keyOf('hr:events', params), options), () => http.get<Page<HrEventRow>>('/hr-admin/events', params), options)

/** Umumiy HR boti holati: rahbarlar, havolalar, filiallar aloqasi — «Start» bosgan rahbar o'zi chiqishi uchun `refetchMs`. */
export const useHrBotStatus = (options: HookOptions = {}) =>
  useQuery(on('telegram:hr', options), () => http.get<HrBotStatus>('/telegram/hr'), options)

// ───────────────────────── AI yordamchi (faqat admin) ─────────────────────────

/** Bot so'rovlari prefiksi: asosiy — `/telegram`, ombor boti — `/telegram/stock`. */
export const telegramPath = (bot: TelegramBotSlot) => (bot === 'stock' ? '/telegram/stock' : '/telegram')

/** Telegram bot holati, shu adminning start linki va ulangan chatlar (asosiy yoki ombor boti). */
export const useTelegramStatus = (bot: TelegramBotSlot = 'main') =>
  useQuery(bot === 'stock' ? 'telegram:stock' : 'telegram', () => http.get<TelegramStatus>(telegramPath(bot)))
