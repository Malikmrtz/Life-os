import { Suspense, useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Avatar, Logo, SaveStatus } from './Brand'
import { MAIN_NAV, MORE_NAV, MORE_TAB, isActive, isMoreActive } from './nav'
import { ConfirmDialog, Toasts } from '../ui/Feedback'
import { GlobalSheets } from '../forms/GlobalSheets'
import { useStore } from '../../store/useStore'
import { ErrorBoundary } from '../ErrorBoundary'

function Sidebar() {
  const name = useStore((s) => s.data.settings.name)
  const items = [...MAIN_NAV, ...MORE_NAV]
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-bg px-3 py-5 md:flex">
      <Link to="/" className="mb-7 flex items-center gap-3 rounded-xl px-2 py-1">
        <Logo size={32} />
        <span className="text-[17px] font-semibold tracking-tight">LIFE OS</span>
      </Link>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5">
        {items.map((n, i) => (
          <div key={n.to}>
            {i === MAIN_NAV.length && <div className="mx-3 my-2.5 h-px bg-line" />}
            <NavLink
              to={n.to}
              end={n.to === '/'}
              className={({ isActive: active }) =>
                `flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                  active ? 'bg-elevated text-ink' : 'text-muted hover:bg-card hover:text-ink'
                }`
              }
            >
              {({ isActive: active }) => (
                <>
                  <n.Icon size={18} className={active ? 'text-accent' : ''} aria-hidden />
                  {n.label}
                </>
              )}
            </NavLink>
          </div>
        ))}
      </nav>
      <div className="mt-4 rounded-tile border border-line bg-card p-3">
        <Link to="/settings" className="flex items-center gap-2.5">
          <Avatar name={name} size={34} />
          <span className="min-w-0 truncate text-sm font-medium">{name || 'Add your name'}</span>
        </Link>
        <SaveStatus className="mt-2.5" />
      </div>
    </aside>
  )
}

function BottomNav() {
  const { pathname } = useLocation()
  const tabs = [...MAIN_NAV, MORE_TAB]
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/90 backdrop-blur-xl md:hidden"
      style={{ paddingBottom: 'var(--safe-bottom)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)' }}
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((t) => {
          const active = t.to === '/more' ? isMoreActive(pathname) : isActive(pathname, t.to)
          return (
            <li key={t.to}>
              <Link
                to={t.to}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-accent' : 'text-muted'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    className="absolute top-0 h-[3px] w-8 rounded-b-full bg-accent"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
                <t.Icon size={22} strokeWidth={active ? 2.3 : 1.9} aria-hidden />
                {t.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function AppShell() {
  const { pathname } = useLocation()
  // Every screen starts at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0E1A13]"
      >
        Skip to content
      </a>
      <Sidebar />
      <main
        id="main"
        className="mx-auto w-full min-w-0 max-w-[1040px] px-4 pb-[calc(6.5rem+var(--safe-bottom))] pt-[calc(1.25rem+var(--safe-top))] sm:px-6 md:ml-60 md:w-auto md:max-w-none md:px-8 md:pb-12 md:pt-8 lg:px-10"
      >
        <div className="mx-auto max-w-[980px]">
          <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
            <ErrorBoundary resetKey={pathname}>
              <Suspense fallback={<div className="grid h-40 place-items-center text-sm text-muted" role="status">Loading…</div>}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </motion.div>
        </div>
      </main>
      <BottomNav />
      <GlobalSheets />
      <ConfirmDialog />
      <Toasts />
    </div>
  )
}
