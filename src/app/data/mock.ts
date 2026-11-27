import type {
  Claim,
  ClaimStatus,
  Client,
  Installment,
  Payment,
  Policy,
  PolicyStatus,
  ProductType,
  Quote,
  QuoteStage,
  SeriesPoint,
} from './types'

// Curated Unsplash set — people portraits (IDs verificados).
const IMG_PEOPLE = ['1500648767791-00dcc994a43e','1494790108377-be9c29b29330','1507003211169-0a1dd7228f2d','1438761681033-6461ffad8d80','1633332755192-727a05c4013d','1573496359142-b8d87734a5a2']
function imgHash(s: string): number { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h }
function unsplash(id: string, w: number, h: number): string { return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format` }
const av = (seed: number) => unsplash(IMG_PEOPLE[imgHash(`client-${seed}`) % IMG_PEOPLE.length], 96, 96)

/** ISO date for `n` days from now (negative = past). */
function dayOffset(n: number): string {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
}

// ---- Clients (18) -----------------------------------------------------------

const CLIENT_SEED: Array<[string, 'pf' | 'pj', string, string]> = [
  ['Mariana Alves', 'pf', 'São Paulo', 'SP'],
  ['Rafael Teixeira', 'pf', 'Campinas', 'SP'],
  ['Construtora Horizonte Ltda', 'pj', 'São Paulo', 'SP'],
  ['Juliana Castro', 'pf', 'Rio de Janeiro', 'RJ'],
  ['Pedro Henrique Lima', 'pf', 'Belo Horizonte', 'MG'],
  ['Fernanda Moreira', 'pf', 'Curitiba', 'PR'],
  ['TechNova Sistemas S.A.', 'pj', 'Florianópolis', 'SC'],
  ['Lucas Barbosa', 'pf', 'Porto Alegre', 'RS'],
  ['Camila Ribeiro', 'pf', 'Salvador', 'BA'],
  ['Gustavo Pereira', 'pf', 'Recife', 'PE'],
  ['Padaria Pão Dourado ME', 'pj', 'São Paulo', 'SP'],
  ['Beatriz Cardoso', 'pf', 'Fortaleza', 'CE'],
  ['André Nogueira', 'pf', 'Brasília', 'DF'],
  ['Patrícia Fonseca', 'pf', 'Goiânia', 'GO'],
  ['Logística Sul Express Ltda', 'pj', 'Joinville', 'SC'],
  ['Thiago Martins', 'pf', 'Santos', 'SP'],
  ['Vanessa Duarte', 'pf', 'Niterói', 'RJ'],
  ['Marcelo Antunes', 'pf', 'Uberlândia', 'MG'],
]

export const CLIENTS: Client[] = CLIENT_SEED.map(([name, kind, city, uf], i) => {
  const id = i + 1
  const handle = name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')
  return {
    id,
    name,
    kind,
    email: kind === 'pj' ? `contato@${handle.split('.')[0]}.com.br` : `${handle}@email.com`,
    phone: `(${11 + (i % 80)}) 9${1000 + i * 137}-${(4000 + i * 211) % 10000}`.replace(/(\d{4})(\d)/, '$1$2'),
    document:
      kind === 'pj'
        ? `${12 + i}.${(345 + i) % 1000}.${(678 + i * 7) % 1000}/0001-${(10 + i) % 100}`
        : `${100 + i}.${(234 + i * 3) % 1000}.${(567 + i * 5) % 1000}-${(10 + i) % 100}`,
    city,
    uf,
    since: dayOffset(-(120 + i * 47)),
    avatar: kind === 'pf' ? av(id) : undefined,
  }
})

// ---- Policies (30) ----------------------------------------------------------

function buildInstallments(premium: number, startDate: string, count: number, paidCount: number): Installment[] {
  const each = Math.round((premium / count) * 100) / 100
  const start = new Date(startDate)
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(start)
    d.setMonth(d.getMonth() + i)
    return {
      number: i + 1,
      dueDate: d.toISOString().slice(0, 10),
      amount: each,
      paid: i < paidCount,
    }
  })
}

const COVERAGE_BY_PRODUCT: Record<ProductType, string[]> = {
  auto: ['collision', 'theft', 'thirdParty', 'glass', 'roadside'],
  vida: ['death', 'disability', 'seriousIllness', 'funeral'],
  residencial: ['fire', 'theft', 'electrical', 'water', 'civilLiability'],
  saude: ['consultations', 'hospital', 'exams', 'dental'],
  viagem: ['medical', 'baggage', 'cancellation', 'delay'],
}

// [product, clientId, status, annualPremium, insuredAmount, startOffsetDays, installments, paid]
const POLICY_SEED: Array<[ProductType, number, PolicyStatus, number, number, number, number, number]> = [
  ['auto', 1, 'ativa', 2480, 82000, -210, 12, 7],
  ['auto', 2, 'ativa', 3120, 105000, -150, 12, 5],
  ['auto', 5, 'pendente', 2760, 91000, -8, 12, 0],
  ['auto', 8, 'ativa', 1980, 64000, -300, 12, 10],
  ['auto', 13, 'vencida', 2240, 73000, -400, 12, 12],
  ['auto', 16, 'ativa', 3560, 128000, -95, 12, 3],
  ['auto', 18, 'cancelada', 2100, 68000, -260, 12, 4],
  ['vida', 1, 'ativa', 1440, 300000, -180, 12, 6],
  ['vida', 4, 'ativa', 960, 200000, -120, 12, 4],
  ['vida', 6, 'ativa', 2280, 500000, -340, 12, 11],
  ['vida', 9, 'pendente', 1080, 250000, -5, 12, 0],
  ['vida', 12, 'ativa', 720, 150000, -220, 12, 7],
  ['vida', 17, 'vencida', 1320, 280000, -395, 12, 12],
  ['residencial', 3, 'ativa', 1680, 450000, -160, 12, 5],
  ['residencial', 4, 'ativa', 540, 180000, -90, 12, 3],
  ['residencial', 10, 'ativa', 960, 320000, -280, 12, 9],
  ['residencial', 11, 'pendente', 1320, 400000, -12, 12, 0],
  ['residencial', 14, 'ativa', 720, 240000, -200, 12, 6],
  ['residencial', 16, 'cancelada', 600, 200000, -310, 12, 5],
  ['saude', 4, 'ativa', 5280, 500000, -140, 12, 5],
  ['saude', 7, 'ativa', 9600, 800000, -260, 12, 9],
  ['saude', 12, 'ativa', 3480, 400000, -70, 12, 2],
  ['saude', 15, 'ativa', 7200, 600000, -190, 12, 6],
  ['saude', 17, 'pendente', 4200, 450000, -3, 12, 0],
  ['viagem', 2, 'vencida', 480, 250000, -120, 1, 1],
  ['viagem', 6, 'ativa', 720, 250000, -40, 1, 1],
  ['viagem', 9, 'ativa', 540, 250000, -20, 1, 1],
  ['viagem', 13, 'ativa', 960, 250000, -60, 1, 1],
  ['viagem', 16, 'cancelada', 420, 250000, -200, 1, 0],
  ['viagem', 18, 'ativa', 600, 250000, -15, 1, 1],
]

const PRODUCT_PREFIX: Record<ProductType, string> = {
  auto: 'AUT',
  vida: 'VID',
  residencial: 'RES',
  saude: 'SAU',
  viagem: 'VIA',
}

export const POLICIES: Policy[] = POLICY_SEED.map((seed, i) => {
  const [product, clientId, status, premium, insuredAmount, startOff, count, paid] = seed
  const startDate = dayOffset(startOff)
  const end = new Date(startDate)
  end.setFullYear(end.getFullYear() + 1)
  const id = i + 1
  return {
    id,
    number: `${PRODUCT_PREFIX[product]}-2024-${String(100 + id).padStart(5, '0')}`,
    product,
    clientId,
    startDate,
    endDate: end.toISOString().slice(0, 10),
    status,
    premium,
    insuredAmount,
    installments: buildInstallments(premium, startDate, count, paid),
    coverages: COVERAGE_BY_PRODUCT[product],
  }
})

// ---- Quotes (20, across pipeline) -------------------------------------------

// [product, clientId|null, leadName, stage, estimatedPremium, insuredAmount, createdOffset, summary]
const QUOTE_SEED: Array<[ProductType, number | null, string, QuoteStage, number, number, number, string]> = [
  ['auto', null, 'Carlos Eduardo', 'nova', 2890, 95000, -2, 'Honda Civic 2022'],
  ['auto', 1, 'Mariana Alves', 'nova', 3240, 110000, -1, 'Toyota Corolla 2023'],
  ['auto', null, 'Sandra Mello', 'enviada', 2150, 70000, -5, 'VW Polo 2021'],
  ['auto', 5, 'Pedro Henrique Lima', 'aceita', 2760, 91000, -9, 'Jeep Renegade 2020'],
  ['auto', null, 'Roberto Dias', 'recusada', 4100, 150000, -14, 'BMW 320i 2022'],
  ['vida', null, 'Aline Souza', 'nova', 1180, 250000, -1, 'Vida individual 38 anos'],
  ['vida', 4, 'Juliana Castro', 'enviada', 960, 200000, -4, 'Vida + invalidez'],
  ['vida', null, 'Marcos Vinícius', 'enviada', 1640, 350000, -6, 'Vida familiar'],
  ['vida', 9, 'Camila Ribeiro', 'aceita', 1080, 250000, -11, 'Vida individual 41 anos'],
  ['vida', null, 'Helena Castro', 'recusada', 2200, 500000, -18, 'Vida premium'],
  ['residencial', null, 'Eduardo Ramos', 'nova', 880, 300000, -3, 'Apto 75m² SP'],
  ['residencial', 3, 'Construtora Horizonte Ltda', 'enviada', 1680, 450000, -7, 'Casa 180m²'],
  ['residencial', 14, 'Patrícia Fonseca', 'aceita', 720, 240000, -10, 'Apto 60m² GO'],
  ['residencial', null, 'Bruno Carvalho', 'recusada', 1240, 380000, -20, 'Casa 150m²'],
  ['saude', null, 'Tatiane Lopes', 'nova', 4800, 500000, -2, 'Plano família 4 vidas'],
  ['saude', 7, 'TechNova Sistemas S.A.', 'enviada', 28800, 800000, -8, 'Empresarial 12 vidas'],
  ['saude', 12, 'Beatriz Cardoso', 'aceita', 3480, 400000, -13, 'Plano individual'],
  ['viagem', null, 'Diego Fernandes', 'nova', 540, 250000, -1, 'Europa 15 dias'],
  ['viagem', 6, 'Fernanda Moreira', 'aceita', 720, 250000, -6, 'EUA 21 dias'],
  ['viagem', null, 'Larissa Pinto', 'enviada', 480, 250000, -4, 'América do Sul 10 dias'],
]

export const QUOTES: Quote[] = QUOTE_SEED.map((seed, i) => {
  const [product, clientId, leadName, stage, estimatedPremium, insuredAmount, createdOff, summary] = seed
  const id = i + 1
  const handle = leadName.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')
  return {
    id,
    ref: `COT-2024-${String(40 + id).padStart(4, '0')}`,
    product,
    clientId,
    leadName,
    leadEmail: `${handle.split('.')[0]}@email.com`,
    stage,
    estimatedPremium,
    insuredAmount,
    createdAt: dayOffset(createdOff),
    summary,
  }
})

// ---- Claims (16, across statuses, with timelines) ---------------------------

function timeline(status: ClaimStatus, incidentOffset: number): Claim['timeline'] {
  const base = incidentOffset
  const events: Claim['timeline'] = [
    { status: 'registrado', date: dayOffset(base), note: 'opened' },
  ]
  const order: ClaimStatus[] = ['aberto', 'analise', 'aprovado', 'pago']
  const negado: ClaimStatus[] = ['aberto', 'analise', 'negado']
  const path = status === 'negado' ? negado : order.slice(0, order.indexOf(status) + 1)
  let cursor = base + 1
  for (const s of path) {
    events.push({ status: s, date: dayOffset(cursor), note: s })
    cursor += 2 + (cursor % 3)
  }
  return events
}

// [product, policyId, clientId, type, incidentOffset, amount, status, docs]
const CLAIM_SEED: Array<[ProductType, number, number, string, number, number, ClaimStatus, string[]]> = [
  ['auto', 1, 1, 'collision', -3, 8400, 'aberto', ['BO_001.pdf', 'fotos_veiculo.zip']],
  ['auto', 2, 2, 'theft', -12, 105000, 'analise', ['BO_furto.pdf', 'chaveiro.pdf']],
  ['auto', 4, 8, 'glass', -25, 1200, 'pago', ['nota_vidracaria.pdf']],
  ['auto', 6, 16, 'collision', -8, 15600, 'aprovado', ['BO_colisao.pdf', 'orcamento.pdf']],
  ['auto', 1, 1, 'thirdParty', -40, 22000, 'negado', ['BO_terceiro.pdf']],
  ['vida', 10, 6, 'seriousIllness', -18, 100000, 'analise', ['laudo_medico.pdf', 'exames.pdf']],
  ['vida', 8, 1, 'disability', -55, 150000, 'pago', ['laudo_invalidez.pdf', 'inss.pdf']],
  ['vida', 9, 4, 'funeral', -30, 15000, 'aprovado', ['certidao.pdf']],
  ['residencial', 14, 3, 'fire', -6, 45000, 'aberto', ['BO_incendio.pdf', 'fotos.zip']],
  ['residencial', 16, 10, 'water', -22, 8200, 'analise', ['laudo_vazamento.pdf']],
  ['residencial', 15, 4, 'theft', -48, 18000, 'pago', ['BO_furto.pdf', 'lista_bens.pdf']],
  ['residencial', 18, 14, 'electrical', -15, 6400, 'aprovado', ['orcamento_eletrica.pdf']],
  ['saude', 20, 4, 'hospital', -10, 32000, 'aberto', ['guia_internacao.pdf']],
  ['saude', 21, 7, 'exams', -28, 4800, 'pago', ['notas_exames.pdf']],
  ['saude', 23, 15, 'hospital', -45, 58000, 'aprovado', ['relatorio_alta.pdf', 'notas.pdf']],
  ['viagem', 26, 6, 'medical', -20, 9600, 'analise', ['atendimento_exterior.pdf', 'recibos.pdf']],
]

export const CLAIMS: Claim[] = CLAIM_SEED.map((seed, i) => {
  const [product, policyId, clientId, type, incidentOff, amount, status, documents] = seed
  const id = i + 1
  return {
    id,
    number: `SIN-2024-${String(i + 1).padStart(4, '0')}`,
    policyId,
    product,
    clientId,
    type,
    date: dayOffset(incidentOff),
    amount,
    status,
    documents,
    timeline: timeline(status, incidentOff),
  }
})

// ---- Payments (premiums + commissions) --------------------------------------

let payId = 0
export const PAYMENTS: Payment[] = POLICIES.flatMap((policy) => {
  const out: Payment[] = []
  for (const inst of policy.installments) {
    const overdue = !inst.paid && new Date(inst.dueDate).getTime() < Date.now()
    out.push({
      id: ++payId,
      kind: 'premio',
      policyId: policy.id,
      clientId: policy.clientId,
      date: inst.dueDate,
      amount: inst.amount,
      status: inst.paid ? 'pago' : overdue ? 'atrasado' : 'pendente',
    })
    // commission (15%) booked when the installment is paid
    if (inst.paid) {
      out.push({
        id: ++payId,
        kind: 'comissao',
        policyId: policy.id,
        clientId: policy.clientId,
        date: inst.dueDate,
        amount: Math.round(inst.amount * 0.15 * 100) / 100,
        status: 'pago',
      })
    }
  }
  return out
})

// ---- Premium / claims monthly series (last 12 months) -----------------------

export const PREMIUM_SERIES: SeriesPoint[] = (() => {
  const pts: SeriesPoint[] = []
  const now = new Date()
  const basePremium = [182, 196, 174, 210, 233, 221, 248, 262, 255, 281, 297, 312]
  const baseClaims = [98, 112, 86, 134, 121, 142, 118, 156, 139, 168, 151, 173]
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const idx = 11 - i
    pts.push({
      date: d.toISOString().slice(0, 10),
      premium: basePremium[idx] * 1000,
      claims: baseClaims[idx] * 1000,
    })
  }
  return pts
})()
