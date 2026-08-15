/**
 * Navigation Structure - Reorganized with better hierarchy
 */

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
  BarChart3,
  Bell,
  FileText,
  CreditCard,
  Globe,
  Clock,
  CheckSquare,
} from 'lucide-react'

/* ============================================================
   PLATFORM ADMIN NAVIGATION
   ============================================================ */
export const PLATFORM_NAV = [
  { 
    id: 'overview', 
    label: 'Overview', 
    icon: 'LayoutDashboard', 
    route: 'overview' 
  },
  { 
    id: 'companies', 
    label: 'Companies', 
    icon: 'Building2', 
    route: 'companies' 
  },
  { 
    id: 'doc-queue', 
    label: 'Document Queue', 
    icon: 'FileCheck', 
    route: 'doc-queue' 
  },
  { 
    id: 'agent-requests', 
    label: 'Agent Requests', 
    icon: 'Handshake', 
    route: 'agent-requests' 
  },
  { 
    id: 'revenue', 
    label: 'Revenue', 
    icon: 'DollarSign', 
    route: 'revenue' 
  },
  { 
    id: 'investors', 
    label: 'Investors', 
    icon: 'Users', 
    route: 'investors' 
  },
  { 
    id: 'agents', 
    label: 'Agents', 
    icon: 'Briefcase', 
    route: 'agents' 
  },
  { 
    id: 'settings', 
    label: 'Platform Settings', 
    icon: 'Settings', 
    route: 'platform-settings' 
  },
]

/* ============================================================
   FOUNDER NAVIGATION
   ============================================================ */
export const COMPANY_NAV = [
  { 
    id: 'dashboard', 
    label: 'Dashboard', 
    icon: 'LayoutDashboard', 
    route: 'dashboard' 
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: 'Wallet',
    children: [
      { id: 'ledger', label: 'Ledger', route: 'ledger' },
      { id: 'reports', label: 'Reports', route: 'reports' },
      { id: 'billing', label: 'Billing', route: 'billing' },
    ],
  },
  {
    id: 'governance',
    label: 'Governance',
    icon: 'ShieldCheck',
    children: [
      { id: 'legal', label: 'Legal & Compliance', route: 'legal' },
      { id: 'staff-approvals', label: 'Staff Approvals', icon: 'CheckSquare', route: 'staff-approvals' },
      { id: 'audit-logs', label: 'Audit Logs', route: 'audit-logs' },
      { id: 'approvals', label: 'Investor Approvals', route: 'approvals' },
      { id: 'tasks', label: 'Compliance Tasks', route: 'tasks' },
    ],
  },
  { 
    id: 'investor', 
    label: 'Investor Portal', 
    icon: 'Crown', 
    route: 'investor' 
  },
  { 
    id: 'staff', 
    label: 'Staff Management', 
    icon: 'Users', 
    route: 'staff' 
  },
  { 
    id: 'messages', 
    label: 'Messages', 
    icon: 'MessageSquare', 
    route: 'messages' 
  },
  { 
    id: 'discover', 
    label: 'Discover', 
    icon: 'Compass', 
    route: 'discover' 
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'Settings',
    children: [
      { id: 'profile', label: 'Profile', route: 'profile' },
      { id: 'brand', label: 'Brand', route: 'brand' },
      { id: 'integrations', label: 'Integrations', route: 'integrations' },
      { id: 'preferences', label: 'Preferences', route: 'preferences' },
    ],
  },
]

/* ============================================================
   STAFF NAVIGATION
   ============================================================ */
export const STAFF_NAV = [
  { 
    id: 'ledger', 
    label: 'My Ledger', 
    icon: 'BookOpen', 
    route: 'ledger' 
  },
  { 
    id: 'docs', 
    label: 'Documents', 
    icon: 'FileText', 
    route: 'docs' 
  },
  { 
    id: 'tasks', 
    label: 'My Tasks', 
    icon: 'ClipboardList', 
    route: 'tasks' 
  },
  { 
    id: 'activity', 
    label: 'Team Activity', 
    icon: 'Users', 
    route: 'activity' 
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'Settings',
    children: [
      { id: 'staff-profile', label: 'My Profile', route: 'staff-profile' },
      { id: 'staff-preferences', label: 'Preferences', route: 'staff-preferences' },
    ],
  },
]

/* ============================================================
   AGENT NAVIGATION
   ============================================================ */
export const AGENT_NAV = [
  { 
    id: 'agent-projects', 
    label: 'Projects', 
    icon: 'Briefcase', 
    route: 'agent-projects' 
  },
  { 
    id: 'agent-chat', 
    label: 'Chat', 
    icon: 'MessageSquare', 
    route: 'agent-chat' 
  },
  { 
    id: 'agent-upload', 
    label: 'Upload', 
    icon: 'Upload', 
    route: 'agent-upload' 
  },
  { 
    id: 'agent-profile', 
    label: 'Profile', 
    icon: 'User', 
    route: 'agent-profile' 
  },

  // Add to navigation
  { 
    id: 'agent-registration', 
    label: 'Become an Agent', 
    icon: 'Shield', 
    route: 'agent-registration' 
  },
]

// Backwards compatibility
export const NAV = COMPANY_NAV

// Icon mapping for dynamic imports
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
}