/**
 * 上流物業（shangliu）擷取用的假 API server —— 給 shangliu.mjs 用，也可單獨跑：
 *
 *   node tools/capture/projects/shangliu-mock-api.mjs            # 聽 4590
 *
 * 只回「公開端點」的假資料（物件搜尋／詳情／精選），資料改寫自 upperclass-api/prisma/seed.ts
 * 的開發用 seed（全是虛構物件與地址）。登入後的畫面由 upperclass-web 內建的 demo fixture
 * （NEXT_PUBLIC_DEMO=1，src/lib/api/mocks/）負責，不會打到這裡。
 * 其餘沒列到的路徑一律回 `{success:true,data:{items:[]}}` 並印出來，方便補洞。
 *
 * 照片：_sources/_raw/shangliu/static/seed/properties/p01..p10.jpg
 * （從 upperclass-api/public/seed/properties 複製的 seed 圖）。
 */
import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { join, normalize } from 'node:path'

export const MOCK_PORT = Number(process.env.SHANGLIU_MOCK_PORT || 4590)
const STATIC_ROOT = process.env.SHANGLIU_STATIC || '/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources/_raw/shangliu/static'
const BASE = `http://localhost:${MOCK_PORT}`

const photo = (n) => `${BASE}/static/seed/properties/p${String(((n - 1) % 10) + 1).padStart(2, '0')}.jpg`
const photos = (start, count) => Array.from({ length: count }, (_, i) => photo(start + i))

const FURN = ['bed', 'wardrobe', 'desk_chair', 'curtains']
const APPL = ['air_conditioner', 'refrigerator', 'water_heater']

const daily = (p) => ({
  leaseType: 'daily', livingRoomCount: 1, bathroomCount: 1, checkInTime: '15:00', checkOutTime: '11:00',
  basicFurniture: FURN, appliances: [...APPL, 'television', 'hair_dryer'],
  bathroom: ['private_bathroom', 'dry_wet_separation'], network: ['wifi', 'smart_tv', 'netflix'],
  security: ['cctv', 'smoke_alarm'], publicFacilities: ['elevator', 'security_guard'],
  identityRestriction: [], genderRestriction: null, ...p,
})
const monthly = (p) => ({
  leaseType: 'monthly', livingRoomCount: 0, bathroomCount: 1, depositMonths: 2, minLeaseMonths: 6,
  earliestMoveInDate: '2026-12-15', basicFurniture: FURN, appliances: [...APPL, 'washing_machine'],
  bathroom: ['private_bathroom'], network: ['wifi'], security: ['cctv', 'fire_extinguisher'],
  publicFacilities: ['elevator'], suitableFor: [], ...p,
})

const RAW = [
  daily({ ps: 1, pc: 6, title: '中山雙連精品套房', city: '台北市', district: '中山區', address: '台北市中山區民生西路 45 號 5F', roadAddress: '台北市中山區民生西路', latitude: 25.0578, longitude: 121.5222, floorArea: 12.5, floor: '5F', totalFloors: 12, roomCount: 1, maxOccupancy: 2, accommodationType: 'hotel', suitableFor: ['tourist', 'couple'], conditions: ['near_mrt', 'immediate_move_in', 'quiet_environment'], dailyRent: 4000, featuredOrder: 1, text: '鄰近捷運雙連站，步行 3 分鐘。設計感裝潢配落地窗，採光通風俱佳；備有獨立衛浴、乾濕分離與智慧電視，商旅與小旅行的首選。' }),
  daily({ ps: 3, pc: 5, title: '信義 101 景觀宅', city: '台北市', district: '信義區', address: '台北市信義區松壽路 9 號 18F', roadAddress: '台北市信義區松壽路', latitude: 25.0359, longitude: 121.5672, floorArea: 22, floor: '18F', totalFloors: 30, roomCount: 2, maxOccupancy: 4, accommodationType: 'apartment', suitableFor: ['tourist', 'family_friendly'], conditions: ['near_mrt', 'balcony', 'newly_renovated'], dailyRent: 5200, featuredOrder: 2, text: '飽覽 101 夜景，高樓層採光極佳。兩房一廳、全新裝潢，步行可達信義商圈與捷運站，適合家庭旅遊與商務長住。' }),
  daily({ ps: 5, pc: 5, title: '大安森林公園旁民宿', city: '台北市', district: '大安區', address: '台北市大安區新生南路二段 30 號 3F', roadAddress: '台北市大安區新生南路二段', latitude: 25.0291, longitude: 121.5345, floorArea: 18, floor: '3F', totalFloors: 7, roomCount: 2, maxOccupancy: 4, accommodationType: 'bnb', suitableFor: ['family_friendly', 'pet_friendly'], conditions: ['pet_allowed', 'cooking_allowed', 'near_market'], dailyRent: 3600, text: '綠意環繞，寵物友善，可開伙，適合親子小住。' }),
  daily({ ps: 7, pc: 5, title: '松山機場商旅間', city: '台北市', district: '松山區', address: '台北市松山區民族東路 100 號 6F', roadAddress: '台北市松山區民族東路', latitude: 25.0625, longitude: 121.551, floorArea: 10, floor: '6F', totalFloors: 10, roomCount: 1, maxOccupancy: 1, accommodationType: 'hotel', suitableFor: ['tourist'], conditions: ['near_mrt', 'immediate_move_in'], dailyRent: 1680, text: '出差過境首選，五分鐘抵達松山機場。' }),
  daily({ ps: 9, pc: 6, title: '逢甲夜市旁團體房', city: '台中市', district: '西屯區', address: '台中市西屯區福星路 200 號 4F', roadAddress: '台中市西屯區福星路', latitude: 24.1791, longitude: 120.6459, floorArea: 35, floor: '4F', totalFloors: 9, roomCount: 3, maxOccupancy: 8, accommodationType: 'bnb', suitableFor: ['tourist', 'family_friendly'], conditions: ['near_market', 'cooking_allowed'], dailyRent: 6800, text: '可住 8 人的大坪數民宿，近逢甲夜市，聚會出遊皆宜。' }),
  daily({ ps: 2, pc: 5, title: '愛河灣設計旅店房', city: '高雄市', district: '前金區', address: '高雄市前金區河東路 10 號 8F', roadAddress: '高雄市前金區河東路', latitude: 22.6273, longitude: 120.2866, floorArea: 14, floor: '8F', totalFloors: 15, roomCount: 1, maxOccupancy: 2, accommodationType: 'hotel', suitableFor: ['couple'], conditions: ['quiet_environment', 'newly_renovated'], dailyRent: 2050, text: '愛河第一排，黃昏河景與市區交通兼得。' }),
  monthly({ ps: 4, pc: 6, title: '信義安和精品兩房', city: '台北市', district: '大安區', address: '台北市大安區安和路二段 100 號 8F', roadAddress: '台北市大安區安和路二段', latitude: 25.0273, longitude: 121.553, floorArea: 32.5, floor: '8F', totalFloors: 14, roomCount: 2, livingRoomCount: 1, bathroomCount: 2, rentalType: 'whole_house', buildingType: 'mansion', genderRestriction: 'none', conditions: ['near_mrt', 'balcony', 'tax_deductible', 'foreigner_allowed'], monthlyRent: 45000, managementFee: 1500, electricityIncluded: false, electricityRatePerUnit: 5, publicElectricityIncluded: false, publicElectricityRatePerUnit: 5, leaseExpiryDate: '2027-12-31', featuredOrder: 3, appliances: [...APPL, 'washing_machine', 'gas_stove'], publicFacilities: ['elevator', 'parking', 'security_guard'], text: '位於信義安和精華地段，生活機能完整，鄰近捷運站僅 3 分鐘步行路程。兩房兩衛附陽台，智慧電表與門禁已建置，水電帳單每月自動結算。' }),
  monthly({ ps: 6, pc: 5, title: '古亭學區獨立套房', city: '台北市', district: '中正區', address: '台北市中正區羅斯福路二段 50 號 4F', roadAddress: '台北市中正區羅斯福路二段', latitude: 25.0265, longitude: 121.5226, floorArea: 8.5, floor: '4F', totalFloors: 5, roomCount: 1, rentalType: 'independent_suite', buildingType: 'apartment', genderRestriction: 'female', identityRestriction: ['student'], conditions: ['near_mrt', 'near_school', 'quiet_environment'], monthlyRent: 13500, managementFee: null, electricityIncluded: false, electricityRatePerUnit: null, publicElectricityIncluded: true, publicElectricityRatePerUnit: null, text: '鄰近大學商圈，代管水電結算單純。' }),
  monthly({ ps: 8, pc: 5, title: '中山國中站雅緻分租', city: '台北市', district: '中山區', address: '台北市中山區復興北路 360 號 7F', roadAddress: '台北市中山區復興北路', latitude: 25.0608, longitude: 121.544, floorArea: 6.8, floor: '7F', totalFloors: 12, roomCount: 1, rentalType: 'shared_suite', buildingType: 'community_building', genderRestriction: 'none', identityRestriction: ['office_worker'], conditions: ['near_mrt', 'elevator_building'], bathroom: ['shared_bathroom'], monthlyRent: 9800, managementFee: 800, electricityIncluded: true, electricityRatePerUnit: null, publicElectricityIncluded: true, publicElectricityRatePerUnit: null, text: '上班族首選，含管理費水電單純，捷運文湖線一分鐘。' }),
  monthly({ ps: 10, pc: 6, title: '民生社區寵物友善整層', city: '台北市', district: '松山區', address: '台北市松山區民生東路五段 80 號 2F', roadAddress: '台北市松山區民生東路五段', latitude: 25.0585, longitude: 121.561, floorArea: 28, floor: '2F', totalFloors: 5, roomCount: 3, livingRoomCount: 1, bathroomCount: 2, rentalType: 'whole_house', buildingType: 'apartment', genderRestriction: 'none', conditions: ['pet_allowed', 'cooking_allowed', 'balcony', 'quiet_environment'], monthlyRent: 38000, managementFee: null, electricityIncluded: false, electricityRatePerUnit: 5.5, publicElectricityIncluded: false, publicElectricityRatePerUnit: null, text: '民生社區綠樹環繞，可養寵物可開伙，整層出租。' }),
  monthly({ ps: 3, pc: 5, title: '西屯精誠商圈套房', city: '台中市', district: '西屯區', address: '台中市西屯區精誠路 88 號 9F', roadAddress: '台中市西屯區精誠路', latitude: 24.1647, longitude: 120.6443, floorArea: 10.2, floor: '9F', totalFloors: 14, roomCount: 1, rentalType: 'independent_suite', buildingType: 'community_building', genderRestriction: 'none', conditions: ['elevator_building', 'parking_available'], monthlyRent: 11000, managementFee: 1000, electricityIncluded: false, electricityRatePerUnit: 5, publicElectricityIncluded: true, publicElectricityRatePerUnit: null, text: '大樓管理嚴謹，含車位選配。' }),
  monthly({ ps: 5, pc: 5, title: '高雄美術館景觀三房', city: '高雄市', district: '鼓山區', address: '高雄市鼓山區美術東二路 66 號 12F', roadAddress: '高雄市鼓山區美術東二路', latitude: 22.6566, longitude: 120.2856, floorArea: 42, floor: '12F', totalFloors: 22, roomCount: 3, livingRoomCount: 2, bathroomCount: 2, rentalType: 'whole_house', buildingType: 'community_building', genderRestriction: 'none', identityRestriction: ['family'], conditions: ['balcony', 'newly_renovated', 'residency_registration', 'subsidy_eligible'], monthlyRent: 32000, managementFee: 2200, electricityIncluded: false, electricityRatePerUnit: 4.5, publicElectricityIncluded: false, publicElectricityRatePerUnit: 4.5, text: '美術館特區高樓景觀宅，可入籍可補助，家庭長住首選。' }),
].map((p, i) => ({ ...p, propertyId: `P${String(i + 1).padStart(6, '0')}`, photos: photos(p.ps, p.pc) }))

const rentOf = (p) => (p.leaseType === 'daily' ? p.dailyRent : p.monthlyRent)

const summary = (p) => ({
  propertyId: p.propertyId, coverPhoto: p.photos[0], title: p.title, leaseType: p.leaseType,
  floorArea: p.floorArea, rentalType: p.rentalType ?? null, accommodationType: p.accommodationType ?? null,
  address: p.roadAddress, rent: rentOf(p), city: p.city, district: p.district, roomCount: p.roomCount,
  maxOccupancy: p.maxOccupancy ?? null, featureTags: p.conditions ?? [],
  genderRestriction: p.genderRestriction ?? null, identityRestriction: p.identityRestriction ?? [],
})

const detail = (p) => ({
  propertyId: p.propertyId, title: p.title, status: 'vacant', leaseType: p.leaseType,
  basicInfo: {
    accommodationType: p.accommodationType ?? null, rentalType: p.rentalType ?? null, buildingType: p.buildingType ?? null,
    city: p.city, district: p.district, address: p.address, roadAddress: p.roadAddress, floorArea: p.floorArea,
    floor: p.floor, totalFloors: p.totalFloors, roomCount: p.roomCount, livingRoomCount: p.livingRoomCount,
    bathroomCount: p.bathroomCount, maxOccupancy: p.maxOccupancy ?? null,
  },
  leaseTerms: {
    type: p.leaseType,
    leaseExpiryDate: p.leaseExpiryDate ?? null,
    dailyRental: p.leaseType === 'daily'
      ? { checkInTime: p.checkInTime, checkOutTime: p.checkOutTime, dailyRent: p.dailyRent, documents: null, insuranceConfirmed: true }
      : null,
    monthlyRental: p.leaseType === 'monthly'
      ? {
          earliestMoveInDate: p.earliestMoveInDate, monthlyRent: p.monthlyRent, depositMonths: p.depositMonths,
          managementFee: p.managementFee ?? null, minLeaseMonths: p.minLeaseMonths,
          electricityIncluded: p.electricityIncluded ?? null, electricityRatePerUnit: p.electricityRatePerUnit ?? null,
          electricityRateReason: null, publicElectricityIncluded: p.publicElectricityIncluded ?? null,
          publicElectricityRatePerUnit: p.publicElectricityRatePerUnit ?? null,
        }
      : null,
  },
  facilities: {
    basicFurniture: p.basicFurniture, appliances: p.appliances, bathroom: p.bathroom, network: p.network,
    security: p.security, conditions: p.conditions ?? [], suitableFor: p.suitableFor ?? [],
    genderRestriction: p.genderRestriction ?? null, identityRestriction: p.identityRestriction ?? [],
  },
  location: { latitude: p.latitude, longitude: p.longitude },
  description: { text: p.text, publicFacilities: p.publicFacilities, photos: p.photos },
})

function route(method, path, q) {
  if (method === 'GET' && path === '/recommendation/featured') {
    // 精選：全部 12 筆輪一遍（首頁一排 4 張，畫面才滿）
    const order = [1, 7, 2, 10, 3, 12, 5, 9]
    return { items: order.map((n) => summary(RAW[n - 1])) }
  }
  if (method === 'GET' && path === '/properties') {
    const lease = q.get('leaseType') === 'monthly' ? 'monthly' : 'daily'
    let items = RAW.filter((p) => p.leaseType === lease)
    if (q.get('city')) items = items.filter((p) => p.city === q.get('city'))
    if (q.get('district')) items = items.filter((p) => p.district === q.get('district'))
    const sort = q.get('sort')
    if (sort === 'rent_asc') items = [...items].sort((a, b) => rentOf(a) - rentOf(b))
    if (sort === 'rent_desc') items = [...items].sort((a, b) => rentOf(b) - rentOf(a))
    return { items: items.map(summary), pagination: { page: 1, perPage: 10, total: items.length, totalPages: 1 } }
  }
  const m = /^\/properties\/(P\d+)$/.exec(path)
  if (method === 'GET' && m) {
    const p = RAW.find((x) => x.propertyId === m[1])
    return p ? detail(p) : null
  }
  return undefined
}

export function startMockApi(port = MOCK_PORT, { quiet = false } = {}) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, BASE)
    const cors = {
      'Access-Control-Allow-Origin': req.headers.origin || '*',
      'Access-Control-Allow-Headers': 'authorization,content-type',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    }
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end() }
    if (url.pathname.startsWith('/static/')) {
      const f = normalize(join(STATIC_ROOT, url.pathname.slice('/static/'.length)))
      if (f.startsWith(STATIC_ROOT) && existsSync(f)) {
        res.writeHead(200, { ...cors, 'Content-Type': 'image/jpeg', 'Cache-Control': 'max-age=3600' })
        return res.end(readFileSync(f))
      }
      res.writeHead(404, cors); return res.end()
    }
    const path = url.pathname.replace(/^\/v1/, '')
    const data = route(req.method, path, url.searchParams)
    res.writeHead(data === null ? 404 : 200, { ...cors, 'Content-Type': 'application/json; charset=utf-8' })
    if (data === null) return res.end(JSON.stringify({ success: false, error: { code: 'NOT_FOUND', message: '找不到此物件' } }))
    if (data === undefined) {
      if (!quiet) console.log(`[mock-api] 未定義 ${req.method} ${url.pathname}${url.search} → 空資料`)
      return res.end(JSON.stringify({ success: true, data: { items: [], pagination: { page: 1, perPage: 10, total: 0, totalPages: 0 } } }))
    }
    res.end(JSON.stringify({ success: true, data }))
  })
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)))
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await startMockApi()
  console.log(`[mock-api] http://localhost:${MOCK_PORT}/v1`)
}
