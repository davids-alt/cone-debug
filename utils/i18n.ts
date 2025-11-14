import pt_CV from '@/locales/pt_CV.json';
import pt from '@/locales/pt.json';

type Language = 'pt_CV' | 'pt';

const translations: Record<Language, Record<string, any>> = {
  pt_CV,
  pt,
};

let currentLanguage: Language = 'pt_CV';

export const setLanguage = (lang: Language) => {
  if (lang in translations) {
    currentLanguage = lang;
  }
};

export const getLanguage = (): Language => currentLanguage;

export const t = (key: string, params?: Record<string, string>): string => {
  const keys = key.split('.');
  let value: any = translations[currentLanguage];

  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      return key;
    }
  }

  if (typeof value !== 'string') {
    return key;
  }

  if (params) {
    let result = value;
    for (const [paramKey, paramValue] of Object.entries(params)) {
      result = result.replace(`{{${paramKey}}}`, paramValue);
    }
    return result;
  }

  return value;
};
