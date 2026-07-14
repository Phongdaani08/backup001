import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';

/**
 * next-intl Server Configuration Request Handler
 *
 * Dynamically resolves the locale using Next.js async headers/cookies (Promise-based)
 * to support instant language switching without prefix-routing.
 */
export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const locale = cookieStore.get('NEXT_LOCALE')?.value || 'en';

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default
  };
});
