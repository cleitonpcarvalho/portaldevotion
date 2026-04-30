import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import { apiClient } from './lib/api'
import logoUrl from './assets/logo-devotion.webp'
import AdminConfiguracoes from './pages/AdminConfiguracoes'
import AdminDashboard from './pages/AdminDashboard'
import AdminProdutos from './pages/AdminProdutos'
import AdminUtilizadores from './pages/AdminUtilizadores'
import Catalogo from './pages/Catalogo'
import Dashboard from './pages/Dashboard'
import Encomendas from './pages/Encomendas'
import Login from './pages/Login'
import Perfil from './pages/Perfil'
import Produtos from './pages/Produtos'
import Rede from './pages/Rede'
import Register from './pages/Register'
import { SESSION_STORAGE_KEY, useSessionStore } from './stores/useSessionStore'

function AppContent() {
  const location = useLocation()
  const navigate = useNavigate()
  const accessToken = useSessionStore((state) => state.accessToken)
  const refreshToken = useSessionStore((state) => state.refreshToken)
  const user = useSessionStore((state) => state.user)
  const hasHydrated = useSessionStore((state) => state.hasHydrated)
  const setHydrated = useSessionStore((state) => state.setHydrated)
  const setSession = useSessionStore((state) => state.setSession)
  const clearSession = useSessionStore((state) => state.clearSession)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
      if (!raw) {
        return
      }
      const parsed = JSON.parse(raw)
      if (parsed?.accessToken && parsed?.refreshToken && parsed?.user) {
        setSession({
          access: parsed.accessToken,
          refresh: parsed.refreshToken,
          user: parsed.user,
        })
      }
    } catch {
      // Ignorar falhas de leitura de storage para evitar crash de runtime.
    } finally {
      setHydrated(true)
    }
  }, [setHydrated, setSession])

  useEffect(() => {
    if (!hasHydrated) {
      return
    }

    try {
      if (accessToken && refreshToken && user) {
        window.localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({
            accessToken,
            refreshToken,
            user,
          }),
        )
      } else {
        window.localStorage.removeItem(SESSION_STORAGE_KEY)
      }
    } catch {
      // Ignorar falhas de escrita de storage para evitar crash de runtime.
    }
  }, [accessToken, refreshToken, user, hasHydrated])

  const isAuthenticated = Boolean(accessToken)
  const isAdmin = user?.role === 'admin'

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await apiClient.post('/auth/logout/', { refresh: refreshToken })
      }
    } catch {
      // Encerrar sessão local mesmo em caso de falha no servidor.
    } finally {
      clearSession()
      setMenuOpen(false)
      navigate('/login', { replace: true })
    }
  }

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  const adminLinks = [
    { to: '/dashboard', label: 'Início' },
    { to: '/admin/produtos', label: 'Produtos' },
    { to: '/encomendas', label: 'Encomendas' },
    { to: '/rede', label: 'Gestão de Rede' },
    { to: '/admin/utilizadores', label: 'Utilizadores' },
    { to: '/admin/configuracoes', label: 'Configurações' },
    { to: '/admin/dashboard', label: 'Painel Admin' },
    { to: '/perfil', label: 'O Meu Perfil' },
  ]

  const distribuidoraLinks = [
    { to: '/dashboard', label: 'Início' },
    { to: '/produtos', label: 'Produtos' },
    { to: '/encomendas', label: 'Encomendas' },
    { to: '/rede', label: 'A Minha Rede' },
    { to: '/perfil', label: 'O Meu Perfil' },
  ]

  const links = isAdmin ? adminLinks : distribuidoraLinks

  const navLinkClassName = ({ isActive }) =>
    `brand-pill border px-4 py-2 text-xs uppercase tracking-luxury transition-all duration-500 ${
      isActive
        ? 'border-brand-gold bg-brand-gold/15 text-brand-gold'
        : 'border-brand-light/35 text-brand-light/80 hover:border-brand-gold hover:text-brand-gold'
    }`

  if (!hasHydrated) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-brand-light/20 bg-black/30">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link to={isAuthenticated ? '/dashboard' : '/catalogo'}>
            <img src={logoUrl} alt="Portal Devotion" style={{ height: '48px', objectFit: 'contain' }} />
          </Link>

          <button
            type="button"
            className="brand-pill border border-brand-light/35 px-3 py-2 text-xs uppercase tracking-luxury text-brand-light/80 hover:border-brand-gold hover:text-brand-gold md:hidden"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Alternar menu"
          >
            Menu
          </button>

          {isAuthenticated ? (
            <nav className={`${menuOpen ? 'flex' : 'hidden'} w-full flex-col gap-2 md:flex md:w-auto md:flex-row md:items-center`}>
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} className={navLinkClassName}>
                  {link.label}
                </NavLink>
              ))}
              <button
                type="button"
                className="brand-pill border border-brand-gold/70 px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15"
                onClick={handleLogout}
              >
                Terminar Sessão
              </button>
            </nav>
          ) : (
            <nav className={`${menuOpen ? 'flex' : 'hidden'} w-full flex-col gap-2 md:flex md:w-auto md:flex-row md:items-center`}>
              <NavLink to="/catalogo" className={navLinkClassName}>
                Catálogo
              </NavLink>
              <NavLink to="/login" className={navLinkClassName}>
                Entrar
              </NavLink>
              <NavLink to="/registar" className={navLinkClassName}>
                Registar
              </NavLink>
            </nav>
          )}
        </div>
      </header>

      <Routes>
        <Route path="/" element={<Navigate to={isAuthenticated ? '/dashboard' : '/catalogo'} replace />} />
        <Route path="/catalogo" element={<Catalogo />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registar" element={<Register />} />
        <Route path="/register" element={<Navigate to="/registar" replace />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/perfil"
          element={
            <ProtectedRoute allowedRoles={['admin', 'distribuidora']}>
              <Perfil />
            </ProtectedRoute>
          }
        />
        <Route
          path="/produtos"
          element={
            <ProtectedRoute allowedRoles={['admin', 'distribuidora']}>
              <Produtos />
            </ProtectedRoute>
          }
        />
        <Route
          path="/encomendas"
          element={
            <ProtectedRoute allowedRoles={['admin', 'distribuidora']}>
              <Encomendas />
            </ProtectedRoute>
          }
        />
        <Route
          path="/rede"
          element={
            <ProtectedRoute allowedRoles={['admin', 'distribuidora']}>
              <Rede />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/produtos"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminProdutos />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/utilizadores"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminUtilizadores />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/configuracoes"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminConfiguracoes />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/catalogo'} replace />} />
      </Routes>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}
