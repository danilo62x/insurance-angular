import { Injectable, effect, signal } from '@angular/core';
import { CLAIMS, CLIENTS, PAYMENTS, POLICIES, PREMIUM_SERIES, QUOTES } from '@app/data/mock';
import { PRODUCTS, estimatePremium, getProduct } from '@app/data/products';
import type {
  Claim,
  ClaimStatus,
  Client,
  Payment,
  Policy,
  PolicyStatus,
  Product,
  ProductType,
  Quote,
  QuoteDraft,
  QuoteStage,
  SeriesPoint,
} from '@app/data/types';

const PRODUCT_PREFIX: Record<ProductType, string> = {
  auto: 'AUT',
  vida: 'VID',
  residencial: 'RES',
  saude: 'SAU',
  viagem: 'VIA',
};

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

const STORAGE_KEY = 'in-insurance';
const DRAFT_KEY = 'in-quote-draft';

export const EMPTY_DRAFT: QuoteDraft = {
  product: 'auto',
  age: 35,
  insuredAmount: 80000,
  tier: 'intermediario',
  name: '',
  email: '',
  estimate: null,
};

interface Persisted {
  policies?: Policy[];
  quotes?: Quote[];
  claims?: Claim[];
  clients?: Client[];
}

function loadPersisted(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Persisted } & Persisted;
      return parsed.state ?? parsed;
    }
  } catch {}
  return {};
}

function loadDraft(): QuoteDraft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: { draft?: QuoteDraft } } & { draft?: QuoteDraft };
      const draft = parsed.state?.draft ?? parsed.draft;
      if (draft) return { ...EMPTY_DRAFT, ...draft };
    }
  } catch {}
  return EMPTY_DRAFT;
}

@Injectable({ providedIn: 'root' })
export class InsuranceService {
  readonly products = signal<Product[]>(PRODUCTS);
  readonly policies = signal<Policy[]>(POLICIES);
  readonly quotes = signal<Quote[]>(QUOTES);
  readonly claims = signal<Claim[]>(CLAIMS);
  readonly clients = signal<Client[]>(CLIENTS);
  readonly payments = signal<Payment[]>(PAYMENTS);
  readonly premiumSeries = signal<SeriesPoint[]>(PREMIUM_SERIES);

  /** Public quote form draft — persisted so a half-filled quote survives reloads. */
  readonly draft = signal<QuoteDraft>(loadDraft());

  private policySeq = 1000;
  private quoteSeq = 1000;
  private claimSeq = 1000;
  private nextPolicyId = () => ++this.policySeq;
  private nextQuoteId = () => ++this.quoteSeq;
  private nextClaimId = () => ++this.claimSeq;

  constructor() {
    const persisted = loadPersisted();
    if (persisted.policies) this.policies.set(persisted.policies);
    if (persisted.quotes) this.quotes.set(persisted.quotes);
    if (persisted.claims) this.claims.set(persisted.claims);
    if (persisted.clients) this.clients.set(persisted.clients);

    effect(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            policies: this.policies(),
            quotes: this.quotes(),
            claims: this.claims(),
            clients: this.clients(),
          })
        );
      } catch {}
    });

    effect(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ draft: this.draft() }));
      } catch {}
    });
  }

  // ---- Quotes (pipeline) ----

  createQuote(
    input: Omit<Quote, 'id' | 'ref' | 'createdAt' | 'stage'> & { stage?: QuoteStage }
  ): Quote {
    const id = this.nextQuoteId();
    const quote: Quote = {
      ...input,
      id,
      ref: `COT-2024-${String(id).padStart(4, '0')}`,
      stage: input.stage ?? 'nova',
      createdAt: today(),
    };
    this.quotes.update((qs) => [quote, ...qs]);
    return quote;
  }

  moveQuoteStage(id: number, stage: QuoteStage) {
    this.quotes.update((qs) => qs.map((q) => (q.id === id ? { ...q, stage } : q)));
  }

  convertQuoteToPolicy(id: number): Policy | null {
    const quote = this.quotes().find((q) => q.id === id);
    if (!quote) return null;

    // Ensure a client exists for the lead.
    let clientId = quote.clientId;
    let clients = this.clients();
    if (clientId == null) {
      const newId = Math.max(0, ...clients.map((c) => c.id)) + 1;
      const handle = quote.leadName.toLowerCase().replace(/[^a-z]+/g, '.');
      const client: Client = {
        id: newId,
        name: quote.leadName,
        kind: 'pf',
        email: quote.leadEmail || `${handle}@email.com`,
        phone: '(11) 90000-0000',
        document: '000.000.000-00',
        city: 'São Paulo',
        uf: 'SP',
        since: today(),
      };
      clients = [client, ...clients];
      clientId = newId;
    }

    const start = today();
    const end = new Date();
    end.setFullYear(end.getFullYear() + 1);
    const product = getProduct(quote.product);
    const count = quote.product === 'viagem' ? 1 : 12;
    const each = Math.round((quote.estimatedPremium / count) * 100) / 100;
    const pid = this.nextPolicyId();
    const policy: Policy = {
      id: pid,
      number: `${PRODUCT_PREFIX[quote.product]}-2024-${String(pid).padStart(5, '0')}`,
      product: quote.product,
      clientId,
      startDate: start,
      endDate: end.toISOString().slice(0, 10),
      status: 'ativa',
      premium: quote.estimatedPremium,
      insuredAmount: quote.insuredAmount,
      installments: Array.from({ length: count }, (_, i) => {
        const d = new Date(start);
        d.setMonth(d.getMonth() + i);
        return { number: i + 1, dueDate: d.toISOString().slice(0, 10), amount: each, paid: i === 0 };
      }),
      coverages: product.coverages.map((c) => c.key),
    };

    this.clients.set(clients);
    this.policies.update((ps) => [policy, ...ps]);
    this.quotes.update((qs) =>
      qs.map((q) => (q.id === id ? { ...q, stage: 'aceita' as QuoteStage, clientId } : q))
    );
    return policy;
  }

  // ---- Policies ----

  setPolicyStatus(id: number, status: PolicyStatus) {
    this.policies.update((ps) => ps.map((p) => (p.id === id ? { ...p, status } : p)));
  }

  // ---- Claims ----

  openClaim(
    input: Omit<Claim, 'id' | 'number' | 'timeline' | 'status'> & { status?: ClaimStatus }
  ): Claim {
    const id = this.nextClaimId();
    const status = input.status ?? 'aberto';
    const claim: Claim = {
      ...input,
      id,
      number: `SIN-2024-${String(id).padStart(4, '0')}`,
      status,
      timeline: [
        { status: 'registrado', date: today(), note: 'opened' },
        { status, date: today(), note: status },
      ],
    };
    this.claims.update((cs) => [claim, ...cs]);
    return claim;
  }

  setClaimStatus(id: number, status: ClaimStatus, note?: string) {
    this.claims.update((cs) =>
      cs.map((c) =>
        c.id === id
          ? {
              ...c,
              status,
              timeline: [...c.timeline, { status, date: today(), note: note ?? status }],
            }
          : c
      )
    );
  }

  // ---- Quote draft (public quote form) ----

  updateDraft(patch: Partial<QuoteDraft>) {
    this.draft.update((d) => ({ ...d, ...patch }));
  }

  computeDraft(): number {
    const d = this.draft();
    const estimate = estimatePremium({
      product: d.product,
      age: d.age,
      insuredAmount: d.insuredAmount,
      tier: d.tier,
    });
    this.draft.set({ ...d, estimate });
    return estimate;
  }

  resetDraft() {
    this.draft.set(EMPTY_DRAFT);
  }

  reset() {
    this.products.set(PRODUCTS);
    this.policies.set(POLICIES);
    this.quotes.set(QUOTES);
    this.claims.set(CLAIMS);
    this.clients.set(CLIENTS);
    this.payments.set(PAYMENTS);
    this.premiumSeries.set(PREMIUM_SERIES);
  }
}
