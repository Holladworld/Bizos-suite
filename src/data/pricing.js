// src/data/pricing.js
// Updated with dual pricing for Nigeria and International

// ============================================================
// NIGERIA MODE - ₦ Pricing (Internal + Nigerian Clients)
// ============================================================

export const NIGERIA_PLANS = [
  {
    id: 'seed',
    name: 'Seed',
    price: 15000,
    period: 'month',
    icon: 'Zap',
    tagline: 'For early-stage startups getting their documents in order',
    features: [
      '24 Nigerian compliance documents',
      'Document vault',
      'Governance scoring',
      '1 staff member',
      'Email support',
    ],
    unlockedCategories: [1, 2],
    staffSeats: 1,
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
      'Investor portal',
      '5 staff members',
      'Agent access',
      'Priority support',
    ],
    unlockedCategories: [1, 2, 3],
    staffSeats: 5,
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
      'Unlimited staff',
      'Dedicated agent',
      'Dedicated account manager',
      'SLA guarantee',
    ],
    unlockedCategories: [1, 2, 3, 4, 5],
    staffSeats: Infinity,
    highlighted: false,
  },
]

// ============================================================
// INTERNATIONAL MODE - USD Pricing (Global Clients)
// ============================================================

export const INTERNATIONAL_PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 19,
    period: 'month',
    icon: 'Zap',
    tagline: 'For solo founders and freelancers',
    features: [
      'Country-specific documents',
      'Document vault',
      'Governance scoring',
      '1 staff member',
      'Email support',
    ],
    unlockedCategories: [1, 2],
    staffSeats: 1,
    highlighted: false,
  },
  {
    id: 'professional',
    name: 'Professional',
    price: 49,
    period: 'month',
    icon: 'Star',
    tagline: 'For SMEs and growing startups',
    features: [
      'Everything in Starter, plus:',
      'Investor portal',
      '5 staff members',
      'Agent marketplace access',
      'Priority support',
    ],
    unlockedCategories: [1, 2, 3],
    staffSeats: 5,
    highlighted: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 149,
    period: 'month',
    icon: 'Building2',
    tagline: 'For established companies',
    features: [
      'Everything in Professional, plus:',
      'Unlimited staff',
      'Dedicated account manager',
      'Custom compliance frameworks',
      'SLA guarantee',
    ],
    unlockedCategories: [1, 2, 3, 4, 5],
    staffSeats: Infinity,
    highlighted: false,
  },
]

// ============================================================
// HELPERS
// ============================================================

export function getPlans(country = 'Nigeria') {
  // If Nigeria, return Nigerian pricing
  if (country === 'Nigeria') {
    return NIGERIA_PLANS
  }
  // All other countries get international pricing
  return INTERNATIONAL_PLANS
}

export function getPlan(planId, country = 'Nigeria') {
  const plans = getPlans(country)
  return plans.find((p) => p.id === planId) || plans[0]
}

export function getPlanPrice(planId, country = 'Nigeria') {
  const plan = getPlan(planId, country)
  return plan?.price || 0
}

export function getCurrency(country = 'Nigeria') {
  return country === 'Nigeria' ? 'NGN' : 'USD'
}

export function getCurrencySymbol(country = 'Nigeria') {
  return country === 'Nigeria' ? '₦' : '$'
}

export const CATEGORY_ACCESS = {
  nigeria: {
    seed: [1, 2],
    growth: [1, 2, 3],
    enterprise: [1, 2, 3, 4, 5],
  },
  international: {
    starter: [1, 2],
    professional: [1, 2, 3],
    enterprise: [1, 2, 3, 4, 5],
  }
}

export function getCategoryAccess(planId, country = 'Nigeria') {
  const mode = country === 'Nigeria' ? 'nigeria' : 'international'
  const access = CATEGORY_ACCESS[mode]
  return access[planId] || [1, 2]
}

export const DOC_CATEGORIES = [
  { id: 1, name: 'Corporate & Structure', icon: 'Building2' },
  { id: 2, name: 'Core Financials', icon: 'Wallet' },
  { id: 3, name: 'Team & Human Capital', icon: 'Users' },
  { id: 4, name: 'Risk, Compliance & ESG', icon: 'ShieldCheck' },
  { id: 5, name: 'Legal & Protection', icon: 'Scale' },
]

// Backwards compatibility
export const PLANS = NIGERIA_PLANS