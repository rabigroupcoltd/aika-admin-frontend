import { LogOut, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Avatar, cn } from '@/components/ui';
import { navSections, type NavCounts } from './nav';

export function AppSidebar({
  open,
  isAdmin,
  counts,
  admin,
  onClose,
  onSignOut,
}: {
  open: boolean;
  isAdmin: boolean;
  counts: NavCounts;
  admin?: { name: string | null; email: string | null };
  onClose: () => void;
  onSignOut: () => void;
}) {
  const sections = navSections(counts, isAdmin);

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-[264px] shrink-0 flex-col transition-transform duration-200',
        'bg-gradient-to-b from-aiko-green-950 via-[#022A19] to-[#011E12] text-white',
        'lg:static lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}>
      <div className="flex h-16 shrink-0 items-center gap-3 px-5">
        <img src="/logo-mark.png" alt="" className="h-9 w-9 rounded-xl shadow-lg shadow-black/20" />
        <div className="flex-1">
          <p className="text-lg font-extrabold leading-none tracking-tight">aiko</p>
          <p className="mt-1 text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-aiko-lime-400/90">
            Admin console
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close menu"
          className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white lg:hidden">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4 pt-3 [scrollbar-color:rgba(255,255,255,.15)_transparent]">
        {sections.map((section) => (
          <div key={section.heading}>
            <p className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/40">
              {section.heading}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-white/[0.09] text-white'
                        : 'text-white/65 hover:bg-white/[0.05] hover:text-white',
                    )
                  }>
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-aiko-lime-400 transition-opacity',
                          isActive ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <item.icon
                        className={cn(
                          'h-[18px] w-[18px] shrink-0',
                          isActive ? 'text-aiko-lime-400' : 'text-white/50 group-hover:text-white/80',
                        )}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge ? (
                        <span className="min-w-[20px] rounded-full bg-aiko-lime-400 px-1.5 py-0.5 text-center text-[10px] font-bold text-aiko-green-950">
                          {item.badge > 99 ? '99+' : item.badge}
                        </span>
                      ) : null}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar name={admin?.name ?? admin?.email} size="md" className="ring-2 ring-white/15" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{admin?.name ?? 'Staff'}</p>
            <p className="truncate text-xs text-white/50">
              {isAdmin ? 'Administrator' : 'Support'}
              {admin?.email ? ` · ${admin.email}` : ''}
            </p>
          </div>
          <button
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="rounded-lg p-2 text-white/55 transition-colors hover:bg-white/10 hover:text-white">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
