const PUBLIC_PATHS = {
  '/': 'landing',
  '/about': 'about',
  '/contact': 'contact',
  '/pricing': 'pricing',
  '/demo': 'demo',
}

const TARGET_PATHS = {
  landing: '/',
  about: '/about',
  contact: '/contact',
  pricing: '/pricing',
  demo: '/demo',
  login: '/login',
  'agent-registration': '/agents/register',
  admin: '/app/dashboard',
  platform: '/app/overview',
  staff: '/app/ledger',
}

export function pathForTarget(target) {
  return TARGET_PATHS[target] || `/app/${target}`
}

export function workspaceHomePath(role) {
  if (role === 'admin') return '/app/overview'
  if (role === 'staff') return '/app/ledger'
  if (role === 'agent') return '/app/agent-projects'
  return '/app/dashboard'
}

export function resolveLocation(pathname) {
  const normalizedPath = pathname.length > 1 ? pathname.replace(/\\/+$/, '') : pathname
  if (Object.prototype.hasOwnProperty.call(PUBLIC_PATHS, normalizedPath)) {
    return { type: 'public', page: PUBLIC_PATHS[normalizedPath] }
  }
  if (normalizedPath === '/auth/verify') return { type: 'auth', view: 'verify-email' }
  if (normalizedPath === '/auth/recovery') return { type: 'auth', view: 'password-recovery' }
  if (normalizedPath === '/login' || normalizedPath === '/logout') return { type: 'login' }
  if (normalizedPath === '/agents/register') return { type: 'agent-registration' }

  const vault = normalizedPath.match(/^\/investor\/vault\/([\w-]+)/i)
  if (vault) return { type: 'investor-vault', token: vault[1] }

  const company = normalizedPath.match(/^\/company\/([a-z0-9-]+)/i)
  if (company) return { type: 'company', slug: company[1] }

  const app = normalizedPath.match(/^\/app\/([a-z0-9-]+)/i)
  if (app) return { type: 'workspace', route: app[1] }

  return { type: 'unknown' }
}
