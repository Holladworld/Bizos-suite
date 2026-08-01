export const PLANS = [
  {
    id: 'seed',
    name: 'Seed',
    price: 15000,
    period: 'month',
    icon: 'Zap',
    tagline: 'For early-stage startups getting their documents in order',
    features: [
      'Up to 50 documents in vault',
      'Corporate & Structure documents',
      'Core Financials documents',
      '1 staff member',
      'Basic governance scoring',
      'Email support',
    ],
    notIncluded: ['Team & Human Capital', 'Risk, Compliance & ESG', 'Legal & Protection', 'Investor portal', 'Agent network access', 'API access'],
    unlockedCategories: [1, 2],
    staffSeats: 1,
    agentTokens: 2,
    highlighted: false,
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 45000,
    period: 'month',
    icon: 'Star',
    tagline: 'For companies preparing for due diligence and raising capital',
    features: [
      'Everything in Seed, plus:',
      'Team & Human Capital documents',
      'Unlimited documents',
      '5 staff members',
      'Investor portal with secure tokens',
      'Advanced governance & readiness scoring',
      'Agent network access',
      'Full audit trail',
      'Priority support',
    ],
    notIncluded: ['Risk, Compliance & ESG', 'Legal & Protection', 'API access', 'Dedicated account manager'],
    unlockedCategories: [1, 2, 3],
    staffSeats: 5,
    agentTokens: 5,
    highlighted: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 150000,
    period: 'month',
    icon: 'Building2',
    tagline: 'For established companies with complex compliance needs',
    features: [
      'Everything in Growth, plus:',
      'Risk, Compliance & ESG documents',
      'Legal & Protection documents',
      'Unlimited staff members',
      'API access & integrations',
      'Dedicated account manager',
      'Custom compliance frameworks',
      'SLA guarantee',
      'On-site training',
    ],
    notIncluded: [],
    unlockedCategories: [1, 2, 3, 4, 5],
    staffSeats: Infinity,
    agentTokens: Infinity,
    highlighted: false,
  },
]

export const CATEGORY_ACCESS = {
  seed: [1, 2],
  growth: [1, 2, 3],
  enterprise: [1, 2, 3, 4, 5],
}

export const DOC_CATEGORIES = [
  { id: 1, name: 'Corporate & Structure', icon: 'Building2' },
  { id: 2, name: 'Core Financials', icon: 'Wallet' },
  { id: 3, name: 'Team & Human Capital', icon: 'Users' },
  { id: 4, name: 'Risk, Compliance & ESG', icon: 'ShieldCheck' },
  { id: 5, name: 'Legal & Protection', icon: 'Scale' },
]

export function getPlan(planId) {
  return PLANS.find((p) => p.id === planId) || PLANS[0]
}
