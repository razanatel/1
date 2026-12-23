import { defineRouting } from 'next-intl/routing';

// العربية هي اللغة الافتراضية، والإنجليزية واجهة كاملة ثانية
export const routing = defineRouting({
  locales: ['ar', 'en'],
  defaultLocale: 'ar',
});
