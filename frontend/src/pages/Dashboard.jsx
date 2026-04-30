import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiClient } from '../lib/api'
import { useSessionStore } from '../stores/useSessionStore'

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

function RoleBadge({ role }) {
  const label = role === 'admin' ? 'Admin' : 'Distribuidora'
  return (
    <span className="brand-pill border border-brand-gold/60 bg-brand-gold/10 px-4 py-1 text-xs uppercase tracking-luxury text-brand-gold">
      {label}
    </span>
  )
}

export default function Dashboard() {
  const user = useSessionStore((state) => state.user)
  const profile = useSessionStore((state) => state.profile)
  const setProfile = useSessionStore((state) => state.setProfile)
  const [networkStats, setNetworkStats] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    document.title = 'Portal Devotion | Início'

    const fetchProfile = async () => {
      setLoadError(false)
      try {
        const [meResponse, statsResponse] = await Promise.all([
          apiClient.get('/auth/me/'),
          apiClient.get('/network/my-stats/'),
        ])
        setProfile(meResponse.data)
        setNetworkStats(statsResponse.data)
      } catch {
        setLoadError(true)
      } finally {
        setIsLoading(false)
      }
    }

    fetchProfile()
  }, [setProfile])

  const referralUrl = useMemo(() => {
    const code = profile?.referral_code
    if (!code) {
      return ''
    }
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    return `${origin}/registar?ref=${code}`
  }, [profile])

  const handleCopyLink = async () => {
    if (!referralUrl) {
      return
    }

    try {
      await navigator.clipboard.writeText(referralUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setLoadError(true)
    }
  }

  if (isLoading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-10 text-brand-light">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-brand-light/20 pb-6">
        <div>
          <h1 className="font-heading text-3xl uppercase tracking-luxe text-brand-gold md:text-5xl">Painel</h1>
          <p className="mt-2 text-sm text-brand-light/80">Bem-vinda, {user?.username || profile?.user?.username}</p>
        </div>
        <RoleBadge role={profile?.role || user?.role} />
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}

      <section className="grid gap-6 md:grid-cols-2">
        <article className="brand-card p-6 md:col-span-2">
          <h2 className="mb-4 text-2xl uppercase tracking-luxe text-brand-gold">Navegação Rápida</h2>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/produtos"
              className="brand-pill border border-brand-light/40 px-4 py-2 text-xs uppercase tracking-luxury hover:border-brand-gold hover:text-brand-gold"
            >
              Produtos
            </Link>
            <Link
              to="/encomendas"
              className="brand-pill border border-brand-light/40 px-4 py-2 text-xs uppercase tracking-luxury hover:border-brand-gold hover:text-brand-gold"
            >
              Encomendas
            </Link>
            <Link
              to="/rede"
              className="brand-pill border border-brand-light/40 px-4 py-2 text-xs uppercase tracking-luxury hover:border-brand-gold hover:text-brand-gold"
            >
              Rede
            </Link>
            <Link
              to="/perfil"
              className="brand-pill border border-brand-light/40 px-4 py-2 text-xs uppercase tracking-luxury hover:border-brand-gold hover:text-brand-gold"
            >
              O Meu Perfil
            </Link>
          </div>
        </article>

        <article className="brand-card p-6">
          <h2 className="mb-4 text-2xl uppercase tracking-luxe text-brand-gold">Conta</h2>
          <div className="space-y-2 text-sm">
            <p>
              <span className="text-brand-light/70">Nome de utilizador:</span> {profile?.user?.username}
            </p>
            <p>
              <span className="text-brand-light/70">Email:</span> {profile?.user?.email || 'Não definido'}
            </p>
            <p>
              <span className="text-brand-light/70">Código de referência:</span> {profile?.referral_code}
            </p>
            <p>
              <span className="text-brand-light/70">Escalão:</span> {profile?.rank?.name || 'Sem escalão'}
            </p>
          </div>
        </article>

        <article className="brand-card p-6">
          <h2 className="mb-4 text-2xl uppercase tracking-luxe text-brand-gold">Indicadores Mensais</h2>
          <div className="space-y-2 text-sm">
            <p>
              <span className="text-brand-light/70">Volume pessoal:</span>{' '}
              {formatEuro(networkStats?.personal_volume ?? profile?.personal_volume_this_month)}
            </p>
            <p>
              <span className="text-brand-light/70">Volume de grupo:</span>{' '}
              {formatEuro(networkStats?.group_volume ?? profile?.group_volume_this_month)}
            </p>
            <p>
              <span className="text-brand-light/70">Diretos qualificados:</span>{' '}
              {networkStats?.qualified_directs ?? profile?.qualified_directs_this_month}
            </p>
            <p>
              <span className="text-brand-light/70">Estado de atividade:</span>{' '}
              {(networkStats?.is_active_this_month ?? profile?.is_active_this_month) ? 'Ativa este mês' : 'Inativa este mês'}
            </p>
            <p>
              <span className="text-brand-light/70">Comissões este mês:</span>{' '}
              {formatEuro(networkStats?.total_commissions_this_month)}
            </p>
          </div>
        </article>

        <article className="brand-card border-brand-gold/60 p-6 md:col-span-2">
          <h2 className="mb-3 text-2xl uppercase tracking-luxe text-brand-gold">Partilhar Link de Convite</h2>
          <div className="rounded-none border border-brand-gold/40 bg-black/20 px-4 py-3 font-mono text-xs text-brand-light/90">
            {referralUrl || 'Link indisponível'}
          </div>
          <button
            type="button"
            className="brand-pill mt-4 border border-brand-gold/70 px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15"
            onClick={handleCopyLink}
            disabled={!referralUrl}
          >
            {copied ? 'Copiado!' : 'Copiar Link'}
          </button>
        </article>
      </section>
    </main>
  )
}
