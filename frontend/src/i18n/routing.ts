import {defineRouting} from 'next-intl/routing';
 
export const routing = defineRouting({
  // A list of all locales that are supported
  locales: ['en', 'am'],
 
  // Used when no locale matches
  defaultLocale: 'en',

  // English only for visitors: no language switcher, so don't redirect by browser
  // language or a remembered choice. /am addresses still work if opened directly.
  localeDetection: false
});