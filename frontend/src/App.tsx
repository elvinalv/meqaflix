import ConfirmationProvider from '@/components/ConfirmationProvider'
import { buttonVariants } from '@/components/ui/button-variants'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { lazy, Suspense, useEffect, useState } from 'react'
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useMatch,
  useNavigate,
} from 'react-router-dom'
import { Bell, Bookmark, Menu, Moon, Search as SearchIcon, Sun, UserRound, X } from 'lucide-react'
import { useSelector } from 'react-redux'
import { api } from '@/lib/api'
import { appearance, language, message, type State } from '@/lib/store'
import { useUi } from '@/lib/ui'
import { Failure, LoadingScreen } from '@/components/Common'
import Home from '@/pages/Home'
import Movies from '@/pages/Movies'
import Series from '@/pages/Series'
import MovieDetails from '@/pages/MovieDetails'
import Search from '@/pages/Search'
import Watchlist from '@/pages/Watchlist'
import NotFound from '@/pages/NotFound'
import Auth from '@/pages/Auth'
const Admin = lazy(() => import('@/pages/Admin'))
import { Dashboard, Notifications, Profile, Settings } from '@/pages/Account'
import { ArticlePage, News } from '@/pages/News'

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="MeqaFlix">
      Meqa<span>Flix</span>
    </Link>
  )
}
function Navbar() {
  const { t, lang, theme, dispatch, act } = useUi()
  const session = api.useSessionQuery()
  const user = session.data?.user
  const unread = api.useNoticesQuery(undefined, { skip: !user }).data?.filter((n) => !n.read).length || 0
  const { key } = useLocation()
  const [openAt, setOpenAt] = useState<string | null>(null)
  const open = openAt === key

  if (openAt !== null && !open) setOpenAt(null)
  const [logout, state] = api.useLogoutMutation()
  const navigate = useNavigate()
  const links = [
    ['/', t('Ana səhifə', 'Home')],
    ['/movies', t('Filmlər', 'Films')],
    ['/series', t('Seriallar', 'Series')],
    ['/news', t('Xəbərlər', 'News')],
  ]
  const account = [
    ['/dashboard', t('İstifadəçi paneli', 'My dashboard')],
    ['/profile', t('Profil', 'Profile')],
    ['/favorites', t('Favoritlər', 'Favorites')],
    ['/notifications', t('Bildirişlər', 'Notifications')],
  ]
  const nav = (items: string[][]) =>
    items.map(([path, label]) => (
      <NavLink end key={path} to={path} onClick={() => setOpenAt(null)}>
        {label}
      </NavLink>
    ))
  return (
    <header className="topbar">
      <div className="wrap navbar">
        <Brand />
        <nav className="nav-links">{nav(links)}</nav>
        <div className="nav-actions">
          <Link
            className={buttonVariants({ variant: 'ghost', size: 'icon', className: 'icon-button' })}
            aria-label={t('Axtarış', 'Search')}
            to="/search"
          >
            <SearchIcon aria-hidden="true" />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="icon-button"
            aria-label={t('Dili dəyiş', 'Change language')}
            onClick={() => dispatch(language(lang === 'az' ? 'en' : 'az'))}
          >
            {lang === 'az' ? 'EN' : 'AZ'}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="icon-button"
            aria-label={t('Mövzunu dəyiş', 'Change theme')}
            onClick={() => dispatch(appearance(theme === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun /> : <Moon />}
          </Button>
          {user ? (
            <Link
              className="icon-button"
              aria-label={t('Bildirişlər', 'Notifications') + ' (' + unread + ')'}
              to="/notifications"
            >
              <Bell />
              {unread > 0 && <sup>{unread}</sup>}
            </Link>
          ) : (
            <Link className={buttonVariants({ className: 'button-link' })} to="/login">
              {t('Daxil ol', 'Sign in')}
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="icon-button"
            aria-label={t('Menyu', 'Menu')}
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpenAt(open ? null : key)}
          >
            {open ? <X /> : user ? <UserRound /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <nav
          id="menu"
          className="mobile-nav"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpenAt(null)
          }}
        >
          {nav(links)}
          {user && nav(account)}
          {user?.role === 'admin' && nav([['/admin', t('Admin paneli', 'Admin dashboard')]])}
          {nav([['/settings', t('Parametrlər', 'Settings')]])}
          {user && (
            <Button
              variant="ghost"
              disabled={state.isLoading}
              onClick={async () => {
                if (await act(logout().unwrap())) {
                  dispatch(api.util.resetApiState())
                  setOpenAt(null)
                  navigate('/')
                }
              }}
            >
              {t('Hesabdan çıx', 'Sign out')}
            </Button>
          )}
        </nav>
      )}
    </header>
  )
}
function Guard({ admin = false }: { admin?: boolean }) {
  const q = api.useSessionQuery(),
    location = useLocation()
  if (q.isError) return <Failure error={q.error} retry={q.refetch} />
  if (!q.data) return <LoadingScreen />
  if (!q.data.user)
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (admin && q.data.user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return <Outlet />
}
export default function App() {
  const { t, lang, theme, dispatch } = useUi()
  const toast = useSelector((s: State) => s.ui.toast)
  const location = useLocation()
  const adminPage = useMatch('/admin')
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.className = theme
    localStorage.setItem('meqaflix-lang', lang)
    localStorage.setItem('meqaflix-theme', theme)
  }, [lang, theme])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname, location.search])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => dispatch(message(null)), 4800)
    return () => clearTimeout(timer)
  }, [toast, dispatch])
  return (
    <ConfirmationProvider>
      <div className="app-shell">
        {!adminPage && <Navbar />}
        <main key={location.pathname} className="route-content">
          <Routes>
            <Route index element={<Home />} />
            <Route path="movies" element={<Movies />} />
            <Route path="series" element={<Series />} />
            <Route path="movie/:id" element={<MovieDetails type="movie" />} />
            <Route path="series/:id" element={<MovieDetails type="series" />} />
            <Route path="search" element={<Search />} />
            <Route path="news" element={<News />} />
            <Route path="news/:id" element={<ArticlePage />} />
            <Route path="login" element={<Auth />} />
            <Route path="register" element={<Auth register />} />
            <Route path="settings" element={<Settings />} />
            <Route element={<Guard />}>
              <Route path="favorites" element={<Watchlist />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="profile" element={<Profile />} />
              <Route path="notifications" element={<Notifications />} />
            </Route>
            <Route element={<Guard admin />}>
              <Route
                path="admin"
                element={
                  <Suspense fallback={<LoadingScreen />}>
                    <Admin />
                  </Suspense>
                }
              />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        {!adminPage && (
          <footer className="footer">
            <div className="wrap footer-inner">
              <Brand />
              <nav>
                <Link to="/favorites">
                  <Bookmark size={15} /> {t('Favoritlər', 'Favorites')}
                </Link>
                <Link to="/settings">{t('Parametrlər', 'Settings')}</Link>
                <Link to="/news">{t('Xəbərlər', 'News')}</Link>
              </nav>
              <small>© {new Date().getFullYear()} MeqaFlix</small>
            </div>
          </footer>
        )}
        {toast && (
          <Alert
            className="toast"
            variant={toast.error ? 'destructive' : 'default'}
            role={toast.error ? 'alert' : 'status'}
          >
            <AlertDescription>{toast.text}</AlertDescription>
            <Button
              variant="ghost"
              size="icon"
              className="icon-button"
              aria-label={t('Bağla', 'Close')}
              onClick={() => dispatch(message(null))}
            >
              <X size={15} />
            </Button>
          </Alert>
        )}
      </div>
    </ConfirmationProvider>
  )
}
