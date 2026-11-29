import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

// 改版鏈的 lint 閘門（MW-1 補上；之後由 MW-3 擁有）。
// docs/、worktrees/、dist/ 不是產品程式碼，不 lint。
export default tseslint.config(
  { ignores: ['dist', 'docs', 'worktrees', 'public', 'node_modules'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // 底線開頭＝刻意不用；catch (err) 不強迫使用
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
      '@typescript-eslint/no-empty-object-type': ['error', { allowInterfaces: 'with-single-extends' }],
    },
  },
  {
    // three／R3F 只能出現在 lazy 的 3D chunk：引擎的 scene/、區域的 Scene 檔、MW-4 的 assets3d/。
    // 其他地方 import 會把 three 拉進首屏（預算 160KB gz，DESIGN.md §9.4）。
    files: ['src/**/*.{ts,tsx}'],
    // src/life/scene/**（MW-19 加）：宇宙居民的 3D，從 engine/scene 以 lazy() 掛上
    ignores: ['src/engine/scene/**', 'src/assets3d/**', 'src/sectors/*/Scene.tsx', 'src/sectors/*/scene/**', 'src/life/scene/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['three', 'three/*', '@react-three/*', 'postprocessing'],
              message: '3D 的 import 只能放在 src/engine/scene/、src/assets3d/、src/life/scene/、src/sectors/<id>/Scene.tsx 或 scene/（見 docs/redesign/ENGINE.md）。',
            },
          ],
        },
      ],
    },
  },
  {
    // 區域的 index.tsx 預設匯出一個 SectorModule 物件（不是元件），這條規則不適用
    files: ['src/sectors/*/index.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
)
