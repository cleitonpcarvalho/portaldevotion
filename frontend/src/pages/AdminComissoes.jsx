import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../lib/api'

function currentMonthValue() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function buildMonthOptions(total = 12) {
  const now = new Date()
  const options = []

  for (let i = 0; i < total; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const label = new Intl.DateTimeFormat('pt-PT', { month: 'long', year: 'numeric' }).format(date)
    options.push({ value, label: label.charAt(0).toUpperCase() + label.slice(1) })
  }

  return options
}

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

export default function AdminComissoes() {
  const [selectedMonth, setSelectedMonth] = useState(currentMonthValue())
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const monthOptions = useMemo(() => buildMonthOptions(18), [])

  const loadReport = async (monthValue) => {
    setLoadError(false)
    try {
      const { data } = await apiClient.get('/admin/commissions/', {
        params: { month: monthValue },
      })
      setReport(data)
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    document.title = 'Portal Devotion | Comissões'
  }, [])

  useEffect(() => {
    setLoading(true)
    loadReport(selectedMonth)
  }, [selectedMonth])

  const entries = useMemo(() => {
    const rawEntries = Array.isArray(report?.entries) ? report.entries : []
    return [...rawEntries].sort((a, b) => Number(b.total_earned || 0) - Number(a.total_earned || 0))
  }, [report?.entries])

  const totalDistributed = Number(report?.total_distributed || 0)
  const companyRevenue = Number(report?.company_revenue || 0)
  const totalBilled = totalDistributed + companyRevenue

  const pendingPayments = useMemo(() => {
    const grouped = new Map()

    for (const entry of entries) {
      const key = entry.distribuidora
      const current = grouped.get(key) || {
        distribuidora: entry.distribuidora,
        rank: entry.rank || 'Sem escalão',
        total: 0,
      }
      current.total += Number(entry.total_earned || 0)
      grouped.set(key, current)
    }

    return [...grouped.values()].sort((a, b) => b.total - a.total)
  }, [entries])

  const exportPendingPayments = () => {
    if (!pendingPayments.length) {
      return
    }

    const lines = [
      `Comissões pendentes - ${selectedMonth}`,
      '',
      ...pendingPayments.map((item) => `${item.distribuidora} | Escalão: ${item.rank} | Total: ${formatEuro(item.total)}`),
    ]

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `comissoes-pendentes-${selectedMonth}.txt`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <h1 className="page-title">Comissões</h1>
        <p className="page-subtitle">Resumo financeiro da rede e distribuição mensal de comissões.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar relatório. Tente novamente.</div> : null}

      <section className="brand-card mb-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="page-title !text-[32px]">Visão Mensal</h2>
            <p className="page-subtitle !mt-1">Selecione o mês para atualizar os indicadores.</p>
          </div>
          <label>
            <span className="brand-label">Mês</span>
            <select className="brand-select min-w-[220px]" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value} className="bg-black text-brand-light">
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <article className="brand-card !p-5">
            <p className="stats-label">Total Faturado</p>
            <p className="stats-number">{formatEuro(totalBilled)}</p>
          </article>
          <article className="brand-card !p-5">
            <p className="stats-label">Total Pago à Rede</p>
            <p className="mt-1 text-[clamp(1.7rem,4vw,36px)] font-semibold leading-none text-emerald-300">{formatEuro(totalDistributed)}</p>
          </article>
          <article className="brand-card !p-5">
            <p className="stats-label">Receita da Empresa</p>
            <p className="stats-number">{formatEuro(companyRevenue)}</p>
          </article>
        </div>
      </section>

      <div className="section-divider mb-6" />

      <section className="brand-table-wrap mb-6">
        <div className="px-6 pt-6">
          <h2 className="page-title !text-[32px]">Comissões por Distribuidora</h2>
        </div>
        <table className="brand-table min-w-[940px]">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Escalão</th>
              <th>Nível de Rede</th>
              <th>Valor a Receber</th>
              <th>Mês</th>
            </tr>
          </thead>
          <tbody>
            {entries.length ? (
              <>
                {entries.map((entry, index) => (
                  <tr key={`${entry.distribuidora}-${entry.network_level}-${index}`}>
                    <td className="font-semibold text-brand-light">{entry.distribuidora}</td>
                    <td>{entry.rank || 'Sem escalão'}</td>
                    <td>Nível {entry.network_level}</td>
                    <td>{formatEuro(entry.total_earned)}</td>
                    <td>{report?.month || '-'}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={3} className="text-right font-semibold text-brand-light">
                    Total
                  </td>
                  <td className="font-semibold text-brand-gold">{formatEuro(totalDistributed)}</td>
                  <td />
                </tr>
              </>
            ) : (
              <tr>
                <td colSpan={5}>
                  <div className="empty-devotion">Sem comissões registadas para este mês.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <div className="section-divider mb-6" />

      <section className="brand-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="page-title !text-[32px]">Pagamentos Pendentes</h2>
            <p className="page-subtitle !mt-1">Lista para processamento manual de pagamento de comissões.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={exportPendingPayments} disabled={!pendingPayments.length}>
            Exportar
          </button>
        </div>

        {pendingPayments.length ? (
          <div className="space-y-3">
            {pendingPayments.map((item) => (
              <div
                key={item.distribuidora}
                className="rounded-sm border border-[color:var(--color-border-gold-soft)] bg-[oklch(0.09_0_0)] px-4 py-3"
              >
                <p className="font-semibold text-brand-light">{item.distribuidora}</p>
                <p className="text-sm text-brand-light/80">Escalão: {item.rank}</p>
                <p className="mt-1 text-sm text-brand-gold">Total acumulado: {formatEuro(item.total)}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-devotion">Sem pagamentos pendentes para o mês selecionado.</div>
        )}
      </section>
    </main>
  )
}
