/**
 * hanaline — 登入後的創作者介面（MW-2，補 11 之後的畫面；01、02 登入頁由另一支腳本負責）
 *
 * 來源：~/Desktop/Projects/Hanaline @ 05ac2dc 的 frontend/（Vite + React + antd + reactflow）。
 *
 * 怎麼起（只起前端，後端完全不起；不動原 repo）：
 *   S=/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources
 *   git clone --local ~/Desktop/Projects/Hanaline $S/Hanaline
 *   cd $S/Hanaline/frontend && pnpm i --ignore-workspace --frozen-lockfile
 *   VITE_API_URL=http://127.0.0.1:4869 npx vite --port 4851 --strictPort
 *     ↑ 一定要給 VITE_API_URL：沒設的話前端預設打正式站 api.hanaline.net。4869 沒有任何服務在聽，
 *       所有請求都由下面的 page.route 攔下來回假資料。
 *   node tools/capture/projects/hanaline-creator.mjs
 *   做完關掉 4851。
 *
 * Mock／假資料（全部在這支腳本裡）：
 *   - 登入：直接塞 localStorage 的 user／access_token／refresh_token／language=zh（前端 authSlice 只看 localStorage.user）
 *   - GET /games、/games/:id、/games/:id/chapters、/games/:id/chapters/:chapterId、
 *     /games/:id/assets、/games/:id/artworks、/game-types、/languages、/countries、/administrative-areas、
 *     /tts/*、/games/:id/tts/*：回虛構的實境解謎遊戲（「大稻埕時光偵探」等）；其餘 API 一律回 200 空物件
 *   - 封面／角色／場景圖：/mock-img/*.svg，由腳本產生的漸層 SVG
 *   - 所有外部網域（Google Maps、字型、GA）一律 abort；沒有進地圖頁
 */
import { openPage, shot, finish } from '../lib.mjs'

const SLUG = 'hanaline'
const BASE = process.env.HANALINE_URL || 'http://localhost:4851'
const API = 'http://127.0.0.1:4869'
const DEBUG = !!process.env.DEBUG
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null
const want = (id) => !ONLY || ONLY.includes(id)

/* ---------- 假圖 ---------- */
const COVERS = {
  dadaocheng: ['#7a2e1d', '#e8a04a', '大稻埕時光偵探'],
  chihkan: ['#5b1220', '#d9544f', '赤崁樓密令'],
  jiufen: ['#1f2a4d', '#f2b84b', '九份山城的最後一封信'],
  lukang: ['#234436', '#c9d27a', '鹿港迷巷：半邊井之謎'],
  tamsui: ['#17425e', '#f08a5d', '淡水紅樓暗號'],
  anping: ['#3b2a57', '#e6a6c7', '安平追想曲'],
  hsinchu: ['#2d3a3a', '#9ad1c4', '竹塹城門夜行'],
  keelung: ['#0f2e3d', '#6fc3df', '雨港密電'],
}
const cover = ([a, b, title]) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
<rect width="800" height="450" fill="url(#g)"/>
<circle cx="640" cy="110" r="70" fill="#fff" opacity=".22"/>
<path d="M0 340 L90 300 L90 250 L150 250 L150 290 L230 260 L230 200 L260 170 L290 200 L290 270 L380 300 L380 230 L470 230 L470 290 L560 250 L560 210 L620 210 L620 270 L800 320 L800 450 L0 450Z" fill="#000" opacity=".32"/>
<path d="M0 390 L800 360 L800 450 L0 450Z" fill="#000" opacity=".28"/>
<text x="48" y="92" font-family="'PingFang TC','Noto Sans TC',sans-serif" font-size="44" font-weight="700" fill="#fff">${title}</text>
<text x="50" y="128" font-family="'PingFang TC',sans-serif" font-size="20" fill="#fff" opacity=".8">實境解謎 · REAL-WORLD PUZZLE</text>
</svg>`
const PEOPLE = { detective: ['#eb2f96', '探'], granny: ['#fa8c16', '嬤'], clerk: ['#13c2c2', '掌'], boy: ['#722ed1', '童'] }
const person = ([c, ch]) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="${c}"/><circle cx="100" cy="78" r="38" fill="#fff" opacity=".9"/><path d="M30 200c0-50 30-78 70-78s70 28 70 78z" fill="#fff" opacity=".9"/><text x="100" y="92" text-anchor="middle" font-family="'PingFang TC',sans-serif" font-size="40" font-weight="700" fill="${c}">${ch}</text></svg>`
const img = (name) => `${API}/mock-img/${name}.svg`

/* ---------- 假資料 ---------- */
const USER = { userId: 'creator-demo', username: 'demo-creator', isVerified: true, isAdmin: false }
const GAMES = [
  ['g-dadaocheng', 'dadaocheng', '一封 1923 年沒寄出的茶行信件，帶你走進迪化街的騎樓、碼頭與霞海城隍廟，找出失蹤的掌櫃。', true],
  ['g-chihkan', 'chihkan', '赤崁樓石碑下藏著一道密令。破解九隻贔屭的排列順序，在日落前把訊息送到大井頭。', true],
  ['g-jiufen', 'jiufen', '礦工留下的最後一封信被拆成五段，散落在豎崎路的階梯與茶樓之間。', true],
  ['g-lukang', 'lukang', '摸乳巷、九曲巷、半邊井——三條巷子三道謎題，只有走對方向的人能看見答案。', true],
  ['g-tamsui', 'tamsui', '紅樓窗台上的燈號每晚都在變。對照老街的洋行門牌，解出船期。', false],
  ['g-anping', 'anping', '沿著安平老街的劍獅找線索，拼回一首被遺忘的歌。', true],
  ['g-hsinchu', 'hsinchu', '東門城的護城河邊，夜裡才會出現的第二條路線。', false],
  ['g-keelung', 'keelung', '雨天限定章節：港邊電報局的密電只在下雨時能被讀懂。', false],
].map(([id, key, description, pub]) => ({ id, name: COVERS[key][2], description, coverImage: { id: `cover-${key}`, url: img(`cover-${key}`) }, public: pub }))

const gameDetail = (id) => {
  const g = GAMES.find((x) => x.id === id) || GAMES[0]
  return {
    ...g, author: 'Hanaline 示範工作室', bgMusic: { id: 'a-bgm', name: '茶行午後（背景音樂）.mp3' },
    bgImage: { id: 'i-street', url: img('cover-dadaocheng') },
    gpsLocation: null, gpsLatitude: null, gpsLongitude: null,
    gameTypeId: 1, gameType: { id: 1, code: 'interactive_game', name: '互動遊戲' },
    primaryLanguageId: 1, primaryLanguage: { id: 1, code: 'zh-TW', name: '繁體中文' },
    administrativeAreaId: null, administrativeArea: null, creatorId: USER.userId, creator: null,
  }
}

const marker = { type: 'arrowclosed', color: '#252525', width: 20, height: 20 }
const edge = (source, target, sourceHandle) => ({
  id: `e-${source}-${sourceHandle ?? ''}-${target}`, source, target, sourceHandle: sourceHandle ?? null, targetHandle: null, type: 'buttonedge', markerEnd: marker,
})

// 遊戲層：章節流程
const CH = [
  ['ch1', 'normal', '第一章　茶行裡的舊信'],
  ['ch2', 'normal', '第二章　騎樓下的暗號'],
  ['ch3', 'normal', '第三章　城隍廟前的籤詩'],
  ['ch4', 'normal', '第四章　碼頭邊的貨單'],
  ['ch5', 'normal', '第五章　永樂市場的布紋'],
  ['ch6', 'ending', '終章　掌櫃的去向'],
]
const chapters = {
  nodes: [
    { id: 'start', type: 'startNode', position: { x: 0, y: 70 }, data: { label: '遊戲開始' } },
    ...CH.map(([id, type, chapterName], i) => ({
      id, type: 'chapterNode', position: { x: 180 + (i % 3) * 420, y: i < 3 ? 0 : 290 },
      data: { type, chapterName, hideSource: type === 'ending' },
    })),
  ],
  edges: [edge('start', 'ch1'), ...CH.slice(0, -1).map(([id], i) => edge(id, CH[i + 1][0]))],
}

// 章節層：劇情／問答／提示節點
const clip = (id, who, pos, text, extra = {}) => ({
  id, personId: who ? `p-${who}` : '', personImg: who ? img(`person-${who}`) : '', personPosition: pos,
  backgroundImgId: 'i-teahouse', backgroundImg: img('cover-dadaocheng'), dialogueText: text,
  audioId: '', audioName: '', audioType: 'media', ...extra,
})
const ans = (id, operator, answer, gps = {}) => ({
  id, operator, answer, gps: { lat: '', lng: '', triggerDistance: '', ...gps }, qrCode: { data: '', url: '' },
})
const chapterDetail = {
  nodes: [
    { id: 'c-start', type: 'startNode', position: { x: 0, y: 150 }, data: { label: '章節開始' } },
    {
      id: 's1', type: 'storyNode', position: { x: 100, y: 60 },
      data: {
        type: 'chapter',
        storyClips: [
          clip('s1a', 'granny', 'left', '少年仔，這封信在茶箱底下壓了一百年，收件人寫的是「永樂町　林掌櫃」。', {
            audioType: 'tts', audioId: 'TTS_s1a', audioName: 'TTS · 阿嬤（台灣華語）', ttsLanguage: 'cmn-TW', ttsProvider: 'google', ttsVoice: 'cmn-TW-Wavenet-A',
            ttsNarrationContent: '少年仔，這封信在茶箱底下壓了一百年，收件人寫的是「永樂町　林掌櫃」。',
          }),
          clip('s1b', 'detective', 'right', '信封上的郵戳只蓋了一半……先從茶行門口的招牌找起吧。'),
          clip('s1c', 'clerk', 'left', '招牌上的字，由右往左唸才對喔。'),
        ],
      },
    },
    {
      id: 'q1', type: 'qaNode', position: { x: 470, y: 0 },
      data: {
        type: 'qa', qaType: 'choice', defaultHintText: '招牌上寫著哪三個字？',
        storyClips: [clip('q1a', 'detective', 'right', '茶行的招牌上寫著哪三個字？')],
        answers: [ans('a1', '=', '有記茶'), ans('a2', '=', '新芳春'), ans('a3', 'else', '')],
      },
    },
    { id: 'm1', type: 'messageNode', position: { x: 840, y: 420 }, data: { type: 'message', message: '再靠近一點，注意第二個字的部首是「艸」。' } },
    {
      id: 's2', type: 'storyNode', position: { x: 840, y: 20 },
      data: { type: 'chapter', storyClips: [clip('s2a', 'clerk', 'left', '答對了。掌櫃失蹤那天，最後一批貨是從大稻埕碼頭上船的。'), clip('s2b', 'boy', 'right', '我帶你們去！從這條巷子穿過去最快。')] },
    },
    {
      id: 'q2', type: 'qaNode', position: { x: 1210, y: 0 },
      data: {
        type: 'qa', qaType: 'gps', defaultHintText: '走到碼頭邊的老貨棧',
        storyClips: [clip('q2a', 'boy', 'right', '走到碼頭邊的貨棧，手機會震動一下。')],
        answers: [ans('b1', '=', '', { lat: '25.0568', lng: '121.5077', triggerDistance: '30' })],
      },
    },
    { id: 'end', type: 'endNode', position: { x: 1580, y: 40 }, data: { type: 'chapter_end', chapterName: '第二章　騎樓下的暗號', hideSource: true, title: '下一章節' } },
  ],
  edges: [
    edge('c-start', 's1'), edge('s1', 'q1'), edge('q1', 's2', '0'), edge('q1', 'm1', '1'), edge('q1', 'm1', '2'),
    edge('s2', 'q2'), edge('q2', 'end', '0'),
  ],
}

const meta = (n) => ({ page: 1, take: 50, itemCount: n, pageCount: 1, hasPreviousPage: false, hasNextPage: false })
const ASSETS = [
  ...Object.keys(PEOPLE).map((k) => ({ id: `p-${k}`, type: 'image', name: { detective: '偵探', granny: '茶行阿嬤', clerk: '掌櫃', boy: '報童' }[k] + '.png', url: img(`person-${k}`) })),
  { id: 'i-teahouse', type: 'image', name: '茶行內景.jpg', url: img('cover-dadaocheng') },
  { id: 'i-pier', type: 'image', name: '大稻埕碼頭.jpg', url: img('cover-tamsui') },
  { id: 'a-bgm', type: 'audio', name: '茶行午後（背景音樂）.mp3', url: `${API}/mock-audio/bgm.mp3` },
  { id: 'a-bell', type: 'audio', name: '廟埕鐘聲.mp3', url: `${API}/mock-audio/bell.mp3` },
]

const unhandled = new Set()
async function mock(context) {
  await context.route('**/*', (route) => {
    const u = new URL(route.request().url())
    if (u.hostname === 'localhost') return route.continue()
    if (u.origin !== API) return route.abort()
    const p = u.pathname
    const method = route.request().method()
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) })
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })
    let m
    if ((m = p.match(/^\/mock-img\/(cover|person)-(\w+)\.svg$/))) {
      const svg = m[1] === 'cover' ? cover(COVERS[m[2]] || COVERS.dadaocheng) : person(PEOPLE[m[2]] || PEOPLE.detective)
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: svg })
    }
    if (p.startsWith('/mock-audio/')) return route.fulfill({ status: 200, contentType: 'audio/mpeg', body: '' })
    if (method === 'GET') {
      if (p === '/games') {
        const kw = u.searchParams.get('name')
        return json(kw ? GAMES.filter((g) => g.name.includes(kw)) : GAMES)
      }
      if ((m = p.match(/^\/games\/([\w-]+)$/))) return json(gameDetail(m[1]))
      if (/^\/games\/[\w-]+\/chapters$/.test(p)) return json(chapters)
      if (/^\/games\/[\w-]+\/chapters\/[\w-]+$/.test(p)) return json(chapterDetail)
      if (/^\/games\/[\w-]+\/assets$/.test(p)) {
        const t = u.searchParams.get('type')
        const list = ASSETS.filter((a) => !t || t === 'all' || a.type === t)
        return json({ data: list, meta: meta(list.length) })
      }
      if (/^\/games\/[\w-]+\/artworks/.test(p)) return json({ data: [], meta: meta(0) })
      if (p === '/game-types') return json([{ id: 1, code: 'interactive_game', name: '互動遊戲' }, { id: 2, code: 'audio_guide', name: '語音導覽' }])
      if (p === '/languages') return json([{ id: 1, code: 'zh-TW', name: '繁體中文' }, { id: 2, code: 'en', name: 'English' }, { id: 3, code: 'ja', name: '日本語' }])
      if (p === '/countries') return json([{ id: 1, code: 'TW', name: '台灣' }])
      if (p.startsWith('/administrative-areas')) return json([{ id: 1, name: '臺北市' }, { id: 2, name: '臺南市' }, { id: 3, name: '新北市' }])
      if (p === '/tts/voice-languages') return json({ success: true, data: [{ provider: 'google', language: 'cmn-TW', displayName: '中文（台灣）' }, { provider: 'google', language: 'en-US', displayName: 'English (US)' }, { provider: 'google', language: 'ja-JP', displayName: '日本語' }] })
      if (p.includes('/tts/languages')) return json({ success: true, data: ['cmn-TW', 'en-US', 'ja-JP'] })
      if (p.includes('/tts/voices')) return json({ success: true, data: [
        { voiceAlias: 'cmn-TW-Wavenet-A', voiceName: '溫暖女聲 A', gender: 'female', language: 'cmn-TW', accent: '', description: '' },
        { voiceAlias: 'cmn-TW-Wavenet-B', voiceName: '沉穩男聲 B', gender: 'male', language: 'cmn-TW', accent: '', description: '' }] })
      if (p === '/tts/usage-limit') return json({ success: true, message: 'ok', data: { dailyLimit: 50, usedToday: 12, remainingToday: 38, isLimitReached: false, resetTime: '2026-01-01T16:00:00.000Z' } })
      if (p.includes('/tts/status/')) return json({ success: true, data: { audioId: p.split('/').pop(), status: 'completed', fileUrl: `${API}/mock-audio/tts.mp3`, duration: 6.4 } })
    }
    unhandled.add(`${method} ${p}${u.search}`)
    return json(method === 'GET' ? {} : { message: 'ok' })
  })
  await context.addInitScript((user) => {
    localStorage.setItem('user', JSON.stringify(user))
    localStorage.setItem('access_token', 'demo-access-token')
    localStorage.setItem('refresh_token', 'demo-refresh-token')
    localStorage.setItem('language', 'zh')
  }, USER)
}

const { browser, context, page } = await openPage({ kind: 'web', colorScheme: 'light' })
page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 200)))
if (DEBUG) page.on('console', (m) => m.type() === 'error' && console.log('[console]', m.text().slice(0, 200)))
await mock(context)

// 頁尾寫死的公司名改成中性字樣（真實公司名不入鏡）
const scrub = () => page.evaluate(() => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = w.nextNode(); n; n = w.nextNode()) if (/copyright/i.test(n.nodeValue)) n.nodeValue = '© Hanaline Creator Platform'
})
const fit = async () => {
  await page.waitForTimeout(1200)
  const b = page.locator('.react-flow__controls-fitview')
  for (let i = 0; i < 2; i++) { if (await b.count()) await b.first().click(); await page.waitForTimeout(500) }
  await scrub()
}

if (want('game-list')) {
  await page.goto(`${BASE}/creator/games`, { waitUntil: 'networkidle' })
  await page.waitForSelector('text=大稻埕時光偵探')
  await scrub()
  await shot(page, SLUG, 11, 'game-list', { settleMs: 800 })
}

if (want('chapter-flow')) {
  await page.goto(`${BASE}/creator/games/g-dadaocheng/editor`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.react-flow__node')
  await fit()
  await shot(page, SLUG, 12, 'chapter-flow', { settleMs: 800 })
}

if (want('node-graph') || want('qa-editor') || want('story-editor')) {
  await page.goto(`${BASE}/creator/games/g-dadaocheng/editor/chapter/ch1`, { waitUntil: 'networkidle' })
  await page.waitForSelector('.react-flow__node-qaNode')
  await fit()
  if (want('node-graph')) await shot(page, SLUG, 13, 'node-graph', { settleMs: 800 })

  for (const [n, id, sel] of [[14, 'story-editor', '.react-flow__node-storyNode'], [15, 'qa-editor', '.react-flow__node-qaNode']]) {
    if (!want(id)) continue
    try {
      const node = page.locator(sel).first()
      const btn = node.locator('button', { hasText: /編\s*輯/ })
      if (await btn.count()) await btn.first().click()
      else await node.dblclick()
      await page.waitForSelector('.ant-modal-content, .ant-drawer-content', { timeout: 5000 })
      await page.waitForTimeout(1200)
      await shot(page, SLUG, n, id, { settleMs: 600 })
      await page.keyboard.press('Escape')
      await page.waitForTimeout(600)
      const cancel = page.locator('.ant-modal-confirm-btns button').last()
      if (await cancel.count()) await cancel.click().catch(() => {})
      await page.waitForTimeout(400)
    } catch (e) {
      console.log(`[skip] ${id}: ${e.message.split('\n')[0]}`)
    }
  }
}

if (unhandled.size) console.log('[unhandled API → 回空物件]\n  ' + [...unhandled].join('\n  '))
await finish(browser)
