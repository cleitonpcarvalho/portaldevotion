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
    <main className="page-shell">
      <header className="page-header">
        <h1 className="page-title">Painel Admin</h1>
        <p className="page-subtitle">Visão global da operação e da rede.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}

      {stats ? (
        <>
          <section className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <article className="brand-card">
              <p className="stats-label">Total Distribuidoras</p>
              <p className="stats-number">{stats.total_distribuidoras}</p>
            </article>

            <article className="brand-card">
              <p className="stats-label">Ativas Este Mês</p>
              <p className="stats-number">{stats.active_this_month}</p>
            </article>

            <article className="brand-card">
              <p className="stats-label">Encomendas Este Mês</p>
              <p className="stats-number">{stats.total_orders_this_month}</p>
            </article>

            <article className="brand-card">
              <p className="stats-label">Receita Este Mês (€)</p>
              <p className="stats-number">{formatEuro(stats.total_revenue_this_month)}</p>
            </article>

            <article className="brand-card">
              <p className="stats-label">Comissões Pagas (€)</p>
              <p className="stats-number">{formatEuro(stats.total_commissions_this_month)}</p>
            </article>

            <article className="brand-card">
              <p className="stats-label">Encomendas Pendentes</p>
              <p className="stats-number">{stats.pending_orders}</p>
            </article>
          </section>

          <section className="brand-table-wrap">
            <table className="brand-table min-w-[720px]">
              <thead>
                <tr>
                  <th>Nome de utilizador</th>
                  <th>Escalão</th>
                  <th>Volume pessoal</th>
                  <th>Volume de grupo</th>
                </tr>
              </thead>
              <tbody>
                {stats.top_distribuidoras?.length ? (
                  stats.top_distribuidoras.map((item) => (
                    <tr key={item.username}>
                      <td className="font-semibold text-brand-light">{item.username}</td>
                      <td>{item.rank || 'Sem escalão'}</td>
                      <td>{formatEuro(item.personal_volume)}</td>
                      <td>{formatEuro(item.group_volume)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4}>
                      <div className="empty-devotion">Ainda não existem distribuidoras para apresentar.</div>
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
