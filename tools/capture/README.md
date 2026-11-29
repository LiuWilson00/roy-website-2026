# tools/capture — 作品素材擷取（MW-2）

規格來源：`docs/redesign/DESIGN.md` §7（facts.md 格式、內容規則）、§8.1–8.3（截圖／錄影／命名）。

## 安裝

```bash
cd tools/capture && npm install     # 只裝 playwright；獨立於網站的 package.json
```

需要系統有 `ffmpeg`、`ffprobe`、`cwebp`（`brew install ffmpeg webp`）。Chromium 用 Playwright 快取的那份。

## 檔案

| 檔 | 用途 |
|---|---|
| `lib.mjs` | `openPage({kind})`、`shot(page, slug, n, id, {kind})`、`record(...)`、`toWebp`、`toMp4` |
| `convert.mjs` | 把現成的圖／影片轉成規格檔：`node tools/capture/convert.mjs image <src> <slug> <n> <id> [web\|phone]`、`… video <src> <slug> <n> <id> [起始秒] [長度秒]` |
| `audit.mjs` | 稽核 `public/media/projects/`：尺寸、大小、命名、poster、每專案 ≤ 4 MB、素材清單有列到 |
| `projects/<slug>.mjs` | 每個專案的擷取腳本（怎麼起服務、塞什麼 demo 資料寫在檔頭註解） |

## 輸出規格（lib 會自動做到）

| 類型 | 擷取 | 輸出 | 上限 |
|---|---|---|---|
| 網頁／桌面 app | 1440×900 @2x | WebP 1920×1200 | 180 KB |
| 手機 | 390×844 @3x | WebP 780×1688 | 120 KB |
| 錄影 | 1600×1000 | H.264 MP4 30fps 無聲 6–12 秒＋`.poster.webp` | 1.5 MB |

路徑：`public/media/projects/<slug>/<nn>-<id>.webp|mp4`；原始 PNG／webm 在座位根目錄 `worktrees/_sources/_raw/<slug>/`（不進 repo）。

## 規則

- 圖裡**不做**裝置框、陰影、背景；純畫面、直角、滿版。
- 畫面只能有 demo／假資料：沒有真實客戶名、真人姓名、email、電話、金鑰、內部網址。有就用 mock、seed 假資料，或在截圖前用 `page.evaluate` 改掉 DOM 文字。
- 介面語言繁中優先；有深色主題用深色。
- 每專案挑最能說故事的 3–6 張，最多 2 支影片。第一張當封面。
- 別的專案的原始碼只拉到 `worktrees/_sources/<repo>`，不改原 repo、不 push。
