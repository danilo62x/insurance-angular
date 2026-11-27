import type { Product, ProductType, QuoteStage } from './types'

/** The 5 insurance product types. Names/descriptions render via i18n keys. */
export const PRODUCTS: Product[] = [
  {
    type: 'auto',
    slug: 'auto',
    icon: 'car',
    color: '#465fff',
    premiumFrom: 89,
    premiumTo: 320,
    coverages: [
      { key: 'collision', limit: 80000 },
      { key: 'theft', limit: 80000 },
      { key: 'thirdParty', limit: 100000 },
      { key: 'glass', limit: null },
      { key: 'roadside', limit: null },
    ],
    benefits: 4,
    faqCount: 4,
  },
  {
    type: 'vida',
    slug: 'vida',
    icon: 'shield-check',
    color: '#12b76a',
    premiumFrom: 39,
    premiumTo: 240,
    coverages: [
      { key: 'death', limit: 300000 },
      { key: 'disability', limit: 300000 },
      { key: 'seriousIllness', limit: 100000 },
      { key: 'funeral', limit: 15000 },
    ],
    benefits: 4,
    faqCount: 4,
  },
  {
    type: 'residencial',
    slug: 'residencial',
    icon: 'home',
    color: '#f79009',
    premiumFrom: 29,
    premiumTo: 180,
    coverages: [
      { key: 'fire', limit: 250000 },
      { key: 'theft', limit: 50000 },
      { key: 'electrical', limit: 20000 },
      { key: 'water', limit: 30000 },
      { key: 'civilLiability', limit: 50000 },
    ],
    benefits: 4,
    faqCount: 4,
  },
  {
    type: 'saude',
    slug: 'saude',
    icon: 'heart-pulse',
    color: '#f04438',
    premiumFrom: 149,
    premiumTo: 890,
    coverages: [
      { key: 'consultations', limit: null },
      { key: 'hospital', limit: 500000 },
      { key: 'exams', limit: null },
      { key: 'dental', limit: 20000 },
    ],
    benefits: 4,
    faqCount: 4,
  },
  {
    type: 'viagem',
    slug: 'viagem',
    icon: 'plane',
    color: '#0ba5ec',
    premiumFrom: 19,
    premiumTo: 160,
    coverages: [
      { key: 'medical', limit: 250000 },
      { key: 'baggage', limit: 8000 },
      { key: 'cancellation', limit: 15000 },
      { key: 'delay', limit: 2000 },
    ],
    benefits: 4,
    faqCount: 4,
  },
]

export function getProduct(type: ProductType): Product {
  return PRODUCTS.find((p) => p.type === type) ?? PRODUCTS[0]
}

export const PRODUCT_TYPES: ProductType[] = PRODUCTS.map((p) => p.type)

// ---- Quote pipeline stages --------------------------------------------------

export interface QuoteStageDef {
  id: QuoteStage
  color: string
}

/** Quote pipeline stages, in order. */
export const QUOTE_STAGES: QuoteStageDef[] = [
  { id: 'nova', color: '#465fff' },
  { id: 'enviada', color: '#f79009' },
  { id: 'aceita', color: '#12b76a' },
  { id: 'recusada', color: '#f04438' },
]

export function getQuoteStage(id: QuoteStage): QuoteStageDef {
  return QUOTE_STAGES.find((s) => s.id === id) ?? QUOTE_STAGES[0]
}

// ---- Premium estimator (public quote form) ----------------------------------

const TIER_FACTOR: Record<'basico' | 'intermediario' | 'completo', number> = {
  basico: 1,
  intermediario: 1.45,
  completo: 1.95,
}

const PRODUCT_BASE: Record<ProductType, { base: number; valueRate: number; ageRate: number }> = {
  auto: { base: 900, valueRate: 0.018, ageRate: 6 },
  vida: { base: 360, valueRate: 0.004, ageRate: 14 },
  residencial: { base: 240, valueRate: 0.0026, ageRate: 1.5 },
  saude: { base: 1500, valueRate: 0.0008, ageRate: 22 },
  viagem: { base: 180, valueRate: 0.0012, ageRate: 3 },
}

/**
 * Deterministic mock premium estimate (annual, BRL) used by the public quote
 * form. Mirrors the same formula the other frameworks should replicate.
 */
export function estimatePremium(input: {
  product: ProductType
  age: number
  insuredAmount: number
  tier: 'basico' | 'intermediario' | 'completo'
}): number {
  const cfg = PRODUCT_BASE[input.product]
  const ageOver25 = Math.max(0, input.age - 25)
  const raw =
    (cfg.base + input.insuredAmount * cfg.valueRate + ageOver25 * cfg.ageRate) * TIER_FACTOR[input.tier]
  return Math.round(raw / 10) * 10
}
