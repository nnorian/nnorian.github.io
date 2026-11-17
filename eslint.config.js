import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';

export default [
  { ignores: ['dist/', '.astro/', 'node_modules/', 'public/'] },
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    rules: {
      // Terminal output must use textContent/createElement only (05-spec §2.9, M9).
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: 'Use textContent / createElement (05-spec §2.9).' },
        { property: 'outerHTML', message: 'Use textContent / createElement (05-spec §2.9).' },
      ],
    },
  },
];
