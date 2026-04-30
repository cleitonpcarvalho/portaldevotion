import { useEffect, useMemo, useState } from 'react'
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

function TreeNode({ node, depth = 0 }) {
  const hasDirects = Boolean(node.directs?.length)
  const [expanded, setExpanded] = useState(depth < 1)

  const initials = (node.user.username || '?').slice(0, 2).toUpperCase()
  const isActive = Boolean(node.user.is_active_this_month)

  return (
    <div className="relative pl-8">
      {depth > 0 ? <span className="absolute left-3 top-0 h-full border-l border-brand-light/20" /> : null}

      <div className="relative mb-4">
        {depth > 0 ? <span className="absolute -left-5 top-7 w-5 border-t border-brand-light/20" /> : null}

        <button
          type="button"
          className="brand-card block w-full p-4 text-left"
          onClick={() => {
            if (hasDirects) {
              setExpanded((prev) => !prev)
            }
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-pill border border-brand-gold/70 text-xs font-semibold text-brand-gold">
                {initials}
              </div>
              <div>
                <p className="text-sm font-semibold text-brand-light">{node.user.username}</p>
                <p className="text-xs text-brand-light/75">{node.user.rank || 'Sem escalão'}</p>
              </div>
            </div>

            <div className="text-right text-xs">
              <p className="text-brand-light/70">Volume pessoal</p>
              <p className="font-semibold text-brand-gold">{formatEuro(node.user.personal_volume_this_month)}</p>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className={`h-2.5 w-2.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-red-400'}`} />
              <span className={isActive ? 'text-emerald-200' : 'text-red-200'}>{isActive ? 'Ativa' : 'Inativa'}</span>
            </div>
          </div>

          {hasDirects ? (
            <p className="mt-3 text-xs uppercase tracking-luxury text-brand-light/65">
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
  const [tree, setTree] = useState(null)
  const [stats, setStats] = useState(null)
  const [profile, setProfile] = useState(null)
  const [commissions, setCommissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    document.title = 'Portal Devotion | A Minha Rede'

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

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-6 py-10 text-brand-light">
      <header className="mb-8 border-b border-brand-light/20 pb-6">
        <h1 className="font-heading text-3xl uppercase tracking-luxe text-brand-gold md:text-5xl">A Minha Rede</h1>
        <p className="mt-2 text-sm text-brand-light/80">Acompanhe desempenho, comissões e estrutura da sua organização.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}

      {stats ? (
        <section className="mb-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <article className="brand-card p-5">
            <p className="text-xs uppercase tracking-luxury text-brand-light/70">Escalão atual</p>
            <p className="mt-2 text-2xl font-semibold text-brand-gold">{stats.rank?.name || 'Sem escalão'}</p>
            <p className="mt-1 text-xs text-brand-light/75">Nível {stats.rank?.level || '-'}</p>
          </article>

          <article className="brand-card p-5">
            <p className="text-xs uppercase tracking-luxury text-brand-light/70">Volume pessoal este mês</p>
            <p className="mt-2 text-2xl font-semibold text-brand-gold">{formatEuro(stats.personal_volume)}</p>
          </article>

          <article className="brand-card p-5">
            <p className="text-xs uppercase tracking-luxury text-brand-light/70">Volume de grupo este mês</p>
            <p className="mt-2 text-2xl font-semibold text-brand-gold">{formatEuro(stats.group_volume)}</p>
          </article>

          <article className="brand-card p-5">
            <p className="text-xs uppercase tracking-luxury text-brand-light/70">Diretos qualificados</p>
            <p className="mt-2 text-2xl font-semibold text-brand-gold">{stats.qualified_directs}</p>
          </article>

          <article className="brand-card p-5">
            <p className="text-xs uppercase tracking-luxury text-brand-light/70">Estado de atividade</p>
            <span
              className={`brand-pill mt-2 inline-flex border px-3 py-1 text-xs uppercase tracking-luxury ${
                stats.is_active_this_month
                  ? 'border-emerald-400/60 bg-emerald-500/10 text-emerald-200'
                  : 'border-red-400/60 bg-red-500/10 text-red-200'
              }`}
            >
              {stats.is_active_this_month ? 'Ativa' : 'Inativa'}
            </span>
          </article>

          <article className="brand-card p-5">
            <p className="text-xs uppercase tracking-luxury text-brand-light/70">Patrocinadora</p>
            <p className="mt-2 text-2xl font-semibold text-brand-gold">{profile?.sponsor?.username || 'Sem patrocinadora'}</p>
          </article>

          <article className="brand-card p-5">
            <p className="text-xs uppercase tracking-luxury text-brand-light/70">Comissões ganhas este mês</p>
            <p className="mt-2 text-2xl font-semibold text-brand-gold">{formatEuro(currentMonthCommission)}</p>
          </article>

          <article className="brand-card p-5 md:col-span-2 lg:col-span-3">
            <h2 className="mb-3 text-xl uppercase tracking-luxe text-brand-gold">Progresso para o próximo escalão</h2>
            {stats.next_rank ? (
              <>
                <p className="mb-3 text-sm text-brand-light/80">
                  Próximo nível: {stats.next_rank.name} (Nível {stats.next_rank.level})
                </p>
                <div className="space-y-3">
                  <ProgressBar label="Volume pessoal" value={stats.progress_to_next_rank.personal_volume_pct} />
                  <ProgressBar
                    label="Diretos qualificados"
                    value={stats.progress_to_next_rank.qualified_directs_pct}
                  />
                  <ProgressBar label="Volume de grupo" value={stats.progress_to_next_rank.group_volume_pct} />
                </div>
              </>
            ) : (
              <p className="text-sm text-brand-light/80">Já se encontra no escalão mais elevado.</p>
            )}
          </article>
        </section>
      ) : (
        <div className="empty-devotion mb-8">Sem indicadores disponíveis.</div>
      )}

      <section>
        <h2 className="mb-4 text-2xl uppercase tracking-luxe text-brand-gold">Estrutura da Rede</h2>

        {tree ? (
          tree.directs?.length ? (
            <TreeNode node={tree} />
          ) : (
            <div className="brand-card p-5 text-sm text-brand-light/80">
              <p className="mb-2 text-brand-gold">{tree.user.username}</p>
              <p>Sem rede ainda.</p>
            </div>
          )
        ) : (
          <div className="empty-devotion">Sem dados de rede.</div>
        )}
      </section>
    </main>
  )
}
