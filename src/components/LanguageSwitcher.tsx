'use client';

import { usePathname, useRouter } from 'next/navigation';
import { locales, localeLabels, Locale } from '@/i18n/config';
import { Globe } from 'lucide-react';

export default function LanguageSwitcher({ currentLocale }: { currentLocale: Locale }) {
  const router = useRouter();
  const pathname = usePathname();

  const switchLocale = (newLocale: Locale) => {
    // Remove current locale from pathname
    const pathnameWithoutLocale = pathname.replace(/^\/(zh|en)/, '') || '/';
    router.push(`/${newLocale}${pathnameWithoutLocale}`);
  };

  return (
    <div className="relative group">
      <button className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10 transition-colors">
        <Globe className="w-4 h-4" />
        <span className="text-sm">{localeLabels[currentLocale]}</span>
      </button>
      
      <div className="absolute right-0 top-full mt-2 py-2 bg-white rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all min-w-[120px]">
        {locales.map((locale) => (
          <button
            key={locale}
            onClick={() => switchLocale(locale)}
            className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-100 transition-colors ${
              locale === currentLocale ? 'text-pink-500 font-medium' : 'text-gray-700'
            }`}
          >
            {localeLabels[locale]}
          </button>
        ))}
      </div>
    </div>
  );
}
