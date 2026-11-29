/**
 * 勞鼠（slug: laushu）事務所端的假 API 資料 —— 給 laushu.mjs 的 page.route 用。
 * 全部虛構：事務所、客戶公司、人名、統編、金額都是編的，沒有任何真實客戶資料。
 *
 *   resolve(method, path, searchParams) → data（會被包進 { statusCode, message, data }）
 *   回 undefined 代表「沒特別處理」，呼叫端回空的成功信封並把 URL 記下來。
 */

export const jwt = (() => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: 'demo-user', exp: 4102444800 })}.demo`
})()

export const USER = {
  id: 'demo-user',
  email: 'demo@example.com',
  nickname: '晴禾記帳士事務所',
  privileges: [],
  onboarded: true,
  emailVerified: true,
  isLaushu: false,
}

const FEATURES = [
  ['COMPANY_MANAGEMENT', '公司管理'], ['ACCOUNT_MANAGEMENT', '帳號管理'], ['ROLE_MANAGEMENT', '角色管理'],
  ['COMPANY_GROUP', '公司群組'], ['ACCOUNTANT_SETTINGS', '事務所設定'], ['BIZ_REG', '工商登記'],
  ['CLOUD_DRIVE', '雲端硬碟'], ['COMPANY_TASKS', '收件任務'], ['INVOICE_SETTINGS', '發票設定'],
  ['LABOR_INVOICE', '勞報單'], ['LINE_SETTINGS', 'LINE 設定'], ['PAYROLL_VIEW', '薪資檢視'],
  ['PAYROLL', '薪資'], ['REPORT_UPLOAD', '報表上傳'], ['SUBSCRIPTION', '訂閱方案'],
]
export const PERMISSIONS = FEATURES.map(([feature, displayName]) => ({
  feature, displayName, description: displayName, permissionLevel: 'ALL', category: 'GENERAL', icon: '', routePath: '',
}))


// ───────── 客戶公司（全部虛構；統編是明顯的假號）─────────
const C = [
  ['沐光設計有限公司', 'A001', '12345675', 'hello@muguang.example', 3],
  ['北嶼咖啡股份有限公司', 'A002', '23456786', 'office@beiyu-coffee.example', 12],
  ['拾穗文創工作室', 'A003', '34567897', 'studio@shisui.example', 0],
  ['青禾農產行', 'A004', '45678908', 'farm@qinghe.example', 5],
  ['雲杉科技股份有限公司', 'A005', '56789019', 'finance@yunshan.example', 28],
  ['日和烘焙坊', 'A006', '67890120', 'bake@rihe.example', 7],
  ['松果親子館有限公司', 'A007', '78901231', 'admin@songguo.example', 4],
  ['海岸線旅宿有限公司', 'A008', '89012342', 'stay@coastline.example', 9],
  ['渡口影像製作有限公司', 'A009', '90123453', 'film@dukou.example', 16],
  ['半畝田餐飲有限公司', 'A010', '11223344', 'eat@banmutian.example', 21],
  ['山嵐茶業有限公司', 'A011', '22334455', 'tea@shanlan.example', 2],
  ['築巢室內裝修有限公司', 'A012', '33445566', 'design@zhuchao.example', 6],
  ['星野寵物用品社', 'A013', '44556677', 'pet@xingye.example', 0],
  ['光合健身工作室', 'A014', '55667788', 'gym@guanghe.example', 11],
]
export const COMPANIES = C.map(([name, customerCode, taxId, email, n], i) => ({
  id: `co-${String(i + 1).padStart(2, '0')}`, name, email, customerCode, taxId,
  companyClients: String(n), laborInvoiceCount: n,
  lastLoginTime: `2026-11-${String(28 - i).padStart(2, '0')}T0${(i % 8) + 1}:2${i % 6}:00.000Z`,
  active: i !== 12,
}))
const co = (i) => COMPANIES[i]
const iso = (d, t = '02:00:00') => `${d}T${t}.000Z`

const STORAGE_TIER = { id: 3, code: 'S100', name: '100 GB', storageMb: 102400, monthlyPrice: 600, sortOrder: 3, isActive: 1 }
const PLAN = {
  id: 2, code: 'PRO', name: '專業版', description: '適合成長中的事務所', price: 2980, yearlyPrice: 29800,
  companyLimit: 50, storageLimitMb: 102400, tier: 'pro', isActive: true, sortOrder: 2,
  features: ['CLOUD_DRIVE', 'LABOR_INVOICE', 'PAYROLL', 'COMPANY_TASKS', 'ELECTRONIC_INVOICE', 'BUSINESS_REGISTRATION', 'COMPANY_GROUPS', 'SUB_ACCOUNTS', 'REPORT_401', 'BATCH_UPLOAD', 'PAYMENT_COLLECTION'],
  extraFeatureDescriptions: [],
}
const SUBSCRIPTION = {
  subscriptionId: 'sub-demo', status: 'active', plan: PLAN, paymentProvider: 'newebpay',
  currentPeriodStart: iso('2026-11-01'), currentPeriodEnd: iso('2026-12-01'), nextBillingDate: iso('2026-12-01'),
  pendingPlanId: null, pendingChangeType: null, cancelReason: null, cancelledAt: null, createdAt: iso('2025-03-01'),
  currentCompanyCount: 14, currentStorageUsedMb: 38912, companyUsagePercent: 28, storageUsagePercent: 38,
  version: 3, config: { companyCount: 50, storageTier: STORAGE_TIER, monthlyPrice: 2980, subAccountCount: 5 },
  invoiceInfo: { email: 'demo@example.com', companyName: '晴禾記帳士事務所', taxId: '12345675' },
  billingCycle: 'monthly', pendingBillingCycle: null,
}
const quota = (q, name, current, limit, unit) => ({ quota: q, name, current, limit, remaining: limit - current, usagePercent: Math.round((current / limit) * 100), unit, state: 'normal' })
const USAGE = {
  subscriptionOwnerId: 'demo-user', planName: '專業版', planSlug: 'PRO', queriedAt: iso('2026-11-29'),
  quotas: [
    quota('COMPANY_COUNT', '公司客戶數', 14, 50, '家'), quota('STORAGE_MB', '雲端空間', 38912, 102400, 'MB'),
    quota('SUB_ACCOUNT_COUNT', '子帳號數', 4, 5, '個'), quota('MONTHLY_LABOR_INVOICE_COUNT', '每月勞報單數', 124, 500, '份'),
  ],
}
const AI = {
  balance: 1840,
  ledger: [
    { id: 'l1', delta: -24, balanceAfter: 1840, reason: 'deduct', feature: 'reconcile', count: 24, note: null, createdAt: iso('2026-11-27', '06:12:00') },
    { id: 'l2', delta: -60, balanceAfter: 1864, reason: 'deduct', feature: 'ocr', count: 30, note: null, createdAt: iso('2026-11-21', '03:40:00') },
    { id: 'l3', delta: 2000, balanceAfter: 1924, reason: 'topup', feature: null, count: null, note: '儲值 2,000 點', createdAt: iso('2026-11-03', '01:05:00') },
  ],
}

// ───────── 收款任務／應收帳款／代墊款 ─────────
const pcTask = (i, name, status, itemCount, total, paid, issued, due, kind = 'general') => ({
  id: `pc-${i}`, accountantUserId: 'demo-user', operatorUserId: 'demo-user', name, kind, status,
  dueDate: due && due.slice(0, 10), scheduledAt: null, emailSubject: `【晴禾記帳士事務所】${name}`, emailBody: '您好，附上本期請款明細，請於期限前完成匯款，謝謝。',
  emailNotificationEnabled: true, lineNotificationEnabled: true, requireReply: true,
  issuedAt: issued, itemCount, totalAmount: String(total), paidCount: paid,
  replyProgress: { total: itemCount, replied: paid }, createdAt: issued ?? iso('2026-11-26'), updatedAt: iso('2026-11-27'),
})
export const PC_TASKS = [
  pcTask(1, '2026 年 11–12 月記帳服務費', 'issued', 14, 86500, 9, iso('2026-11-20'), iso('2026-12-05')),
  pcTask(2, '9–10 月營業稅（401）代繳', 'issued', 11, 243180, 8, iso('2026-11-10'), iso('2026-11-30'), 'tax401'),
  pcTask(3, '工商變更登記規費', 'completed', 3, 9000, 3, iso('2026-10-28'), iso('2026-11-12')),
  pcTask(4, '2026 年 9–10 月記帳服務費', 'completed', 14, 84000, 14, iso('2026-09-20'), iso('2026-10-05')),
  pcTask(5, '年度結算申報服務費', 'draft', 6, 72000, 0, null, null),
  pcTask(6, '二代健保補充保費代繳', 'scheduled', 5, 18420, 0, null, iso('2026-12-15')),
  pcTask(7, '勞健保與勞退代繳（11 月）', 'issued', 9, 137260, 6, iso('2026-11-15'), iso('2026-11-28')),
  pcTask(8, '商標註冊與規費代墊', 'completed', 2, 6000, 2, iso('2026-10-06'), iso('2026-10-20')),
  pcTask(9, '2026 年 7–8 月記帳服務費', 'completed', 13, 78000, 13, iso('2026-07-20'), iso('2026-08-05')),
]
const rcv = (i, ci, itemName, amount, status, issued, due, paidAt = null, taskId = 'pc-1') => ({
  id: `rc-${i}`, taskId, accountantUserId: 'demo-user', companyUserId: co(ci).id, companyName: co(ci).name,
  itemName, amount: String(amount), parentItemId: null, isCategory: false, note: null, status,
  issuedAt: iso(issued, `0${i % 8}:${i % 6}5:00`), dueDate: due, emailBodyOverride: null, paidAt: paidAt && iso(paidAt), createdAt: iso(issued), updatedAt: iso(issued),
})
export const RECEIVABLES = [
  rcv(1, 0, '11–12 月記帳服務費', 6000, 'paid', '2026-11-20', '2026-12-05', '2026-11-22'),
  rcv(2, 1, '11–12 月記帳服務費', 9000, 'paid', '2026-11-20', '2026-12-05', '2026-11-24'),
  rcv(3, 1, '9–10 月營業稅代繳', 48620, 'unpaid', '2026-11-10', '2026-11-30', null, 'pc-2'),
  rcv(4, 2, '11–12 月記帳服務費', 3500, 'unpaid', '2026-11-20', '2026-12-05'),
  rcv(5, 4, '11–12 月記帳服務費', 12000, 'paid', '2026-11-20', '2026-12-05', '2026-11-21'),
  rcv(6, 4, '9–10 月營業稅代繳', 86300, 'paid', '2026-11-10', '2026-11-30', '2026-11-13', 'pc-2'),
  rcv(7, 5, '11–12 月記帳服務費', 5000, 'unpaid', '2026-11-20', '2026-12-05'),
  rcv(8, 7, '工商變更登記規費', 3000, 'paid', '2026-10-28', '2026-11-12', '2026-11-02', 'pc-3'),
  rcv(9, 8, '11–12 月記帳服務費', 8000, 'paid', '2026-11-20', '2026-12-05', '2026-11-25'),
  rcv(10, 9, '9–10 月營業稅代繳', 31740, 'unpaid', '2026-11-10', '2026-11-30', null, 'pc-2'),
  rcv(11, 9, '11–12 月記帳服務費', 9000, 'unpaid', '2026-11-20', '2026-12-05'),
  rcv(12, 11, '11–12 月記帳服務費', 6000, 'paid', '2026-11-20', '2026-12-05', '2026-11-26'),
]
const adv = (i, ci, itemName, amount, date, by, status) => ({
  id: `ad-${i}`, accountantUserId: 'demo-user', operatorUserId: 'demo-user', companyUserId: co(ci).id, companyName: co(ci).name,
  itemName, amount: String(amount), advancedAt: iso(date), advancedBy: by, advancedByUserId: by ? 'sub-1' : null, isEmployeeAdvanced: !!by,
  note: null, status, collectionTaskId: null, collectionItemId: null, createdAt: iso(date), updatedAt: iso(date),
})
export const ADVANCES = [
  adv(1, 7, '公司變更登記規費', 1000, '2026-11-25', null, 'pending'),
  adv(2, 1, '營業稅代繳', 48620, '2026-11-14', null, 'pending'),
  adv(3, 4, '商標註冊規費', 3000, '2026-11-12', '林語晨', 'pending'),
  adv(4, 0, '掛號郵資', 126, '2026-11-08', '周柏叡', 'pending'),
  adv(5, 9, '印花稅', 2400, '2026-11-05', null, 'pending'),
]

// ───────── 權限管理 ─────────
const ROLE_DEFS = [
  [1, 'admin', '管理員', '可使用所有功能', true, 15, 1],
  [2, 'senior', '資深記帳士', '客戶管理、收件任務、報表上傳', false, 9, 2],
  [3, 'assistant', '記帳助理', '收件任務與雲端硬碟，其餘唯讀', false, 6, 2],
  [4, 'intern', '實習生', '僅可檢視指定公司群組', false, 3, 0],
]
export const ROLES = ROLE_DEFS.map(([id, name, displayName, description, isSystemRole, permissionCount, userCount]) => ({
  id, name, displayName, description, ownerId: 'demo-user', isSystemRole, isActive: true,
  createdAt: iso('2025-03-01'), updatedAt: iso('2026-10-12'), deletedAt: null, permissionCount, userCount,
  rolePermissions: FEATURES.slice(0, permissionCount).map(([feature], k) => ({
    id: id * 100 + k, roleId: id, feature, permissionLevel: id === 3 && k > 2 ? 'READ' : 'ALL', createdAt: iso('2025-03-01'), updatedAt: iso('2025-03-01'),
  })),
}))
const GROUPS = [
  [1, '全部公司', 'ALL', true, 14], [2, '餐飲零售組', 'INCLUDE', false, 5], [3, '科技與設計組', 'INCLUDE', false, 4],
].map(([id, name, mode, isSystemGroup, companyCount]) => ({
  id, name, ownerId: 'demo-user', mode, isSystemGroup, description: '', companyCount,
  items: [], companyIds: COMPANIES.slice(0, companyCount).map((c) => c.id), createdAt: iso('2025-03-01'), updatedAt: iso('2026-10-01'), deletedAt: null,
}))
const sub = (id, nickname, email, roleId, groupId, status, last) => ({
  id, userId: `sub-${id}`, email, nickname, accountType: 'SUB', status,
  role: { id: roleId, name: ROLES[roleId - 1].name, displayName: ROLES[roleId - 1].displayName },
  companyGroup: (({ id, name, mode, isSystemGroup, companyCount }) => ({ id, name, mode, isSystemGroup, companyCount }))(GROUPS[groupId - 1]),
  createdBy: { userId: 'demo-user', nickname: '晴禾記帳士事務所' }, createdAt: iso(`2025-0${id + 2}-1${id}`, `0${id + 1}:1${id}:00`), lastLoginTime: last && iso(last, '01:30:00'),
})
export const SUB_ACCOUNTS = [
  sub(1, '林語晨', 'yuchen@qinghe-cpa.example', 2, 1, 'ACTIVE', '2026-11-28'),
  sub(2, '周柏叡', 'borui@qinghe-cpa.example', 2, 3, 'ACTIVE', '2026-11-27'),
  sub(3, '許芷寧', 'zhining@qinghe-cpa.example', 3, 2, 'ACTIVE', '2026-11-28'),
  sub(4, '高亦辰', 'yichen@qinghe-cpa.example', 3, 2, 'INACTIVE', '2026-09-30'),
]
const paged = (items) => ({ items, total: items.length, page: 1, limit: 20 })

// ───────── 收件任務 ─────────
const ctask = (id, title, status, urgency, total, done, due, sent) => ({
  id, taskId: `task-${id}`, templateId: null, accountantUserId: 'demo-user', title, description: null, formBlocks: [],
  urgency, reminderConfig: null, reminders: [], emailNotificationEnabled: true, lineNotificationEnabled: true, requiresConfirmation: true,
  status, dueDate: due && iso(due), totalRecipientCount: total, completedRecipientCount: done,
  recipientCompanyNames: [2, 3, 5, 13, 12, 0].map((k, n, arr) => COMPANIES[arr[(n + id) % arr.length]].name).concat(COMPANIES.map((c) => c.name)).slice(0, total),
  sentAt: sent && iso(sent, `0${id}:${id % 6}5:00`), createdAt: iso(sent ?? '2026-11-26', `0${id}:${id % 6}5:00`), updatedAt: iso('2026-11-27'),
})
export const CTASKS = [
  ctask(1, '11–12 月進銷項發票收件', 'pending', 'high', 14, 9, '2026-12-10', '2026-11-25'),
  ctask(2, '年終扣繳憑單資料確認', 'pending', 'medium', 12, 4, '2026-12-20', '2026-11-22'),
  ctask(3, '二代健保補充保費申報資料', 'pending', 'low', 8, 6, '2026-12-05', '2026-11-18'),
  ctask(4, '9–10 月進銷項發票收件', 'completed', 'high', 14, 14, '2026-11-10', '2026-10-25'),
  ctask(5, '勞健保加退保異動調查', 'overdue', 'medium', 10, 7, '2026-11-20', '2026-11-05'),
  ctask(6, '2026 年度結算申報資料', 'editing', 'medium', 0, 0, null, null),
  ctask(7, '7–8 月進銷項發票收件', 'completed', 'high', 13, 13, '2026-09-10', '2026-08-25'),
]

// ───────── 公司詳情：基本資料／勞報單／薪資／雲端硬碟 ─────────
const PROFILE = {
  ownerName: '方以安', ownerIdNumberMasked: 'A1******89', hasOwnerIdNumber: true, ownerPhone: '0900-000-123',
  ownerAddress: '示範市晴川區河岸路 12 號 3 樓', ownerEmail: 'owner@beiyu-coffee.example',
  companyName: '北嶼咖啡股份有限公司', taxId: '23456786', taxIdentityNumber: '987654321', defaultInvoicePrepurchase: null,
  companyPhone: '(02) 0000-1234', registeredAddress: '示範市晴川區河岸路 12 號 1 樓',
  taxAuthCountyCode: 'A', taxAuthCountyName: '臺北市', taxAuthOfficeCode: 'A05', taxAuthOfficeName: '信義分局', paymentCycleDay: 5,
  contactName: '溫書妍', contactPhone: '0900-000-456', contactEmail: 'office@beiyu-coffee.example', contactLineId: 'beiyu_office',
}
const TAX_AUTH = [{ countyCode: 'A', countyName: '臺北市', offices: [{ code: 'A05', name: '信義分局' }, { code: 'A03', name: '大安分局' }] }]
const li = (i, name, serviceContent, amount, status, created, accepted, pay) => ({
  id: `li-${i}`, amount, createdAt: iso(created, `0${i % 9}:1${i % 6}:00`), name, serviceContent, status,
  acceptedAt: accepted, payDate: pay, startDate: created, endDate: pay ?? created,
})
export const LABOR_INVOICES = [
  li(1, '江宥廷', '門市形象攝影', 18000, 'received', '2026-11-24', '2026-11-25', '2026-12-05'),
  li(2, '蘇沛恩', '週末吧檯支援（11 月）', 9600, 'received', '2026-11-22', '2026-11-22', '2026-12-05'),
  li(3, '梁書瑜', '菜單插畫設計', 12000, 'pending', '2026-11-21', null, '2026-12-05'),
  li(4, '柯承翰', '咖啡豆烘焙顧問', 25000, 'received', '2026-11-18', '2026-11-19', '2026-12-05'),
  li(5, '童羽彤', '社群貼文撰寫（11 月）', 8000, 'received', '2026-11-15', '2026-11-16', '2026-11-30'),
  li(6, '賴彥廷', '店內音響維修', 4500, 'received', '2026-11-12', '2026-11-12', '2026-11-30'),
  li(7, '蘇沛恩', '週末吧檯支援（10 月）', 9600, 'received', '2026-10-28', '2026-10-28', '2026-11-05'),
  li(8, '簡芷瑜', '市集活動主持', 6000, 'expired', '2026-10-20', null, '2026-11-05'),
  li(9, '江宥廷', '新品商業攝影', 15000, 'received', '2026-10-14', '2026-10-15', '2026-11-05'),
  li(10, '童羽彤', '社群貼文撰寫（10 月）', 8000, 'received', '2026-10-12', '2026-10-13', '2026-10-31'),
  li(11, '鍾定謙', '網站維護', 10000, 'invalid', '2026-10-08', null, '2026-10-31'),
  li(12, '柯承翰', '員工杯測訓練', 12000, 'received', '2026-10-02', '2026-10-03', '2026-10-31'),
]
const PAYROLL = [[11, 'draft', 412600, 12], [10, 'locked', 405300, 12], [9, 'locked', 398800, 11], [8, 'locked', 401200, 11], [7, 'locked', 389500, 11],
  [6, 'locked', 376400, 10], [5, 'locked', 372900, 10], [4, 'locked', 368000, 10], [3, 'locked', 351700, 9], [2, 'locked', 349200, 9], [1, 'locked', 512300, 9]]
  .map(([month, status, total, n]) => ({ id: 100 + month, year: 2026, month, status, total_amount: String(total), item_count: n, created_at: iso(`2026-${String(month).padStart(2, '0')}-25`), updated_at: iso(`2026-${String(month).padStart(2, '0')}-28`) }))

const dir = (base, basename, d) => ({ path: `${base}${basename}`, basename, extension: '', type: 'dir', lastModified: iso(d) })
const file = (base, basename, size, d, by = '林語晨') => {
  const extension = basename.split('.').pop()
  const mimeType = { pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', jpg: 'image/jpeg', zip: 'application/zip', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }[extension]
  return { path: `${base}${basename}`, basename, extension, type: 'file', mimeType, size, lastModified: iso(d, '03:15:00'), uploadedBy: 'sub-1', uploadedByName: by, visibility: 'private' }
}
function drive(path) {
  const base = path && path !== '/' ? `${path.replace(/\/$/, '')}/` : '/'
  const root = base === '/'
  return {
    adapter: 's3', driveId: 'drive-demo', currentPath: path || '/', permission: 'admin',
    folders: root
      ? [dir(base, '2026 進項發票', '2026-11-26'), dir(base, '2026 銷項發票', '2026-11-26'), dir(base, '401 申報書', '2026-11-14'), dir(base, '薪資與勞健保', '2026-11-05'), dir(base, '公司登記文件', '2026-03-02'), dir(base, '銀行對帳單', '2026-11-03')]
      : [dir(base, '9–10 月', '2026-11-14'), dir(base, '7–8 月', '2026-09-12')],
    files: root
      ? [file(base, '2025 營所稅申報書.pdf', 1843200, '2026-05-28'), file(base, '11 月銀行對帳單.pdf', 612400, '2026-11-27', '北嶼咖啡'), file(base, '財產目錄_2026.xlsx', 88200, '2026-10-30'), file(base, '門市租賃契約.pdf', 2311000, '2026-02-11', '北嶼咖啡'), file(base, '股東名簿.docx', 41200, '2026-03-02'), file(base, '勞保投保名冊.xlsx', 52100, '2026-11-05'), file(base, '10 月銀行對帳單.pdf', 598300, '2026-10-29', '北嶼咖啡'), file(base, '扣繳憑單_2025.zip', 3120000, '2026-01-28'), file(base, '門市招牌照片.jpg', 1420000, '2026-06-17', '北嶼咖啡'), file(base, '公司章程.pdf', 402000, '2026-03-02')]
      : [file(base, '401 申報書_11-12 月（草稿）.pdf', 512000, '2026-11-26'), file(base, '進銷項明細.xlsx', 96400, '2026-11-25')],
    storageInfo: { totalQuota: 107374182400, totalQuotaFormatted: '100 GB', usedSpace: 40802189312, usedSpaceFormatted: '38 GB', remainingSpace: 66571993088, remainingSpaceFormatted: '62 GB', usagePercentage: 38 },
  }
}
const PERMISSION_CATALOG = [
  ['COMPANY_MANAGEMENT', '公司客戶', '檢視與管理公司客戶資料', '客戶經營', true], ['BIZ_REG', '工商設立', '工商登記案件與表單', '客戶經營'], ['COMPANY_TASKS', '收件任務', '建立任務、向客戶收件與審核', '客戶經營'],
  ['CLOUD_DRIVE', '雲端硬碟', '存取客戶的雲端資料夾', '客戶資料'], ['LABOR_INVOICE', '勞報單', '檢視與匯出客戶勞報單', '客戶資料'], ['PAYROLL_VIEW', '薪資紀錄', '檢視客戶薪資與匯出薪資冊', '客戶資料'], ['INVOICE_SETTINGS', '發票設定', '電子發票加值中心憑證', '客戶資料'], ['LINE_SETTINGS', 'LINE 服務', 'LINE 官方帳號與通知', '客戶資料'],
  ['REPORT_UPLOAD', '批次上傳', '401 報表批次上傳與發送', '批次上傳'],
  ['ACCOUNT_MANAGEMENT', '人員管理', '新增與停用成員帳號', '事務所管理', false, true], ['ROLE_MANAGEMENT', '角色管理', '自訂角色與權限', '事務所管理', false, true], ['COMPANY_GROUP', '公司群組', '限制成員可見的公司範圍', '事務所管理', false, true], ['ACCOUNTANT_SETTINGS', '事務所設定', '品牌、通知與基本資料', '事務所管理'], ['SUBSCRIPTION', '訂閱方案', '方案、加購與帳單', '事務所管理', false, true],
].map(([feature, displayName, description, category, required = false, rootOnly = false]) => ({ feature, displayName, description, category, icon: '', routePath: '', required, rootOnly }))

export function resolve(method, path, q) {
  if (method !== 'GET') return { ok: true }
  if (path === '/subscription/current') return SUBSCRIPTION
  if (path === '/subscription/usage') return USAGE
  if (path.startsWith('/subscription/check-feature/')) {
    const feature = path.split('/').pop()
    return { feature, featureName: feature, allowed: true }
  }
  if (path === '/ai-credits') return AI
  if (/^\/accountants\/[^/]+\/companies$/.test(path)) {
    let list = COMPANIES
    const kw = q.get('keyword')
    if (kw) list = list.filter((c) => c.name.includes(kw) || c.taxId.includes(kw))
    return { data: list, meta: { page: 1, take: 20, itemCount: list.length, pageCount: 1, hasPreviousPage: false, hasNextPage: false } }
  }
  const mCo = path.match(/^\/accountants\/[^/]+\/companies\/([^/]+)$/)
  if (mCo) { const c = COMPANIES.find((x) => x.id === mCo[1]) ?? COMPANIES[1]; return { id: c.id, email: c.email, name: c.name, active: c.active, taxId: c.taxId, customerCode: c.customerCode } }
  if (path === '/payment-collection/tasks') return q.get('kind') ? PC_TASKS.filter((t) => t.kind === q.get('kind')) : PC_TASKS
  if (path === '/accounts-receivable') return q.get('status') ? RECEIVABLES.filter((r) => r.status === q.get('status')) : RECEIVABLES
  if (path === '/advance-payments') return q.get('status') ? ADVANCES.filter((r) => r.status === q.get('status')) : ADVANCES
  if (path === '/accounts/sub-accounts') return paged(SUB_ACCOUNTS)
  if (path === '/roles') return paged(ROLES)
  if (path === '/company-groups') return GROUPS
  if (path === '/company-tasks') {
    const st = q.get('status'); const tasks = st ? CTASKS.filter((t) => t.status === st) : CTASKS
    return { tasks, pagination: { total: tasks.length, page: 1, limit: 20, totalPages: 1 } }
  }
  if (path === '/subscription/check-features') return { subscriptionOwnerId: 'demo-user', planName: '專業版', queriedAt: iso('2026-11-29'), features: PLAN.features.map((feature) => ({ feature, featureName: feature, allowed: true })) }
  if (path === '/permissions') return { items: PERMISSION_CATALOG, total: PERMISSION_CATALOG.length }
  if (path === '/company-groups/available-companies') return COMPANIES.map((c) => ({ userId: c.id, nickname: c.name, email: c.email, active: c.active, createdAt: iso('2025-04-01') }))
  if (path === '/company-customers/tax-authorities') return TAX_AUTH
  if (/^\/company-customers\/[^/]+\/profile$/.test(path)) return PROFILE
  if (/^\/company-customers\/[^/]+\/labor-invoices$/.test(path)) {
    const st = q.get('status'); const list = st ? LABOR_INVOICES.filter((x) => x.status === st) : LABOR_INVOICES
    return { data: list, meta: { page: 1, take: 20, itemCount: list.length, pageCount: 1, hasPreviousPage: false, hasNextPage: false } }
  }
  if (/^\/companies\/[^/]+\/payroll-cycles$/.test(path)) return q.get('year') === '2026' ? PAYROLL : []
  if (path === '/cloud-drive/list') return drive(q.get('path'))
  if (path === '/company-tasks/count') return { allCount: 7, editingCount: 5, completedCount: 2, invalidCount: 0 }
  if (path === '/auth/accountant/me') return USER
  if (path === '/permissions/me') return PERMISSIONS
  if (path === '/auth/refresh-token') return { access_token: jwt }
  return undefined
}
