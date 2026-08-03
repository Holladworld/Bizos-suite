import {
  LayoutDashboard,
  Wallet,
  ShieldCheck,
  Scale,
  Settings,
  User,
  Plug,
  ScrollText,
  BookOpen,
  KeyRound,
  Building2,
  FileCheck,
  Handshake,
  DollarSign,
  Crown,
  Users,
  Upload,
  ClipboardList,
  Compass,
  Briefcase,
  MessageSquare,
} from 'lucide-react'

/* Platform Admin (you) — master control panel */
export const PLATFORM_NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, route: 'overview', children: null },
  { id: 'companies', label: 'Companies', icon: Building2, route: 'companies', children: null },
  { id: 'doc-queue', label: 'Document Queue', icon: FileCheck, route: 'doc-queue', children: null },
  { id: 'agent-requests', label: 'Agent Requests', icon: Handshake, route: 'agent-requests', children: null },
  { id: 'revenue', label: 'Revenue', icon: DollarSign, route: 'revenue', children: null },
  { id: 'investors', label: 'Investors', icon: Users, route: 'investors', children: null },
  { id: 'agents', label: 'Agents', icon: Briefcase, route: 'agents', children: null },
  { id: 'settings', label: 'Platform Settings', icon: Settings, route: 'platform-settings', children: null },
]

/* Company Founder — the workspace we've been building */
export const COMPANY_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, route: 'dashboard', children: null },
  {
    id: 'finance',
    label: 'Finance',
    icon: Wallet,
    children: [
      { id: 'ledger', label: 'Ledger', route: 'ledger' },
      { id: 'reports', label: 'Reports', route: 'reports' },
    ],
  },
  {
    id: 'governance',
    label: 'Governance',
    icon: ShieldCheck,
    children: [
      { id: 'audit-logs', label: 'Audit Logs', route: 'audit-logs' },
      { id: 'legal', label: 'Legal', route: 'legal' },
      { id: 'approvals', label: 'Approvals', route: 'approvals' },
      { id: 'tasks', label: 'Tasks', route: 'tasks' },
    ],
  },
  { id: 'investor', label: 'Investor Portal', icon: Crown, route: 'investor', children: null },
  { id: 'staff', label: 'Staff Management', icon: Users, route: 'staff', children: null },
  { id: 'messages', label: 'Messages', icon: MessageSquare, route: 'messages', children: null },
  { id: 'discover', label: 'Discover', icon: Compass, route: 'discover', children: null },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    children: [
      { id: 'profile', label: 'Profile', route: 'profile' },
      { id: 'preferences', label: 'Preferences', route: 'preferences' },
      { id: 'integrations', label: 'Integrations', route: 'integrations' },
      { id: 'brand', label: 'Brand', route: 'brand' },
      { id: 'billing', label: 'Billing', route: 'billing' },
    ],
  },
]

/* Staff — streamlined 3-tab workspace */
export const STAFF_NAV = [
  { id: 'ledger', label: 'Ledger', icon: Wallet, route: 'ledger', children: null },
  { id: 'upload', label: 'Document Upload', icon: Upload, route: 'upload', children: null },
  { id: 'tasks', label: 'Tasks', icon: ClipboardList, route: 'tasks', children: null },
]

// Back-compat alias used by older imports
export const NAV = COMPANY_NAV

export const sectionIcons = {
  audit: ScrollText,
  legal: Scale,
  tokens: KeyRound,
  ledger: BookOpen,
  profile: User,
  integrations: Plug,
  preferences: Settings,
  discover: Compass,
  agents: Briefcase,
}
