// Domain model for the Insurance (seguros) template — policies, quotes, claims.
// Human-readable labels render via i18n keys (product names, statuses); raw
// values (names, numbers, amounts, dates) live in the mock data / stores.

export type ProductType = 'auto' | 'vida' | 'residencial' | 'saude' | 'viagem'

export interface CoverageItem {
  /** i18n key under products.coverages.* */
  key: string
  /** insured amount / limit for this coverage (BRL), or null for "included" */
  limit: number | null
}

export interface Product {
  type: ProductType
  /** url slug (== type) */
  slug: string
  icon: string
  /** hex accent for cards / chips */
  color: string
  /** monthly premium range, BRL */
  premiumFrom: number
  premiumTo: number
  /** coverage limits shown on the product page */
  coverages: CoverageItem[]
  /** number of benefit bullets available under products.benefits.<type>.* */
  benefits: number
  /** number of FAQ entries under products.faq.<type>.* */
  faqCount: number
}

export type PolicyStatus = 'ativa' | 'pendente' | 'vencida' | 'cancelada'

export interface Installment {
  number: number
  /** ISO date */
  dueDate: string
  amount: number
  paid: boolean
}

export interface Policy {
  id: number
  /** apólice number, e.g. AUT-2024-00123 */
  number: string
  product: ProductType
  clientId: number
  /** ISO date */
  startDate: string
  endDate: string
  status: PolicyStatus
  /** annual premium, BRL */
  premium: number
  /** total insured amount, BRL */
  insuredAmount: number
  installments: Installment[]
  /** i18n coverage keys included on this policy */
  coverages: string[]
}

export type QuoteStage = 'nova' | 'enviada' | 'aceita' | 'recusada'

export interface Quote {
  id: number
  /** quote ref, e.g. COT-2024-0042 */
  ref: string
  product: ProductType
  clientId: number | null
  /** lead name when no client yet */
  leadName: string
  leadEmail: string
  stage: QuoteStage
  /** estimated annual premium, BRL */
  estimatedPremium: number
  insuredAmount: number
  /** ISO date created */
  createdAt: string
  /** free-form product-specific summary (e.g. "Honda Civic 2022") */
  summary: string
}

export type ClaimStatus = 'aberto' | 'analise' | 'aprovado' | 'negado' | 'pago'

export interface ClaimEvent {
  status: ClaimStatus | 'registrado'
  /** ISO date */
  date: string
  /** i18n note key or free text */
  note: string
}

export interface Claim {
  id: number
  /** sinistro number, e.g. SIN-2024-0007 */
  number: string
  policyId: number
  product: ProductType
  clientId: number
  /** i18n key under claims.types.* */
  type: string
  /** ISO date of incident */
  date: string
  /** claimed amount, BRL */
  amount: number
  status: ClaimStatus
  /** mock document names */
  documents: string[]
  /** status timeline */
  timeline: ClaimEvent[]
}

export type ClientKind = 'pf' | 'pj'

export interface Client {
  id: number
  name: string
  kind: ClientKind
  email: string
  phone: string
  /** CPF or CNPJ (masked) */
  document: string
  city: string
  uf: string
  /** ISO date */
  since: string
  avatar?: string
}

export type PaymentKind = 'premio' | 'comissao'
export type PaymentStatus = 'pago' | 'pendente' | 'atrasado'

export interface Payment {
  id: number
  kind: PaymentKind
  policyId: number
  clientId: number
  /** ISO date */
  date: string
  amount: number
  status: PaymentStatus
}

export interface SeriesPoint {
  /** ISO date (month start) */
  date: string
  /** premium written, BRL */
  premium: number
  /** claims paid, BRL */
  claims: number
}

export interface DashboardMetrics {
  activePolicies: number
  totalPremium: number
  openClaims: number
  upcomingRenewals: number
  /** loss ratio percent (claims paid / premium) */
  lossRatio: number
}

// ---- Quote draft (public quote form, persisted) ----------------------------

export interface QuoteDraft {
  product: ProductType
  /** product-specific answers */
  age: number
  /** insured value / vehicle value / property value, BRL */
  insuredAmount: number
  /** coverage tier: basico / intermediario / completo */
  tier: 'basico' | 'intermediario' | 'completo'
  name: string
  email: string
  /** last computed estimate, BRL/year (null = not computed yet) */
  estimate: number | null
}
