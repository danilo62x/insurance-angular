const LOCALE_MAP: Record<string, string> = {
  'pt-BR': 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
}

/** Display fiat currency per active i18n language. */
const CURRENCY_BY_LANG: Record<string, 'BRL' | 'USD' | 'EUR'> = {
  'pt-BR': 'BRL',
  en: 'USD',
  es: 'EUR',
}

/**
 * Format a monetary value. Amounts in the mock are authored in BRL; we render
 * with the currency tied to the active language for a localized feel.
 */
export function formatCurrency(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  const currency = CURRENCY_BY_LANG[lang] ?? 'BRL'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

/** Currency without decimals — for large insured amounts / KPIs. */
export function formatCurrencyShort(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  const currency = CURRENCY_BY_LANG[lang] ?? 'BRL'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value)
}

/** Plain compact number, e.g. 1.2K / 3M. */
export function formatCompact(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}

/** Percent with one decimal, e.g. 62.5%. */
export function formatPercent(value: number, lang = 'pt-BR', digits = 1): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  const n = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(value)
  return `${n}%`
}

/** Locale-aware date. */
export function formatDate(iso: string, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso))
}

/** Locale-aware month + year, e.g. "mai. 2025". */
export function formatMonth(iso: string, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(new Date(iso))
}

/** Days from today until the given ISO date (negative = past). */
export function daysUntil(iso: string): number {
  const ms = new Date(iso).getTime() - Date.now()
  return Math.ceil(ms / 86400000)
}

/** Tailwind text color for a loss-ratio value (good < 60, warn < 80, bad). */
export function lossRatioColor(value: number): string {
  if (value < 60) return 'text-success-600 dark:text-success-500'
  if (value < 80) return 'text-warning-600 dark:text-warning-500'
  return 'text-error-600 dark:text-error-500'
}
