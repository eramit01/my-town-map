'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import {
  Activity,
  Bot,
  Building2,
  ChevronRight,
  Compass,
  ExternalLink,
  FileText,
  Globe,
  Grid2x2,
  Handshake,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  MessageSquareQuote,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Users,
  UserSquare2,
  X,
} from 'lucide-react';
import { AdminLoginScreen, useAdminAuth } from '@/features/auth';
import { ROLE_LABELS, type AdminPermission } from '@/features/auth/types/auth.types';
import { env } from '@/shared/config/env';
import { cn } from '@/shared/lib/cn';

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission: AdminPermission;
}

interface NavGroup {
  heading: string;
  items: readonly NavItem[];
}

const NAV_GROUPS: readonly NavGroup[] = [
  {
    heading: 'Overview',
    items: [{ href: '/', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard:view' }],
  },
  {
    heading: 'Inventory & CRM',
    items: [
      { href: '/properties', label: 'Properties', icon: Building2, permission: 'properties:view' },
      { href: '/locations', label: 'Locations', icon: MapPin, permission: 'locations:manage' },
      { href: '/leads', label: 'Leads & CRM', icon: MessageSquareQuote, permission: 'leads:view' },
      { href: '/chatbot', label: 'Chatbot Manager', icon: Bot, permission: 'cms:manage' },
      { href: '/agents', label: 'Agents', icon: UserSquare2, permission: 'agents:manage' },
      { href: '/customers', label: 'Team & Roles', icon: Users, permission: 'users:manage' },
    ],
  },
  {
    heading: 'CMS & Media',
    items: [
      { href: '/announcements', label: 'Announcements', icon: Megaphone, permission: 'cms:manage' },
      { href: '/hero', label: 'Hero & Search', icon: LayoutTemplate, permission: 'cms:manage' },
      { href: '/categories', label: 'Browse Categories', icon: Grid2x2, permission: 'cms:manage' },
      { href: '/partners', label: 'Our Partners', icon: Handshake, permission: 'cms:manage' },
      { href: '/cms', label: 'Pages, Blog & Sections', icon: FileText, permission: 'cms:manage' },
      { href: '/media', label: 'Media Library', icon: ImageIcon, permission: 'media:manage' },
    ],
  },
  {
    heading: 'SEO & System',
    items: [
      { href: '/seo', label: 'SEO & Redirects', icon: Globe, permission: 'seo:manage' },
      { href: '/settings', label: 'Website Settings', icon: Settings, permission: 'settings:manage' },
      { href: '/activity', label: 'Audit Logs', icon: Activity, permission: 'audit:view' },
    ],
  },
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, can, logout } = useAdminAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [quickJump, setQuickJump] = useState('');

  const allAllowedItems = useMemo(() => {
    if (!user) return [];
    return NAV_GROUPS.flatMap((g) => g.items.filter((item) => can(item.permission)));
  }, [user, can]);

  const currentNav = useMemo(() => {
    return (
      allAllowedItems.find((item) =>
        item.href === '/'
          ? pathname === '/'
          : pathname === item.href || pathname.startsWith(`${item.href}/`),
      ) ?? { label: 'Console', href: '/' }
    );
  }, [allAllowedItems, pathname]);

  const jumpMatches = useMemo(() => {
    const q = quickJump.trim().toLowerCase();
    if (!q) return [];
    return allAllowedItems.filter((item) => item.label.toLowerCase().includes(q)).slice(0, 5);
  }, [allAllowedItems, quickJump]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-[#142B45]" />
      </div>
    );
  }

  if (!user) {
    return <AdminLoginScreen />;
  }

  const renderNav = (collapsed: boolean, onSelect?: () => void) => (
    <nav className="flex-1 space-y-5 overflow-y-auto p-3" aria-label="Admin navigation">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter((item) => can(item.permission));
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.heading}>
            {!collapsed && (
              <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                {group.heading}
              </p>
            )}
            <div className="space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    onClick={onSelect}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition',
                      collapsed && 'justify-center px-2',
                      active
                        ? 'bg-[#142B45] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        active ? 'text-[#C5A46D]' : 'text-slate-400',
                      )}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );

  const renderFooter = (collapsed: boolean) => (
    <div className="space-y-2 border-t border-slate-200 p-3">
      {!collapsed && (
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <p className="truncate text-xs font-semibold text-slate-900">{user.name}</p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#C5A46D]">
            {ROLE_LABELS[user.role]}
          </p>
        </div>
      )}
      <div className={cn('flex gap-2', collapsed && 'flex-col')}>
        <a
          href={env.publicSiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Open Public Website"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          {!collapsed && <span>Site</span>}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          onClick={() => void logout()}
          title="Sign out"
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
          aria-label="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" />
          {!collapsed && <span>Exit</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside
        className={cn(
          'hidden shrink-0 flex-col border-r border-slate-200 bg-white transition-all lg:flex',
          sidebarCollapsed ? 'w-20' : 'w-64',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#142B45] text-[#C5A46D]">
              <Compass className="h-5 w-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="truncate">
                <p className="text-sm font-bold tracking-tight text-[#142B45]">MyTownMap</p>
                <p className="text-[11px] font-medium text-slate-500">Enterprise Console</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>
        {renderNav(sidebarCollapsed)}
        {renderFooter(sidebarCollapsed)}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#142B45] text-[#C5A46D]">
                  <Compass className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold text-[#142B45]">MyTownMap Admin</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(false, () => setMobileMenuOpen(false))}
            {renderFooter(false)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Enterprise Top Header Bar with Breadcrumbs & Global Quick Jump */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 text-xs">
              <Link href="/" className="font-medium text-slate-400 hover:text-slate-700">
                Console
              </Link>
              {pathname !== '/' && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                  <span className="font-semibold text-slate-900">{currentNav.label}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={quickJump}
                onChange={(e) => setQuickJump(e.target.value)}
                placeholder="Jump to module..."
                className="h-9 w-52 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs outline-none focus:border-[#142B45] focus:bg-white"
              />
              {jumpMatches.length > 0 && (
                <div className="absolute right-0 top-11 z-40 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  {jumpMatches.map((m) => (
                    <button
                      key={m.href}
                      type="button"
                      onClick={() => {
                        router.push(m.href);
                        setQuickJump('');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <m.icon className="h-3.5 w-3.5 text-[#C5A46D]" />
                      {m.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span className="rounded-full bg-[#142B45] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#C5A46D]">
              {ROLE_LABELS[user.role]}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
