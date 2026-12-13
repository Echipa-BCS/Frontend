import { create } from 'zustand';

export type Language = 'ro' | 'en';

const STORAGE_KEY = 'campus_booking_language';

function getStoredLanguage(): Language {
  if (typeof window === 'undefined') return 'ro';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'ro' || raw === 'en') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'ro';
}

function applyLanguageToDom(language: Language): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = language;
}

interface LanguageState {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
}

const initialLanguage = getStoredLanguage();
applyLanguageToDom(initialLanguage);

export const useLanguageStore = create<LanguageState>((set, get) => ({
  language: initialLanguage,

  setLanguage: (language) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore storage errors
    }
    applyLanguageToDom(language);
    set({ language });
  },

  toggleLanguage: () => {
    const next: Language = get().language === 'ro' ? 'en' : 'ro';
    get().setLanguage(next);
  },
}));
