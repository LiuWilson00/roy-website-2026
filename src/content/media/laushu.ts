/**
 * Laushu 勞贖｜雲端記帳事務所（featured，MW-12）的素材清單。事實表：docs/redesign/projects/laushu/facts.md
 * 01–02：未登入就看得到的官網首頁，腳本 tools/capture/projects/_archive-sites.mjs。
 * 11–18（MW-12）：事務所端 React app（使用者主導的 monorepo，origin/main 的乾淨副本）在本機跑，
 *   API 全部由 Playwright 攔下回假資料——虛構的事務所「晴禾記帳士事務所」與 14 間虛構公司、假統編、.example 信箱。
 *   沒有連任何後端。腳本 tools/capture/projects/laushu.mjs＋laushu-mock-api.mjs。產品沒有深色主題，所以是淺色。
 * 注意：`payment-collection` 是「收款任務」頁——React 版在使用者的 monorepo 裡，但後端的收款模組不是他起頭的，caption 只說畫面。
 */
import type { ProjectMedia } from '../schema'

const shot = (
  id: string,
  src: string,
  alt: { zh: string; en: string },
  caption: { zh: string; en: string },
): ProjectMedia['items'][number] => ({
  id,
  kind: 'screenshot',
  src,
  width: 1920,
  height: 1200,
  frame: 'browser',
  alt,
  caption,
  demoData: true,
})

export const laushuMedia: ProjectMedia = {
  slug: 'laushu',
  coverId: 'companies',
  items: [
    shot(
      'companies',
      '/media/projects/laushu/11-companies.webp',
      {
        zh: 'Laushu 事務所版的「公司客戶」列表：深色側欄、搜尋列，表格列出公司名稱、客戶代號、電子郵件、統一編號、勞報單匯出按鈕與帳號狀態；側欄底部是方案用量與 AI 點數',
        en: 'Laushu firm app, "Company clients" list: dark sidebar, search bar and a table of company name, client code, email, tax ID, a labor-report export button and account status; plan usage and AI credits sit at the bottom of the sidebar',
      },
      { zh: '事務所端：客戶總覽（React 版）', en: 'Firm app: client roster (React version)' },
    ),
    shot(
      'company-payroll',
      '/media/projects/laushu/12-company-payroll.webp',
      {
        zh: '客戶詳情頁的「薪資紀錄」分頁：2026 年各月份的薪資卡片，顯示筆數、總額與下載月薪資表的按鈕，上方有年份選單與薪資印領清冊下載',
        en: '"Payroll" tab of a client page: monthly cards for 2026 with headcount, total and a download button, plus a year selector and an annual ledger download',
      },
      { zh: '逐月薪資與報表下載', en: 'Monthly payroll and exports' },
    ),
    shot(
      'cloud-drive',
      '/media/projects/laushu/13-cloud-drive.webp',
      {
        zh: '客戶詳情頁的「雲端硬碟」分頁：六個資料夾（進項發票、銷項發票、401 申報書等）與十個 PDF、XLSX、DOCX、ZIP、JPG 檔案，右上有搜尋、新增資料夾與上傳',
        en: '"Cloud drive" tab of a client page: six folders (purchase invoices, sales invoices, tax filings…) and ten PDF, XLSX, DOCX, ZIP and JPG files, with search, new-folder and upload controls',
      },
      { zh: '雲端硬碟：抽成共用套件的檔案總管', en: 'Cloud drive: the file manager extracted into a shared package' },
    ),
    shot(
      'company-tasks',
      '/media/projects/laushu/14-company-tasks.webp',
      {
        zh: '「收件任務」列表：年份篩選與全部、待處理、已完成、已作廢分頁，表格列出建立日期、收件公司、任務內容、到期日與未完成、已完成、已逾期的狀態標籤',
        en: '"Collection tasks" list: year filter and status tabs, with a table of created date, recipient companies, task, due date and pending / completed / overdue badges',
      },
      { zh: '向客戶批次收件並追蹤進度', en: 'Batch document requests, tracked' },
    ),
    shot(
      'payment-collection',
      '/media/projects/laushu/15-payment-collection.webp',
      {
        zh: '「收款任務」頁：一般收款與 401 收款分頁，表格列出任務名稱、狀態、項目數、總金額、已收款數、回覆進度與到期日',
        en: '"Payment collection" page: general and tax tabs, with a table of task name, status, item count, total amount, paid count, reply progress and due date',
      },
      { zh: '請款任務與收款進度（React 版頁面）', en: 'Billing tasks and payment progress (React page)' },
    ),
    shot(
      'permissions',
      '/media/projects/laushu/16-permissions.webp',
      {
        zh: '「權限管理」頁的人員管理分頁：四個成員帳號，列出名稱、角色、建立與最近登入時間、啟用中或已停用的狀態，以及編輯、刪除按鈕',
        en: '"Permissions" page, members tab: four staff accounts with name, role, created and last-login times, active or disabled status, and edit / delete actions',
      },
      { zh: '成員帳號、角色與公司群組', en: 'Staff accounts, roles and client groups' },
    ),
    {
      id: 'payroll-mobile',
      kind: 'screenshot',
      src: '/media/projects/laushu/17-payroll-mobile.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: {
        zh: '手機寬度下的客戶薪資紀錄：頂列收合成選單按鈕，分頁列可橫向捲動，月份薪資卡片排成單欄',
        en: 'Client payroll at phone width: the top bar collapses to a menu button, tabs scroll horizontally and the monthly cards stack in one column',
      },
      caption: { zh: '手機上的薪資紀錄', en: 'Payroll on mobile' },
      demoData: true,
    },
    {
      id: 'flow-company-detail',
      kind: 'video',
      src: '/media/projects/laushu/18-flow-company-detail.mp4',
      poster: '/media/projects/laushu/18-flow-company-detail.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'browser',
      alt: {
        zh: '錄影：從公司客戶列表點進一間客戶，依序切換匯出勞報單、雲端硬碟、薪資紀錄三個分頁，再回到列表',
        en: 'Recording: opening a client from the list, switching through labor-report export, cloud drive and payroll tabs, then returning to the list',
      },
      caption: { zh: '一間客戶的所有資料都在同一頁', en: 'Everything about one client in one place' },
      demoData: true,
    },
    {
      id: 'landing',
      kind: 'screenshot',
      src: '/media/projects/laushu/01-landing.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: 'Laushu 勞贖官網首頁：打造未來雲端事務所', en: 'Laushu marketing site hero: the cloud office for accounting firms' },
      caption: { zh: '官網首頁', en: 'Marketing site' },
      demoData: true,
    },
    {
      id: 'landing-mobile',
      kind: 'screenshot',
      src: '/media/projects/laushu/02-landing-mobile.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: { zh: 'Laushu 官網首頁（手機版）', en: 'Laushu marketing site hero on mobile' },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '（MW-12 已畫：src/illustrations/themes/laushu.tsx）一疊單據從左側流進中央的「雲端事務所」方塊（等角 30°），右側分流到四個端：事務所、公司客戶、工作者、管理後台；下方一條遷移帶：多個 Vue 站台收斂成一個 React monorepo。',
}
