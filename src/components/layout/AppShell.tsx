import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ChevronLeft, LogIn, Sparkles, Zap } from 'lucide-react';
import { navItems } from '@/components/layout/navigation';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { user, displayName, email, openAccountModal } = useAuth();
  const initials = (displayName || email || '?')
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-white/[0.06] bg-navy-deep/90 backdrop-blur-xl transition-[width] duration-300 ease-in-out lg:flex',
        collapsed ? 'w-[76px]' : 'w-64'
      )}
    >
      <div className="flex h-16 items-center gap-3 px-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent shadow-glow">
          <Zap size={18} />
        </span>
        {!collapsed && (
          <span className="animate-fade-in whitespace-nowrap font-display text-lg font-semibold tracking-tight text-ink">
            Tommy&nbsp;Oliver
          </span>
        )}
      </div>

      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {navItems.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                collapsed && 'justify-center px-0',
                isActive
                  ? 'bg-accent/15 text-accent'
                  : 'text-ink-muted hover:bg-white/[0.05] hover:text-ink'
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-accent" />
                )}
                <Icon size={18} strokeWidth={2} className="shrink-0" />
                {!collapsed && <span className="whitespace-nowrap">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {!collapsed && (
        <div className="mx-3 mb-3 rounded-xl border border-accent/20 bg-accent/[0.07] p-4">
          <div className="flex items-center gap-2 text-accent">
            <Sparkles size={15} />
            <span className="text-xs font-semibold uppercase tracking-wider">Pro tip</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            Ask the AI Assistant to plan your day each morning.
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={() => openAccountModal(user ? 'signin' : 'signup')}
        title={collapsed ? (user ? `${displayName} (${email})` : 'Sign in') : undefined}
        className={cn(
          'mx-3 mb-2.5 flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-left transition-colors hover:border-accent/35 hover:bg-white/[0.06]',
          collapsed && 'justify-center px-0'
        )}
      >
        {user ? (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-[11px] font-semibold text-accent">
            {initials || 'U'}
          </span>
        ) : (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <LogIn size={14} />
          </span>
        )}
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">
              {user ? displayName : 'Sign in'}
            </p>
            <p className="truncate text-[11px] text-ink-faint">
              {user ? email : 'Save with email'}
            </p>
          </div>
        )}
      </button>

      <button
        onClick={onToggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="mb-4 mx-3 flex h-9 items-center justify-center gap-2 rounded-xl border border-white/[0.08] text-xs font-medium text-ink-faint transition-colors hover:border-accent/30 hover:text-accent"
      >
        <ChevronLeft
          size={15}
          className={cn('transition-transform duration-300', collapsed && 'rotate-180')}
        />
        {!collapsed && 'Collapse'}
      </button>
    </aside>
  );
}

function MobileTopBar() {
  const { user, displayName, openAccountModal } = useAuth();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-white/[0.06] bg-navy-deep/85 px-4 backdrop-blur-xl lg:hidden">
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent">
          <Zap size={16} />
        </span>
        <span className="font-display text-base font-semibold tracking-tight text-ink">
          Tommy&nbsp;Oliver
        </span>
      </div>
      <button
        type="button"
        onClick={() => openAccountModal(user ? 'signin' : 'signup')}
        className="flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-ink hover:border-accent/40 hover:text-accent"
      >
        {user ? (
          <span className="max-w-[110px] truncate">{displayName}</span>
        ) : (
          <>
            <LogIn size={13} />
            Sign in
          </>
        )}
      </button>
    </header>
  );
}

function MobileBottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.06] bg-navy-deep/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <div className="grid grid-cols-5">
        {[
          { label: 'Home', path: '/' },
          { label: 'Projects', path: '/projects' },
          { label: 'Tasks', path: '/tasks' },
          { label: 'Notes', path: '/notes' },
          { label: 'Assistant', path: '/assistant' },
        ].map(({ label, path }) => {
          const item = navItems.find((n) => n.path === path)!;
          const Icon = item.icon;
          return (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors duration-200',
                  isActive ? 'text-accent' : 'text-ink-faint hover:text-ink-muted'
                )
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen overflow-x-hidden">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <MobileTopBar />
      <main
        className={cn(
          'min-h-screen w-full px-4 pb-24 pt-6 transition-[padding] duration-300 ease-in-out sm:px-6 md:px-8 lg:pb-12 lg:pt-10',
          collapsed ? 'lg:pl-[108px] lg:pr-8' : 'lg:pl-[288px] lg:pr-8'
        )}
      >
        <div className="mx-auto w-full max-w-6xl">
          <Outlet />
        </div>
      </main>
      <MobileBottomNav />
    </div>
  );
}
