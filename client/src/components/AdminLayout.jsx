import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES, ROLE_LABELS } from '../utils/roles.js';
import BrandMark from './BrandMark.jsx';
import CopyChatLinkButton from './CopyChatLinkButton.jsx';
import { ChatIcon, CloseIcon, CodeIcon, DocumentIcon, LogoutIcon, MenuIcon, QuestionIcon, UsersIcon } from './Icons.jsx';

const NAV_ITEMS = [
  { to: '/admin/documents', label: 'Documents', icon: DocumentIcon, roles: [ROLES.ADMIN] },
  { to: '/admin/conversations', label: 'Conversations', icon: ChatIcon, roles: [ROLES.ADMIN, ROLES.STAFF] },
  { to: '/admin/unanswered', label: 'Unanswered', icon: QuestionIcon, roles: [ROLES.ADMIN, ROLES.STAFF] },
  { to: '/admin/widget', label: 'Widget', icon: CodeIcon, roles: [ROLES.ADMIN] },
  { to: '/admin/team', label: 'Team', icon: UsersIcon, roles: [ROLES.ADMIN] },
];

function navLinkClassName({ isActive }) {
  const base = 'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors';
  return isActive
    ? `${base} bg-accent-50 text-accent-800`
    : `${base} text-stone-600 hover:bg-stone-100 hover:text-stone-900`;
}

export default function AdminLayout() {
  const { user, tenant, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const navItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-medium text-accent-800 shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-stone-200 bg-white px-4 md:hidden">
        <BrandMark />
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="admin-sidebar"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          className="rounded-lg p-2 text-stone-600 hover:bg-stone-100"
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </header>

      <aside
        id="admin-sidebar"
        className={`${menuOpen ? 'flex' : 'hidden'} flex-col border-b border-stone-200 bg-white md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:border-b-0 md:border-r`}
      >
        <div className="hidden px-5 pb-2 pt-6 md:block">
          <BrandMark />
        </div>

        <div className="px-5 pb-4 pt-4 md:pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Workspace</p>
          <p className="mt-0.5 truncate text-sm font-semibold text-stone-900" title={tenant.name}>
            {tenant.name}
          </p>
        </div>

        <nav aria-label="Main" className="px-3">
          <ul className="space-y-1">
            {navItems.map(({ to, label, icon: IconComponent }) => (
              <li key={to}>
                <NavLink to={to} className={navLinkClassName}>
                  <IconComponent className="h-5 w-5 shrink-0" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-6 space-y-3 border-t border-stone-200 p-4 md:mt-auto">
          <CopyChatLinkButton slug={tenant.slug} />
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-stone-900" title={user.email}>
                {user.name}
              </p>
              <p className="text-xs text-stone-500">{ROLE_LABELS[user.role] ?? user.role}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            >
              <LogoutIcon className="h-4 w-4" />
              Log out
            </button>
          </div>
        </div>
      </aside>

      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
