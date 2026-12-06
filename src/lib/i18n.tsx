import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'bn' | 'en';
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Bangla first, English second: t('বাংলা', 'English'). */
  t: (bn: string, en: string) => string;
  /** Digits in the current language. */
  d: (v: string | number) => string;
  money: (v: number, decimals?: boolean) => string;
  num: (v: number) => string;
}

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('ma_lang') === 'en' ? 'en' : 'bn'));
  const setLang = useCallback((l: Lang) => { localStorage.setItem('ma_lang', l); setLangState(l); }, []);
  const value = useMemo<I18n>(() => {
    const d = (v: string | number) => (lang === 'bn' ? String(v).replace(/\d/g, (c) => BN_DIGITS[+c]) : String(v));
    const fmt = (v: number, dec: boolean) =>
      v.toLocaleString('en-US', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 });
    return {
      lang, setLang, d,
      t: (bn, en) => (lang === 'bn' ? bn : en),
      money: (v, dec = false) => d(`৳ ${v < 0 ? '−' : ''}${fmt(Math.abs(v), dec)}`),
      num: (v) => d(Number.isInteger(v) ? String(v) : v.toFixed(1)),
    };
  }, [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const c = useContext(Ctx);
  if (!c) throw new Error('I18nProvider missing');
  return c;
}

const MONTHS_BN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function monthLabel(month: string, lang: Lang): string {
  const [y, m] = month.split('-');
  const name = (lang === 'bn' ? MONTHS_BN : MONTHS_EN)[+m - 1];
  return `${name} ${lang === 'bn' ? y.replace(/\d/g, (c) => BN_DIGITS[+c]) : y}`;
}

export const CATEGORY_BN: Record<string, [string, string]> = {
  rice: ['চাল', 'Rice'], fish: ['মাছ', 'Fish'], chicken: ['মুরগি', 'Chicken'], beef: ['গরু', 'Beef'],
  egg: ['ডিম', 'Egg'], oil: ['তেল', 'Oil'], potato: ['আলু', 'Potato'], onion: ['পেঁয়াজ', 'Onion'],
  garlic: ['রসুন', 'Garlic'], vegetables: ['সবজি', 'Vegetables'], dal: ['ডাল', 'Dal'], spices: ['মসলা', 'Spices'],
  milk: ['দুধ', 'Milk'], gas: ['গ্যাস', 'Gas'], other: ['অন্যান্য', 'Other'],
  fishMeat: ['মাছ/মাংস', 'Fish/Meat'], oilSpices: ['তেল/মসলা', 'Oil/Spices'],
};
