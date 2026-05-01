import { Fragment, useEffect, useState } from 'react'
import { apiClient } from '../lib/api'
import { useSessionStore } from '../stores/useSessionStore'

function statusClass(status) {
  if (status === 'confirmado') {
    return 'badge badge-active'
  }
  if (status === 'cancelado') {
    return 'badge badge-inactive'
  }
  return 'badge badge-pending'
}

function statusLabel(status) {
  if (status === 'confirmado') {
    return 'Confirmado'
  }
  if (status === 'cancelado') {
    return 'Cancelado'
  }
  return 'Pendente'
}

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

function formatDate(value) {
  if (!value) {
    return '-'
  }

  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}

export default function Encomendas() {
  const user = useSessionStore((state) => state.user)
  const [orders, setOrders] = useState([])
  const [detailsMap, setDetailsMap] = useState({})
  const [expandedCode, setExpandedCode] = useState('')
  const [orderToConfirm, setOrderToConfirm] = useState(null)
  const [confirmationSummary, setConfirmationSummary] = useState(null)

  const [loading, setLoading] = useState(true)
  const [loadingDetailCode, setLoadingDetailCode] = useState('')
  const [confirmingOrderCode, setConfirmingOrderCode] = useState('')
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState('')

  const isAdmin = user?.role === 'admin'

  const loadOrders = async () => {
    setLoadError(false)
    setActionError('')
    try {
      const { data } = await apiClient.get('/orders/')
      setOrders(Array.isArray(data) ? data : [])
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    document.title = 'Portal Devotion | Encomendas'
    loadOrders()
  }, [])

  const loadOrderDetail = async (orderCode) => {
    setLoadingDetailCode(orderCode)
    setActionError('')
    try {
      const { data } = await apiClient.get(`/orders/${orderCode}/`)
      setDetailsMap((prev) => ({
        ...prev,
        [orderCode]: data,
      }))
    } catch {
      setActionError('Não foi possível carregar o detalhe da encomenda.')
    } finally {
      setLoadingDetailCode('')
    }
  }

  const handleToggleOrder = async (orderCode) => {
    if (expandedCode === orderCode) {
      setExpandedCode('')
      return
    }

    setExpandedCode(orderCode)
    if (!detailsMap[orderCode]) {
      await loadOrderDetail(orderCode)
    }
  }

  const refreshOrderDetailIfExpanded = async (orderCode) => {
    if (expandedCode === orderCode) {
      await loadOrderDetail(orderCode)
    }
  }

  const handleOpenConfirmModal = (order) => {
    setActionError('')
    setOrderToConfirm(order)
  }

  const handleCloseConfirmModal = () => {
    if (confirmingOrderCode) {
      return
    }
    setOrderToConfirm(null)
  }

  const handleConfirm = async () => {
    if (!orderToConfirm?.order_code) {
      return
    }

    const orderCode = orderToConfirm.order_code
    setConfirmingOrderCode(orderCode)
    try {
      const { data } = await apiClient.post(`/orders/${orderCode}/confirm/`)
      setOrderToConfirm(null)

      const summary = data?.financial_summary || {}
      setConfirmationSummary({
        orderCode: data?.order_code || orderCode,
        totalOrderValue: summary.total_order_value ?? 0,
        totalCommissionsDistributed: summary.total_commissions_distributed ?? 0,
        companyRevenue: summary.company_revenue ?? 0,
        commissionsBreakdown: Array.isArray(summary.commissions_breakdown) ? summary.commissions_breakdown : [],
      })
    } catch (requestError) {
      const detail = requestError.response?.data?.detail || 'Não foi possível confirmar a encomenda.'
      setActionError(detail)
    } finally {
      setConfirmingOrderCode('')
    }
  }

  const closeConfirmationSummary = async () => {
    const orderCode = confirmationSummary?.orderCode
    setConfirmationSummary(null)
    await Promise.all([loadOrders(), orderCode ? refreshOrderDetailIfExpanded(orderCode) : Promise.resolve()])
  }

  const handleCancel = async (orderCode) => {
    try {
      await apiClient.post(`/orders/${orderCode}/cancel/`)
      await Promise.all([loadOrders(), refreshOrderDetailIfExpanded(orderCode)])
    } catch {
      setActionError('Não foi possível cancelar a encomenda.')
    }
  }

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <h1 className="page-title">Encomendas</h1>
        <p className="page-subtitle">
          {isAdmin ? 'Vista global de encomendas de toda a rede.' : 'As suas encomendas mais recentes.'}
        </p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? <div className="error-devotion">{actionError}</div> : null}

      <section className="brand-table-wrap">
        <table className="brand-table">
          <thead>
            <tr>
              <th>Código</th>
              {isAdmin ? <th>Distribuidora</th> : null}
              <th>Data</th>
              <th>Estado</th>
              <th>Total</th>
              {isAdmin ? <th>Ações</th> : null}
            </tr>
          </thead>
          <tbody>
            {orders.length ? (
              orders.map((order) => {
                const detail = detailsMap[order.order_code]
                const isExpanded = expandedCode === order.order_code
                const isLoadingDetail = loadingDetailCode === order.order_code

                return (
                  <Fragment key={order.id}>
                    <tr>
                      <td>
                        <button
                          type="button"
                          className="text-left text-brand-gold underline-offset-4 transition-colors hover:text-brand-light hover:underline"
                          onClick={() => handleToggleOrder(order.order_code)}
                        >
                          {order.order_code}
                        </button>
                      </td>
                      {isAdmin ? <td>{order.distribuidora?.username}</td> : null}
                      <td>{formatDate(order.created_at)}</td>
                      <td>
                        <span className={statusClass(order.status)}>{statusLabel(order.status)}</span>
                      </td>
                      <td>{formatEuro(order.total_amount)}</td>
                      {isAdmin ? (
                        <td>
                          {order.status === 'pendente' ? (
                            <div className="flex flex-wrap gap-2">
                              <button type="button" className="btn btn-secondary" onClick={() => handleOpenConfirmModal(order)}>
                                Confirmar
                              </button>
                              <button type="button" className="btn btn-danger" onClick={() => handleCancel(order.order_code)}>
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-brand-light/65">Sem ações</span>
                          )}
                        </td>
                      ) : null}
                    </tr>

                    {isExpanded ? (
                      <tr className="inline-order-row">
                        <td colSpan={isAdmin ? 6 : 4}>
                          {isLoadingDetail ? (
                            <div className="py-2">A carregar detalhe...</div>
                          ) : detail ? (
                            <div className="grid gap-4 py-2 lg:grid-cols-[1fr_1.3fr]">
                              <div>
                                <p className="brand-label">Código</p>
                                <p>{detail.order_code}</p>
                                <p className="brand-label mt-3">Estado</p>
                                <span className={statusClass(detail.status)}>{statusLabel(detail.status)}</span>
                                <p className="brand-label mt-3">Total</p>
                                <p>{formatEuro(detail.total_amount)}</p>
                                <p className="brand-label mt-3">Referência de pagamento</p>
                                <p>{detail.payment_reference || detail.order_code}</p>
                              </div>

                              <div>
                                <p className="brand-label">Itens da Encomenda</p>
                                {detail.items?.length ? (
                                  <ul className="space-y-2">
                                    {detail.items.map((item) => (
                                      <li
                                        key={item.id}
                                        className="rounded-sm border border-[color:var(--color-border-gold-soft)] bg-black/20 px-3 py-2"
                                      >
                                        <p className="font-medium text-brand-light">{item.product_name}</p>
                                        <p className="text-sm text-brand-light/80">Quantidade: {item.quantity}</p>
                                        <p className="text-sm text-brand-light/80">Preço unitário: {formatEuro(item.unit_price)}</p>
                                        <p className="text-sm text-brand-light/80">Subtotal: {formatEuro(item.subtotal)}</p>
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <div className="empty-devotion !py-3">Sem itens registados nesta encomenda.</div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="py-2 text-sm text-brand-light/75">Não foi possível obter detalhe desta encomenda.</div>
                          )}
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                )
              })
            ) : (
              <tr>
                <td colSpan={isAdmin ? 6 : 4}>
                  <div className="empty-devotion">Ainda não existem encomendas para apresentar.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {confirmationSummary ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-4">
          <div className="brand-card w-full max-w-4xl">
            <h2 className="page-title !mb-1 !text-[38px]">Encomenda Confirmada</h2>
            <p className="mb-4 text-sm text-brand-light/80">Código: {confirmationSummary.orderCode}</p>

            <div className="mb-6 grid gap-4 md:grid-cols-3">
              <article className="brand-card !p-5">
                <p className="stats-label">Valor Total</p>
                <p className="stats-number">{formatEuro(confirmationSummary.totalOrderValue)}</p>
              </article>
              <article className="brand-card !p-5">
                <p className="stats-label">Distribuído à Rede</p>
                <p className="mt-1 text-[clamp(1.7rem,4vw,36px)] font-semibold leading-none text-emerald-300">
                  {formatEuro(confirmationSummary.totalCommissionsDistributed)}
                </p>
              </article>
              <article className="brand-card !p-5">
                <p className="stats-label">Receita da Empresa</p>
                <p className="stats-number">{formatEuro(confirmationSummary.companyRevenue)}</p>
              </article>
            </div>

            <h3 className="page-title !mb-3 !text-[30px]">Distribuição de Comissões</h3>
            <div className="brand-table-wrap">
              <table className="brand-table min-w-[680px]">
                <thead>
                  <tr>
                    <th>Distribuidora</th>
                    <th>Nível de Rede</th>
                    <th>Valor Recebido</th>
                  </tr>
                </thead>
                <tbody>
                  {confirmationSummary.commissionsBreakdown.length ? (
                    <>
                      {confirmationSummary.commissionsBreakdown.map((entry, index) => (
                        <tr key={`${entry.distribuidora}-${entry.network_level}-${index}`}>
                          <td>{entry.distribuidora}</td>
                          <td>Nível {entry.network_level}</td>
                          <td>{formatEuro(entry.amount)}</td>
                        </tr>
                      ))}
                      <tr>
                        <td colSpan={2} className="text-right font-semibold text-brand-light">
                          Total
                        </td>
                        <td className="font-semibold text-brand-gold">{formatEuro(confirmationSummary.totalCommissionsDistributed)}</td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td colSpan={3}>
                        <div className="empty-devotion">Nenhuma comissão distribuída — sem rede activa</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <button type="button" className="btn btn-secondary mt-5" onClick={closeConfirmationSummary}>
              Fechar
            </button>
          </div>
        </div>
      ) : null}

      {orderToConfirm ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-4">
          <div className="brand-card w-full max-w-2xl">
            <h2 className="page-title !mb-2 !text-[34px]">Confirmar Encomenda</h2>
            <p className="text-sm text-brand-light/85">
              Tem a certeza que quer confirmar esta encomenda?
            </p>

            <div className="mt-4 rounded-sm border border-[color:var(--color-border-gold-soft)] bg-black/20 p-4">
              <p className="brand-label">Código</p>
              <p className="text-brand-gold">{orderToConfirm.order_code}</p>
              <p className="brand-label mt-3">Total</p>
              <p>{formatEuro(orderToConfirm.total_amount)}</p>
              <p className="mt-3 text-xs text-brand-light/75">
                Esta ação irá confirmar a encomenda, atualizar volumes e distribuir comissões elegíveis.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="btn btn-secondary" onClick={handleCloseConfirmModal} disabled={Boolean(confirmingOrderCode)}>
                Cancelar
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirm} disabled={Boolean(confirmingOrderCode)}>
                {confirmingOrderCode ? 'A confirmar...' : 'Confirmar Encomenda'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  )
}
