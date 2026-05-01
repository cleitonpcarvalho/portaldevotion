import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart2,
  CircleDollarSign,
  Home,
  LogOut,
  Network,
  Package,
  Settings,
  ShoppingBag,
  Users,
} from 'lucide-react'
import ProtectedRoute from './components/ProtectedRoute'
import { apiClient } from './lib/api'
import logoUrl from './assets/logo-devotion.webp'
import AdminConfiguracoes from './pages/AdminConfiguracoes'
import AdminComissoes from './pages/AdminComissoes'
import AdminDashboard from './pages/AdminDashboard'
import AdminProdutos from './pages/AdminProdutos'
import AdminUtilizadores from './pages/AdminUtilizadores'
import Catalogo from './pages/Catalogo'
import Dashboard from './pages/Dashboard'
import Encomendas from './pages/Encomendas'
import Login from './pages/Login'
import Produtos from './pages/Produtos'
import Rede from './pages/Rede'
import Register from './pages/Register'
import { SESSION_STORAGE_KEY, useSessionStore } from './stores/useSessionStore'

function getInitials(name) {
  const cleaned = String(name || '').trim()
  if (!cleaned) {
    return '??'
  }

  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }

  return cleaned.slice(0, 2).toUpperCase()
}

function SidebarLink({ to, label, icon: Icon }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `sidebar-link ${isActive ? 'sidebar-link-active' : 'sidebar-link-idle'}`
      }
    >
      <Icon size={18} className="sidebar-link-icon" />
      <span>{label}</span>
    </NavLink>
  )
}

function AppContent() {
  const location = useLocation()
  const navigate = useNavigate()
  const accessToken = useSessionStore((state) => state.accessToken)
  const refreshToken = useSessionStore((state) => state.refreshToken)
  const user = useSessionStore((state) => state.user)
  const profile = useSessionStore((state) => state.profile)
  const hasHydrated = useSessionStore((state) => state.hasHydrated)
  const setHydrated = useSessionStore((state) => state.setHydrated)
  const setSession = useSessionStore((state) => state.setSession)
  const clearSession = useSessionStore((state) => state.clearSession)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false)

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

  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  const avatarUrl = user?.avatar_url || profile?.avatar_url || ''
  useEffect(() => {
    setAvatarLoadFailed(false)
  }, [avatarUrl])

  const isAuthenticated = Boolean(accessToken)
  const isAdmin = user?.role === 'admin'
  const username = user?.username || 'Distribuidora'
  const roleLabel = isAdmin ? 'ADMIN' : 'DISTRIBUIDORA'

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await apiClient.post('/auth/logout/', { refresh: refreshToken })
      }
    } catch {
      // Encerrar sessão local mesmo em caso de falha no servidor.
    } finally {
      clearSession()
      setSidebarOpen(false)
      navigate('/login', { replace: true })
    }
  }

  const adminLinks = useMemo(
    () => [
      { to: '/dashboard', label: 'Início', icon: Home },
      { to: '/admin/produtos', label: 'Produtos Admin', icon: Package },
      { to: '/admin/produtos', label: 'Gestão de Produtos', icon: Package },
      { to: '/admin/comissoes', label: 'Comissões', icon: CircleDollarSign },
      { to: '/encomendas', label: 'Encomendas', icon: ShoppingBag },
      { to: '/rede', label: 'Gestão de Rede', icon: Network },
      { to: '/admin/utilizadores', label: 'Utilizadores', icon: Users },
      { to: '/admin/configuracoes', label: 'Configurações', icon: Settings },
      { to: '/admin/dashboard', label: 'Painel Admin', icon: BarChart2 },
    ],
    [],
  )

  const distribuidoraLinks = useMemo(
    () => [
      { to: '/dashboard', label: 'Início', icon: Home },
      { to: '/produtos', label: 'Produtos', icon: Package },
      { to: '/encomendas', label: 'Encomendas', icon: ShoppingBag },
      { to: '/rede', label: 'A Minha Rede', icon: Network },
    ],
    [],
  )

  const links = isAdmin ? adminLinks : distribuidoraLinks

  if (!hasHydrated) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <div className="min-h-screen">
      {isAuthenticated ? (
        <>
          <button
            type="button"
            className="mobile-sidebar-toggle md:hidden"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Alternar menu lateral"
          >
            {sidebarOpen ? '✕' : '☰'}
          </button>

          {sidebarOpen ? <button type="button" className="mobile-backdrop md:hidden" onClick={() => setSidebarOpen(false)} /> : null}

          <aside className={`app-sidebar ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
            <div className="sidebar-logo-wrap">
              <Link to="/dashboard" className="inline-flex justify-center">
                <img src={logoUrl} alt="Portal Devotion" style={{ height: '56px', objectFit: 'contain' }} />
              </Link>
              <div className="section-divider" />
            </div>

            <nav className="sidebar-nav" aria-label="Navegação principal">
              {links.map((link) => (
                <SidebarLink key={`${link.to}-${link.label}`} to={link.to} label={link.label} icon={link.icon} />
              ))}
            </nav>

            <div className="sidebar-bottom">
              <div className="flex items-center gap-3">
                <div className="avatar-frame avatar-frame-40">
                  {avatarUrl && !avatarLoadFailed ? (
                    <img
                      src={avatarUrl}
                      alt={`Avatar de ${username}`}
                      className="avatar-photo"
                      onError={() => setAvatarLoadFailed(true)}
                    />
                  ) : (
                    <span>{getInitials(username)}</span>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-brand-light">{username}</p>
                  <span className={isAdmin ? 'badge badge-admin' : 'badge badge-rank'}>{roleLabel}</span>
                </div>
              </div>

              <button type="button" className="btn-secondary w-full" onClick={handleLogout}>
                <LogOut size={18} />
                <span>Terminar Sessão</span>
              </button>
            </div>
          </aside>
        </>
      ) : null}

      <div className={`${isAuthenticated ? 'md:ml-[240px]' : ''} min-h-screen`}>
        <div className={`${isAuthenticated ? 'min-h-screen p-5 md:p-8' : 'min-h-screen'}`}>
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
            <Route
              path="/admin/comissoes"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminComissoes />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/catalogo'} replace />} />
          </Routes>
        </div>
      </div>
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
