import { useEffect, useState } from 'react'
import { apiClient } from '../lib/api'

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    document.title = 'Portal Devotion | Painel Admin'

    const loadDashboard = async () => {
      setLoadError(false)
      try {
        const { data } = await apiClient.get('/admin/dashboard/')
        setStats(data)
      } catch {
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-6 py-10 text-brand-light">
      <header className="mb-8 border-b border-brand-light/20 pb-6">
        <h1 className="font-heading text-3xl uppercase tracking-luxe text-brand-gold md:text-5xl">Painel Admin</h1>
        <p className="mt-2 text-sm text-brand-light/80">Visão global da operação e da rede.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}

      {stats ? (
        <>
          <section className="mb-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <article className="brand-card p-5">
              <p className="text-xs uppercase tracking-luxury text-brand-light/70">Total Distribuidoras</p>
              <p className="mt-2 text-2xl font-semibold text-brand-gold">{stats.total_distribuidoras}</p>
            </article>

            <article className="brand-card p-5">
              <p className="text-xs uppercase tracking-luxury text-brand-light/70">Ativas Este Mês</p>
              <p className="mt-2 text-2xl font-semibold text-brand-gold">{stats.active_this_month}</p>
            </article>

            <article className="brand-card p-5">
              <p className="text-xs uppercase tracking-luxury text-brand-light/70">Encomendas Este Mês</p>
              <p className="mt-2 text-2xl font-semibold text-brand-gold">{stats.total_orders_this_month}</p>
            </article>

            <article className="brand-card p-5">
              <p className="text-xs uppercase tracking-luxury text-brand-light/70">Receita Este Mês (€)</p>
              <p className="mt-2 text-2xl font-semibold text-brand-gold">{formatEuro(stats.total_revenue_this_month)}</p>
            </article>

            <article className="brand-card p-5">
              <p className="text-xs uppercase tracking-luxury text-brand-light/70">Comissões Pagas (€)</p>
              <p className="mt-2 text-2xl font-semibold text-brand-gold">{formatEuro(stats.total_commissions_this_month)}</p>
            </article>

            <article className="brand-card p-5">
              <p className="text-xs uppercase tracking-luxury text-brand-light/70">Encomendas Pendentes</p>
              <p className="mt-2 text-2xl font-semibold text-brand-gold">{stats.pending_orders}</p>
            </article>
          </section>

          <section className="brand-card overflow-x-auto p-4">
            <h2 className="mb-4 text-2xl uppercase tracking-luxe text-brand-gold">Top Distribuidoras</h2>
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-brand-light/20 text-left text-xs uppercase tracking-luxury text-brand-light/70">
                  <th className="px-3 py-2">Nome de utilizador</th>
                  <th className="px-3 py-2">Escalão</th>
                  <th className="px-3 py-2">Volume pessoal</th>
                  <th className="px-3 py-2">Volume de grupo</th>
                </tr>
              </thead>
              <tbody>
                {stats.top_distribuidoras?.length ? (
                  stats.top_distribuidoras.map((item) => (
                    <tr key={item.username} className="border-b border-brand-light/10">
                      <td className="px-3 py-3 font-semibold text-brand-light">{item.username}</td>
                      <td className="px-3 py-3 text-brand-light/85">{item.rank || 'Sem escalão'}</td>
                      <td className="px-3 py-3 text-brand-light/85">{formatEuro(item.personal_volume)}</td>
                      <td className="px-3 py-3 text-brand-light/85">{formatEuro(item.group_volume)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-brand-light/70">
                      Ainda não existem distribuidoras para apresentar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        </>
      ) : (
        <div className="empty-devotion">Sem dados disponíveis para o dashboard.</div>
      )}
    </main>
  )
}
