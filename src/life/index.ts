/**
 * 宇宙生態與彩蛋的共用介面（MW-19）。居民／機庫／彩蛋只從這裡 import 共用的東西。
 * 不可以 import three；入口 chunk 不可以 import 這個檔（入口只認 ./LifeRoot）。
 */
export * from './types'
export * from './catalog'
export { life, createBus, type LifeBus } from './bus'
export {
  lifeStore,
  createLifeStore,
  sanitize,
  sanitizeName,
  partOf,
  LIFE_STORAGE_KEY,
  type AppearancePatch,
  type LifeStore,
  type StorageLike,
} from './store'
