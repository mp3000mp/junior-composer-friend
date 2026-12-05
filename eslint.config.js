import pluginVue from 'eslint-plugin-vue'
import vueTsEslintConfig from '@vue/eslint-config-typescript'
import pluginVitest from '@vitest/eslint-plugin'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'

export default [
  {
    name: 'app/files-to-lint',
    files: ['**/*.{ts,mts,tsx,vue}'],
  },

  {
    name: 'app/files-to-ignore',
    ignores: ['**/dist/**', '**/dist-ssr/**', '**/coverage/**'],
  },

  ...pluginVue.configs['flat/essential'],
  ...vueTsEslintConfig(),
  
  {
    // src/music is the pure music theory core: no framework, no UI.
    name: 'app/music-is-pure',
    files: ['src/music/**'],
    // No eslint-disable comment can lift the boundary: changing it means changing this file.
    linterOptions: { noInlineConfig: true },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['vue', 'vue-router', '@vue/*', '@vueuse/*', '*.vue'],
              message: 'src/music must stay framework-free: put Vue glue in src/composables.',
            },
            {
              group: [
                '@/*',
                '!@/music',
                '!@/music/**',
                '!@/test-utils',
                '!@/test-utils/**',
                '**/components/**',
                '**/views/**',
                '**/composables/**',
                '**/router/**',
                '**/helpers/**',
              ],
              message: 'src/music must not depend on the app: only on itself.',
            },
          ],
        },
      ],
    },
  },

  {
    ...pluginVitest.configs.recommended,
    files: ['src/**/__tests__/*'],
  },
  skipFormatting,
]
