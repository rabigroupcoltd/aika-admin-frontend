import {
  BarChart3,
  CheckCircle2,
  FileText,
  LayoutDashboard,
  LifeBuoy,
  MapPinned,
  Package,
  RadioTower,
  Settings,
  Tag,
  UserX,
  Users,
  Wallet,
} from 'lucide-react';
import type { ComponentType } from 'react';

export interface NavItem {
  to: string;
  label: string;
  /** Shown in the quick-jump search so admins can find a page by what it does. */
  hint: string;
  icon: ComponentType<{ className?: string }>;
  badge?: number;
  adminOnly?: boolean;
}

export interface NavSection {
  heading: string;
  items: NavItem[];
}

export interface NavCounts {
  pendingKyc?: number;
  openTickets?: number;
}

export function navSections(counts: NavCounts, isAdmin: boolean): NavSection[] {
  const sections: NavSection[] = [
    {
      heading: 'Operations',
      items: [
        { to: '/', label: 'Dashboard', hint: 'Overview of today', icon: LayoutDashboard },
        { to: '/orders', label: 'Orders', hint: 'Every delivery, live and past', icon: Package },
        { to: '/live-map', label: 'Live Map', hint: 'Where riders are right now', icon: MapPinned, adminOnly: true },
        {
          to: '/kyc',
          label: 'KYC Approvals',
          hint: 'Review new rider documents',
          icon: CheckCircle2,
          badge: counts.pendingKyc,
          adminOnly: true,
        },
        { to: '/users', label: 'User Management', hint: 'Customers, riders and staff', icon: Users },
      ],
    },
    {
      heading: 'Money',
      items: [
        { to: '/financials', label: 'Financials', hint: 'Revenue and commission', icon: BarChart3, adminOnly: true },
        { to: '/wallets', label: 'Wallets & Payouts', hint: 'Rider balances and debt', icon: Wallet, adminOnly: true },
        { to: '/pricing', label: 'Pricing & Rate Card', hint: 'Fares and rate cards', icon: Tag, adminOnly: true },
      ],
    },
    {
      heading: 'Platform',
      items: [
        {
          to: '/support',
          label: 'Support',
          hint: 'Customer and rider tickets',
          icon: LifeBuoy,
          badge: counts.openTickets,
        },
        { to: '/dispatch', label: 'Dispatch Activity', hint: 'How orders were matched', icon: RadioTower, adminOnly: true },
        { to: '/audit', label: 'Audit Logs', hint: 'Who changed what', icon: FileText, adminOnly: true },
        {
          to: '/deletion-requests',
          label: 'Deletion Requests',
          hint: 'Account deletion requests',
          icon: UserX,
          adminOnly: true,
        },
        { to: '/settings', label: 'Settings', hint: 'Work hours and platform settings', icon: Settings, adminOnly: true },
      ],
    },
  ];

  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => isAdmin || !item.adminOnly),
    }))
    .filter((section) => section.items.length > 0);
}
