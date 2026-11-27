import { daysUntil } from '@app/lib/format'
import type {
  Claim,
  ClaimStatus,
  Client,
  DashboardMetrics,
  Payment,
  Policy,
  PolicyStatus,
  ProductType,
  Quote,
  QuoteStage,
  SeriesPoint,
} from './types'

// ---- Policy filtering -------------------------------------------------------

export interface PolicyFilters {
  query: string
  product: ProductType | ''
  status: PolicyStatus | ''
}

export const EMPTY_POLICY_FILTERS: PolicyFilters = { query: '', product: '', status: '' }

export function filterPolicies(list: Policy[], clients: Client[], f: PolicyFilters): Policy[] {
  const q = f.query.trim().toLowerCase()
  const nameOf = (id: number) => clients.find((c) => c.id === id)?.name.toLowerCase() ?? ''
  return list.filter((p) => {
    if (f.product && p.product !== f.product) return false
    if (f.status && p.status !== f.status) return false
    if (q && !(p.number.toLowerCase().includes(q) || nameOf(p.clientId).includes(q))) return false
    return true
  })
}

// ---- Claim filtering --------------------------------------------------------

export interface ClaimFilters {
  query: string
  product: ProductType | ''
  status: ClaimStatus | ''
}

export const EMPTY_CLAIM_FILTERS: ClaimFilters = { query: '', product: '', status: '' }

export function filterClaims(list: Claim[], clients: Client[], f: ClaimFilters): Claim[] {
  const q = f.query.trim().toLowerCase()
  const nameOf = (id: number) => clients.find((c) => c.id === id)?.name.toLowerCase() ?? ''
  return list.filter((c) => {
    if (f.product && c.product !== f.product) return false
    if (f.status && c.status !== f.status) return false
    if (q && !(c.number.toLowerCase().includes(q) || nameOf(c.clientId).includes(q))) return false
    return true
  })
}

// ---- Quotes grouped by pipeline stage --------------------------------------

export function quotesByStage(list: Quote[]): Record<QuoteStage, Quote[]> {
  const grouped: Record<QuoteStage, Quote[]> = { nova: [], enviada: [], aceita: [], recusada: [] }
  for (const q of list) grouped[q.stage].push(q)
  return grouped
}

// ---- Pagination -------------------------------------------------------------

export function paginate<T>(list: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize
  return list.slice(start, start + pageSize)
}

// ---- Lookups ----------------------------------------------------------------

export function clientName(clients: Client[], id: number | null): string {
  if (id == null) return '—'
  return clients.find((c) => c.id === id)?.name ?? '—'
}

export function policyNumber(policies: Policy[], id: number): string {
  return policies.find((p) => p.id === id)?.number ?? '—'
}

export function policiesForClient(policies: Policy[], clientId: number): Policy[] {
  return policies.filter((p) => p.clientId === clientId)
}

export function claimsForClient(claims: Claim[], clientId: number): Claim[] {
  return claims.filter((c) => c.clientId === clientId)
}

export function claimsForPolicy(claims: Claim[], policyId: number): Claim[] {
  return claims.filter((c) => c.policyId === policyId)
}

// ---- Dashboard metrics ------------------------------------------------------

const OPEN_CLAIM_STATUSES: ClaimStatus[] = ['aberto', 'analise']

/** Renewals are policies expiring within `days` and still active. */
export function upcomingRenewals(policies: Policy[], days = 45): Policy[] {
  return policies
    .filter((p) => p.status === 'ativa' && daysUntil(p.endDate) >= 0 && daysUntil(p.endDate) <= days)
    .sort((a, b) => +new Date(a.endDate) - +new Date(b.endDate))
}

export function metrics(policies: Policy[], claims: Claim[]): DashboardMetrics {
  const active = policies.filter((p) => p.status === 'ativa')
  const totalPremium = active.reduce((s, p) => s + p.premium, 0)
  const open = claims.filter((c) => OPEN_CLAIM_STATUSES.includes(c.status))
  const paidClaims = claims
    .filter((c) => c.status === 'pago' || c.status === 'aprovado')
    .reduce((s, c) => s + c.amount, 0)
  const lossRatio = totalPremium === 0 ? 0 : (paidClaims / totalPremium) * 100
  return {
    activePolicies: active.length,
    totalPremium,
    openClaims: open.length,
    upcomingRenewals: upcomingRenewals(policies).length,
    lossRatio: Math.round(lossRatio * 10) / 10,
  }
}

export interface ProductSlice {
  product: ProductType
  count: number
  premium: number
}

/** Active policy count + premium grouped by product (for the donut). */
export function premiumByProduct(policies: Policy[]): ProductSlice[] {
  const map = new Map<ProductType, ProductSlice>()
  for (const p of policies) {
    if (p.status !== 'ativa') continue
    const cur = map.get(p.product) ?? { product: p.product, count: 0, premium: 0 }
    cur.count += 1
    cur.premium += p.premium
    map.set(p.product, cur)
  }
  return [...map.values()].sort((a, b) => b.premium - a.premium)
}

/** Premium vs claims time series (passthrough; kept as a query for parity). */
export function premiumSeries(series: SeriesPoint[]): SeriesPoint[] {
  return series
}

// ---- Financials -------------------------------------------------------------

export interface FinanceTotals {
  premiumsPaid: number
  premiumsPending: number
  premiumsOverdue: number
  commissions: number
}

export function financeTotals(payments: Payment[]): FinanceTotals {
  let premiumsPaid = 0
  let premiumsPending = 0
  let premiumsOverdue = 0
  let commissions = 0
  for (const p of payments) {
    if (p.kind === 'comissao') {
      commissions += p.amount
      continue
    }
    if (p.status === 'pago') premiumsPaid += p.amount
    else if (p.status === 'atrasado') premiumsOverdue += p.amount
    else premiumsPending += p.amount
  }
  return { premiumsPaid, premiumsPending, premiumsOverdue, commissions }
}

export function recentPolicies(policies: Policy[], n = 5): Policy[] {
  return [...policies].sort((a, b) => +new Date(b.startDate) - +new Date(a.startDate)).slice(0, n)
}
