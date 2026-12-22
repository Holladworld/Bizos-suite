/**
 * Navigation Structure - customer-oriented navigation labels.
 * Routes are intentionally preserved so existing screens and permissions continue to work.
 */

export const PLATFORM_NAV = [
  { id: 'overview', label: 'Overview', icon: 'LayoutDashboard', route: 'overview' },
  { id: 'companies', label: 'Companies', icon: 'Building2', route: 'companies' },
  { id: 'doc-queue', label: 'Document Queue', icon: 'FileCheck', route: 'doc-queue' },
  { id: 'agent-requests', label: 'Agent Requests', icon: 'Handshake', route: 'agent-requests' },
  { id: 'revenue', label: 'Revenue', icon: 'DollarSign', route: 'revenue' },
  { id: 'investors', label: 'Investors', icon: 'Users', route: 'investors' },
  { id: 'agents', label: 'Agents', icon: 'Briefcase', route: 'agents' },
  {
    id: 'settings', label: 'Settings', icon: 'Settings',
    children: [
      { id: 'platform-settings', label: 'Platform Settings', route: 'platform-settings' },
      { id: 'logout', label: 'Logout', icon: 'LogOut', route: 'logout' },
    ],
  },
]

/* Founder workspace */
export const COMPANY_NAV = [
  { id: 'dashboard', label: 'Overview', icon: 'LayoutDashboard', route: 'dashboard' },
  {
    id: 'documents', label: 'Documents', icon: 'FileText',
    children: [
      { id: 'legal', label: 'Document Vault & Uploads', route: 'legal' },
    ],
  },
  {
    id: 'compliance', label: 'Compliance', icon: 'ShieldCheck',
    children: [
      { id: 'tasks', label: 'Compliance Tasks', route: 'tasks' },
      { id: 'staff-approvals', label: 'Staff Approvals', icon: 'CheckSquare', route: 'staff-approvals' },
      { id: 'audit-logs', label: 'Activity & Audit Logs', route: 'audit-logs' },
    ],
  },
  {
    id: 'finance', label: 'Finance', icon: 'Wallet',
    children: [
      { id: 'ledger', label: 'Ledger', route: 'ledger' },
      { id: 'reports', label: 'Financial Reports', route: 'reports' },
    ],
  },
  {
    id: 'team', label: 'Team', icon: 'Users',
    children: [
      { id: 'staff', label: 'Staff Management', route: 'staff' },
      { id: 'messages', label: 'Messages', icon: 'MessageSquare', route: 'messages' },
    ],
  },
  {
    id: 'sharing', label: 'Sharing', icon: 'Crown',
    children: [
      { id: 'investor', label: 'Investor Portal', route: 'investor' },
      { id: 'approvals', label: 'Investor Access Requests', route: 'approvals' },
    ],
  },
  {
    id: 'settings', label: 'Settings', icon: 'Settings',
    children: [
      { id: 'profile', label: 'Company & Profile', route: 'profile' },
      { id: 'brand', label: 'Brand', route: 'brand' },
      { id: 'integrations', label: 'Integrations', route: 'integrations' },
      { id: 'preferences', label: 'Preferences', route: 'preferences' },
      { id: 'billing', label: 'Billing', icon: 'CreditCard', route: 'billing' },
      { id: 'logout', label: 'Logout', icon: 'LogOut', route: 'logout' },
    ],
  },
]

export const STAFF_NAV = [
  { id: 'ledger', label: 'My Ledger', icon: 'BookOpen', route: 'ledger' },
  { id: 'docs', label: 'Documents', icon: 'FileText', route: 'docs' },
  { id: 'tasks', label: 'My Tasks', icon: 'ClipboardList', route: 'tasks' },
  { id: 'activity', label: 'Team Activity', icon: 'Users', route: 'activity' },
  {
    id: 'settings', label: 'Settings', icon: 'Settings',
    children: [
      { id: 'staff-profile', label: 'My Profile', route: 'staff-profile' },
      { id: 'staff-preferences', label: 'Preferences', route: 'staff-preferences' },
      { id: 'logout', label: 'Logout', icon: 'LogOut', route: 'logout' },
    ],
  },
]

export const INVESTOR_NAV = [
  { id: 'vault', label: 'Vault', icon: 'Lock', route: 'vault' },
  { id: 'documents', label: 'Documents', icon: 'FileText', route: 'documents' },
  { id: 'discover', label: 'Discover', icon: 'Compass', route: 'discover' },
  {
    id: 'settings', label: 'Settings', icon: 'Settings',
    children: [
      { id: 'investor-profile', label: 'Profile', route: 'investor-profile' },
      { id: 'logout', label: 'Logout', icon: 'LogOut', route: 'logout' },
    ],
  },
]

export const AGENT_NAV = [
  { id: 'agent-projects', label: 'Projects', icon: 'Briefcase', route: 'agent-projects' },
  { id: 'agent-chat', label: 'Chat', icon: 'MessageSquare', route: 'agent-chat' },
  { id: 'agent-upload', label: 'Upload', icon: 'Upload', route: 'agent-upload' },
  {
    id: 'settings', label: 'Settings', icon: 'Settings',
    children: [
      { id: 'agent-profile', label: 'Profile', route: 'agent-profile' },
      { id: 'logout', label: 'Logout', icon: 'LogOut', route: 'logout' },
    ],
  },
]

export const NAV = COMPANY_NAV

export const sectionIcons = {
  audit: 'ScrollText',
  legal: 'Scale',
  tokens: 'KeyRound',
  ledger: 'BookOpen',
  profile: 'User',
  integrations: 'Plug',
  preferences: 'Settings',
  discover: 'Compass',
  agents: 'Briefcase',
  billing: 'CreditCard',
  reports: 'BarChart3',
  notifications: 'Bell',
  'staff-approvals': 'CheckSquare',
  logout: 'LogOut',
}
