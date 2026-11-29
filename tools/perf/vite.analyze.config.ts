// 分析用：列出入口 chunk 裡各模組群組的 rendered 大小（不寫檔）
import { defineConfig, mergeConfig } from 'vite'
import base from '../../vite.config'

export default mergeConfig(
  base,
  defineConfig({
    build: { write: false },
    plugins: [
      {
        name: 'analyze',
        generateBundle(_o, bundle) {
          for (const c of Object.values(bundle)) {
            if (c.type !== 'chunk' || !c.isEntry) continue
            const g: Record<string, number> = {}
            for (const [id, m] of Object.entries(c.modules)) {
              let key = id.replace(/^\0/, '').replace(/.*\/my-website-2026\//, '')
              if (key.includes('node_modules/')) {
                const p = key.split('node_modules/').pop()!.split('/')
                key = 'nm/' + (p[0].startsWith('@') ? p[0] + '/' + p[1] : p[0])
              } else key = key.split('/').slice(0, 3).join('/')
              g[key] = (g[key] || 0) + m.renderedLength
            }
            console.log('ENTRY', c.fileName, c.code.length)
            Object.entries(g)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 50)
              .forEach(([k, v]) => console.log((v / 1024).toFixed(1).padStart(8), k))
          }
        },
      },
    ],
  }),
)
