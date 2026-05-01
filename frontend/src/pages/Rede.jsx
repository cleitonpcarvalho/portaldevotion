import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '../lib/api'

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

function ProgressBar({ label, value }) {
  const pct = Math.max(0, Math.min(100, Number(value || 0)))

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs text-brand-light/80">
        <span>{label}</span>
        <span>{pct.toFixed(0)}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-pill bg-brand-light/15">
        <div className="h-full bg-brand-gold transition-all duration-700 ease-brand" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function rankColorClass(rankName) {
  const normalized = String(rankName || '').toLowerCase()

  if (normalized.includes('diamante')) {
    return 'bg-sky-300 text-slate-900'
  }
  if (normalized.includes('ouro') || normalized.includes('gold')) {
    return 'bg-amber-300 text-amber-950'
  }
  if (normalized.includes('prata') || normalized.includes('silver')) {
    return 'bg-zinc-300 text-zinc-900'
  }
  if (normalized.includes('bronze')) {
    return 'bg-orange-300 text-orange-950'
  }

  return 'badge-rank'
}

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

function TreeNode({ node, depth = 0 }) {
  const hasDirects = Boolean(node.directs?.length)
  const [expanded, setExpanded] = useState(depth < 1)
  const [avatarFailed, setAvatarFailed] = useState(false)

  const initials = getInitials(node.user.username)
  const isActive = Boolean(node.user.is_active_this_month)
  const avatarUrl = node.user.avatar_url || ''

  useEffect(() => {
    setAvatarFailed(false)
  }, [avatarUrl])

  return (
    <div className="relative pl-8">
      {depth > 0 ? <span className="absolute left-3 top-0 h-full border-l border-brand-light/20" /> : null}

      <div className="relative mb-4">
        {depth > 0 ? <span className="absolute -left-5 top-7 w-5 border-t border-brand-light/20" /> : null}

        <button
          type="button"
          className="brand-card block w-full !p-5 text-left"
          onClick={() => {
            if (hasDirects) {
              setExpanded((prev) => !prev)
            }
          }}
        >
          <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr_auto] lg:items-center">
            <div className="flex items-center gap-3">
              <div className="avatar-frame avatar-frame-48">
                {avatarUrl && !avatarFailed ? (
                  <img
                    src={avatarUrl}
                    alt={`Avatar de ${node.user.username}`}
                    className="avatar-photo"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-brand-light">{node.user.username}</p>
                <span className={`badge mt-1 ${rankColorClass(node.user.rank)}`}>{node.user.rank || 'Sem escalão'}</span>
              </div>
            </div>

            <div>
              <p className="brand-label">Volume pessoal</p>
              <p className="text-lg font-semibold text-brand-gold">{formatEuro(node.user.personal_volume_this_month)}</p>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className={`h-2.5 w-2.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-red-400'}`} />
              <span className={isActive ? 'text-emerald-200' : 'text-red-200'}>{isActive ? 'Ativa' : 'Inativa'}</span>
            </div>
          </div>

          {hasDirects ? (
            <p className="mt-3 text-xs uppercase tracking-[1.5px] text-brand-light/65">
              {expanded ? 'Ocultar descendência' : `Mostrar descendência (${node.directs.length})`}
            </p>
          ) : (
            <p className="mt-3 text-xs text-brand-light/60">Sem diretos registados.</p>
          )}
        </button>
      </div>

      {hasDirects && expanded ? (
        <div>
          {node.directs.map((directNode) => (
            <TreeNode key={directNode.user.id} node={directNode} depth={depth + 1} />
          ))}
        </div>
      ) : null}
    </div>
  )
}

export default function Rede() {
  const navigate = useNavigate()
  const [tree, setTree] = useState(null)
  const [stats, setStats] = useState(null)
  const [profile, setProfile] = useState(null)
  const [commissions, setCommissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    document.title = 'Portal Devotion | Rede'

    const loadData = async () => {
      setLoadError(false)
      try {
        const [treeResponse, statsResponse, commissionsResponse, profileResponse] = await Promise.all([
          apiClient.get('/network/my-tree/'),
          apiClient.get('/network/my-stats/'),
          apiClient.get('/network/commissions/'),
          apiClient.get('/auth/me/'),
        ])

        setTree(treeResponse.data)
        setStats(statsResponse.data)
        setCommissions(commissionsResponse.data || [])
        setProfile(profileResponse.data)
      } catch {
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const currentMonthCommission = useMemo(() => {
    const now = new Date()
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
    const currentMonthGroup = commissions.find((item) => item.month === monthKey)
    return Number(currentMonthGroup?.total || 0)
  }, [commissions])

  const isAdmin = profile?.role === 'admin'
  const roots = Array.isArray(tree?.roots) ? tree.roots : []

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <button type="button" className="btn btn-secondary mb-4" onClick={() => navigate(-1)}>
          Voltar
        </button>
        <h1 className="page-title">{isAdmin ? 'Rede Completa da Empresa' : 'A Minha Rede'}</h1>
        <p className="page-subtitle">Acompanhe desempenho, comissões e estrutura da sua organização.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}

      {stats ? (
        <section className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <article className="brand-card">
            <p className="stats-label">Escalão atual</p>
            <p className="stats-number !text-[2rem]">{stats.rank?.name || 'Sem escalão'}</p>
            <p className="mt-1 text-xs text-brand-light/75">Nível {stats.rank?.level || '-'}</p>
          </article>

          <article className="brand-card">
            <p className="stats-label">Volume pessoal este mês</p>
            <p className="stats-number">{formatEuro(stats.personal_volume)}</p>
          </article>

          <article className="brand-card">
            <p className="stats-label">Volume de grupo este mês</p>
            <p className="stats-number">{formatEuro(stats.group_volume)}</p>
          </article>

          <article className="brand-card">
            <p className="stats-label">Diretos qualificados</p>
            <p className="stats-number">{stats.qualified_directs}</p>
          </article>

          <article className="brand-card">
            <p className="stats-label">Estado de atividade</p>
            <div className="mt-3">
              <span className={stats.is_active_this_month ? 'badge badge-active' : 'badge badge-inactive'}>
                {stats.is_active_this_month ? 'Ativo' : 'Inativo'}
              </span>
            </div>
          </article>

          <article className="brand-card">
            <p className="stats-label">Patrocinadora</p>
            <p className="stats-number !text-[2rem]">{profile?.sponsor?.username || 'Sem patrocinadora'}</p>
          </article>

          <article className="brand-card md:col-span-2 xl:col-span-3">
            <p className="stats-label">Comissões ganhas este mês</p>
            <p className="stats-number">{formatEuro(currentMonthCommission)}</p>
          </article>

          <article className="brand-card md:col-span-2 xl:col-span-3">
            <h2 className="page-title !text-[32px]">Progresso para o próximo escalão</h2>
            {stats.next_rank ? (
              <>
                <p className="mt-2 mb-4 text-sm text-brand-light/80">
                  Próximo nível: {stats.next_rank.name} (Nível {stats.next_rank.level})
                </p>
                <div className="space-y-3">
                  <ProgressBar label="Volume pessoal" value={stats.progress_to_next_rank.personal_volume_pct} />
                  <ProgressBar label="Diretos qualificados" value={stats.progress_to_next_rank.qualified_directs_pct} />
                  <ProgressBar label="Volume de grupo" value={stats.progress_to_next_rank.group_volume_pct} />
                </div>
              </>
            ) : (
              <p className="empty-devotion !p-0 !text-left">Já se encontra no escalão mais elevado.</p>
            )}
          </article>
        </section>
      ) : (
        <div className="empty-devotion mb-8">Sem indicadores disponíveis.</div>
      )}

      <div className="mb-8 section-divider" />

      <section>
        <h2 className="page-title !mb-4 !text-[34px]">Estrutura da Rede</h2>

        {tree ? (
          isAdmin ? (
            roots.length ? (
              <div className="space-y-3">
                {roots.map((rootNode) => (
                  <TreeNode key={rootNode.user.id} node={rootNode} />
                ))}
              </div>
            ) : (
              <div className="empty-devotion">Sem dados de rede.</div>
            )
          ) : tree.directs?.length ? (
            <TreeNode node={tree} />
          ) : (
            <div className="brand-card">
              <p className="text-brand-gold">{tree.user.username}</p>
              <p className="mt-2 text-sm text-brand-light/80">Sem rede ainda.</p>
            </div>
          )
        ) : (
          <div className="empty-devotion">Sem dados de rede.</div>
        )}
      </section>
    </main>
  )
}
