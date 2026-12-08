/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { heroBootScript } from './src/sectors/launch/staticHtml'

/**
 * 兩個頁面：`index.html`＝單頁履歷式首頁（src/home，不載 3D）；`voyage.html`＝3D 深空航行版（src/main.tsx）。
 * MW-9 的 Hero 靜態 HTML 與延後入口只套在航行版。
 */
const isVoyage = (path: string) => path.endsWith('/voyage.html')

/** MW-9：把 Hero 的靜態 HTML 寫進 index.html（手機 LCP 不用等 JS）。見 src/sectors/launch/staticHtml.ts */
function heroStaticHtml(): Plugin {
  return {
    name: 'hero-static-html',
    transformIndexHtml(html, ctx) {
      if (!isVoyage(ctx.path)) return html
      if (!html.includes('<!--hero-static-->')) throw new Error('index.html 少了 <!--hero-static--> 標記')
      return html.replace('<!--hero-static-->', () => `<script>${heroBootScript()}</script>`)
    },
  }
}

/**
 * MW-9：production 的入口 JS 等靜態 Hero 被瀏覽器記成 LCP 之後才執行；下載照樣一開始就用 modulepreload 抓。
 * 順序：靜態 Hero 顯示（`window.__heroReady`：首屏字體載完，最多 1.5 秒）→ 瀏覽器回報 LCP entry（最多 500ms；
 * 不支援 LCP 的瀏覽器等一次繪製）→ 執行入口。
 * - 不等繪製：JS 一下載完就在第一次繪製前跑完、React 把靜態 Hero 換掉。
 * - 只等繪製不等 LCP entry：Chrome 要等那一幀呈現完才登記 LCP，入口 JS 是一個長任務、在登記前就把節點換掉，
 *   候選被丟掉，LCP 又變成 React 那份（算在 JS 之後）。
 */
function deferEntryUntilPaint(): Plugin {
  return {
    name: 'defer-entry-until-paint',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!isVoyage(ctx.path)) return html
        const re = /<script type="module" crossorigin src="([^"]+)"><\/script>/g
        const srcs = [...html.matchAll(re)].map((m) => m[1])
        if (srcs.length !== 1) throw new Error(`deferEntryUntilPaint：預期 1 個入口 script，找到 ${srcs.length} 個`)
        const src = JSON.stringify(srcs[0])
        const loader =
          `<script>(function(){function go(){var s=document.createElement('script');s.type='module';s.crossOrigin='';s.src=${src};document.head.appendChild(s)}` +
          `if(document.hidden||!window.requestAnimationFrame||!window.Promise){go();return}` +
          `function painted(){requestAnimationFrame(function(){setTimeout(go,0)})}` +
          `function lcp(){var P=window.PerformanceObserver,done=false,o;` +
          `if(!P||!P.supportedEntryTypes||P.supportedEntryTypes.indexOf('largest-contentful-paint')<0){painted();return}` +
          `function once(){if(done)return;done=true;if(o)o.disconnect();setTimeout(go,0)}setTimeout(once,500);` +
          `o=new P(function(list){var es=list.getEntries();for(var i=0;i<es.length;i++){var el=es[i].element;if(el&&el.closest&&el.closest('.launch__copy'))once()}});` +
          `o.observe({type:'largest-contentful-paint',buffered:true})}` +
          `Promise.resolve(window.__heroReady).then(lcp)})()</script>`
        return html
          .replace(re, () => '')
          .replace('</body>', () => `${loader}\n  </body>`)
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), heroStaticHtml(), deferEntryUntilPaint()],
  build: {
    // 3D chunk（three＋R3F）本來就大，是 lazy 載入的；預算見 DESIGN.md §9.4
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      input: { main: fileURLToPath(new URL('./index.html', import.meta.url)), voyage: fileURLToPath(new URL('./voyage.html', import.meta.url)) },
      output: {
        // 作品摘要只給 works／belt（延後載入的區域）與 case study 用：獨立一包，不要被併回入口 chunk
        manualChunks: (id) => (/src\/content\/(catalog\.ts|generated\/summary\.json)/.test(id) ? 'catalog' : undefined),
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
