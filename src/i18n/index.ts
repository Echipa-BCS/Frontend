import { useLanguageStore, type Language } from '../store/languageStore';
import { translations, type TranslationDict } from './translations';

export function formatMessage(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`
  );
}

export function getDateLocale(language: Language): string {
  return language === 'en' ? 'en-GB' : 'ro-RO';
}

export function useTranslation(): {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: TranslationDict;
  dateLocale: string;
} {
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const toggleLanguage = useLanguageStore((s) => s.toggleLanguage);

  return {
    language,
    setLanguage,
    toggleLanguage,
    t: translations[language],
    dateLocale: getDateLocale(language),
  };
}
