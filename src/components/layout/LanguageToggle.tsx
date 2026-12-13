import { Globe } from 'lucide-react';
import { useTranslation } from '../../i18n';

interface LanguageToggleProps {
  className?: string;
}

export default function LanguageToggle({ className = '' }: LanguageToggleProps) {
  const { language, toggleLanguage, t } = useTranslation();
  const isRo = language === 'ro';

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={isRo ? t.lang.switchToEnAria : t.lang.switchToRoAria}
      title={t.lang.title}
      className={`inline-flex items-center justify-center gap-1.5 p-2 sm:px-2.5 sm:py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-xs font-semibold cursor-pointer ${className}`}
    >
      <Globe className="w-4 h-4 text-slate-600 dark:text-slate-300" />
      <span>{isRo ? 'RO' : 'EN'}</span>
    </button>
  );
}
