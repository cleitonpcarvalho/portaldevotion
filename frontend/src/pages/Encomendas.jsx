import { useEffect, useState } from 'react'
import { apiClient } from '../lib/api'
import { useSessionStore } from '../stores/useSessionStore'

function statusClasses(status) {
  if (status === 'confirmado') {
    return 'border-emerald-400/60 bg-emerald-500/10 text-emerald-200'
  }
  if (status === 'cancelado') {
    return 'border-red-400/60 bg-red-500/10 text-red-200'
  }
  return 'border-brand-gold/60 bg-brand-gold/10 text-brand-gold'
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
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [selectedOrderCode, setSelectedOrderCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState('')

  const isAdmin = user?.role === 'admin'

  const loadOrders = async () => {
    setLoadError(false)
    setActionError('')
    try {
      const { data } = await apiClient.get('/orders/')
      setOrders(data)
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

  const handleConfirm = async (orderCode) => {
    try {
      await apiClient.post(`/orders/${orderCode}/confirm/`)
      if (selectedOrderCode === orderCode) {
        await handleOpenDetail(orderCode)
      }
      await loadOrders()
    } catch {
      setActionError('Não foi possível confirmar a encomenda.')
    }
  }

  const handleCancel = async (orderCode) => {
    try {
      await apiClient.post(`/orders/${orderCode}/cancel/`)
      if (selectedOrderCode === orderCode) {
        await handleOpenDetail(orderCode)
      }
      await loadOrders()
    } catch {
      setActionError('Não foi possível cancelar a encomenda.')
    }
  }

  const handleOpenDetail = async (orderCode) => {
    setDetailLoading(true)
    setSelectedOrderCode(orderCode)
    setActionError('')
    try {
      const { data } = await apiClient.get(`/orders/${orderCode}/`)
      setSelectedOrder(data)
    } catch {
      setActionError('Não foi possível carregar o detalhe da encomenda.')
      setSelectedOrder(null)
    } finally {
      setDetailLoading(false)
    }
  }

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-6 py-10 text-brand-light">
      <header className="mb-8 border-b border-brand-light/20 pb-6">
        <h1 className="font-heading text-3xl uppercase tracking-luxe text-brand-gold md:text-5xl">Encomendas</h1>
        <p className="mt-2 text-sm text-brand-light/80">
          {isAdmin ? 'Vista global de encomendas de toda a rede.' : 'As suas encomendas mais recentes.'}
        </p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? (
        <p className="mb-6 rounded-pill border border-red-400/70 bg-red-500/10 px-4 py-2 text-sm text-red-200">{actionError}</p>
      ) : null}

      <div className="brand-card overflow-x-auto p-4">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-brand-light/20 text-left text-xs uppercase tracking-luxury text-brand-light/70">
              <th className="px-3 py-2">Código</th>
              {isAdmin ? <th className="px-3 py-2">Distribuidora</th> : null}
              <th className="px-3 py-2">Data</th>
              <th className="px-3 py-2">Estado</th>
              <th className="px-3 py-2">Total</th>
              {isAdmin ? <th className="px-3 py-2">Ações</th> : null}
            </tr>
          </thead>
          <tbody>
            {orders.length ? (
              orders.map((order) => (
                <tr key={order.id} className="border-b border-brand-light/10">
                  <td className="px-3 py-3 font-semibold text-brand-light">
                    <button
                      type="button"
                      className="text-left text-brand-gold hover:underline"
                      onClick={() => handleOpenDetail(order.order_code)}
                    >
                      {order.order_code}
                    </button>
                  </td>
                  {isAdmin ? <td className="px-3 py-3 text-brand-light/85">{order.distribuidora?.username}</td> : null}
                  <td className="px-3 py-3 text-brand-light/85">
                    {formatDate(order.created_at)}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`brand-pill border px-3 py-1 text-xs uppercase tracking-luxury ${statusClasses(order.status)}`}>
                      {statusLabel(order.status)}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-brand-light/90">{formatEuro(order.total_amount)}</td>
                  {isAdmin ? (
                    <td className="px-3 py-3">
                      {order.status === 'pendente' ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className="brand-pill border border-emerald-400/60 px-3 py-1 text-xs uppercase tracking-luxury text-emerald-200"
                            onClick={() => handleConfirm(order.order_code)}
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            className="brand-pill border border-red-400/60 px-3 py-1 text-xs uppercase tracking-luxury text-red-200"
                            onClick={() => handleCancel(order.order_code)}
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-brand-light/60">Sem ações</span>
                      )}
                    </td>
                  ) : null}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={isAdmin ? 6 : 4} className="px-3 py-6 text-center text-brand-light/70">
                  Ainda não existem encomendas para apresentar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedOrderCode ? (
        <div className="fixed inset-0 z-30 bg-black/60">
          <button
            type="button"
            className="absolute inset-0 h-full w-full cursor-default"
            aria-label="Fechar painel"
            onClick={() => {
              setSelectedOrderCode('')
              setSelectedOrder(null)
            }}
          />
          <aside className="absolute right-0 top-0 h-full w-full max-w-xl overflow-y-auto border-l border-brand-light/20 bg-brand-dark p-6 text-brand-light">
            <div className="mb-5 flex items-center justify-between border-b border-brand-light/20 pb-4">
              <h2 className="font-heading text-2xl uppercase tracking-luxe text-brand-gold">Detalhe da Encomenda</h2>
              <button
                type="button"
                className="brand-pill border border-brand-light/40 px-3 py-1 text-xs uppercase tracking-luxury hover:border-brand-gold hover:text-brand-gold"
                onClick={() => {
                  setSelectedOrderCode('')
                  setSelectedOrder(null)
                }}
              >
                Fechar
              </button>
            </div>

            {detailLoading ? <div className="loading-devotion">A carregar...</div> : null}

            {!detailLoading && selectedOrder ? (
              <div className="space-y-5 text-sm">
                <div className="space-y-1">
                  <p>
                    <span className="text-brand-light/70">Código:</span> {selectedOrder.order_code}
                  </p>
                  <p>
                    <span className="text-brand-light/70">Estado:</span>{' '}
                    <span className={`brand-pill border px-2 py-1 text-xs uppercase tracking-luxury ${statusClasses(selectedOrder.status)}`}>
                      {statusLabel(selectedOrder.status)}
                    </span>
                  </p>
                  <p>
                    <span className="text-brand-light/70">Total:</span> {formatEuro(selectedOrder.total_amount)}
                  </p>
                  <p>
                    <span className="text-brand-light/70">Referência de pagamento:</span>{' '}
                    {selectedOrder.payment_reference || selectedOrder.order_code}
                  </p>
                </div>

                <div>
                  <h3 className="mb-3 text-lg uppercase tracking-luxury text-brand-gold">Itens</h3>
                  {selectedOrder.items?.length ? (
                    <ul className="space-y-3">
                      {selectedOrder.items.map((item) => (
                        <li key={item.id} className="brand-card p-3">
                          <p className="font-semibold text-brand-light">{item.product_name}</p>
                          <p className="text-brand-light/80">Quantidade: {item.quantity}</p>
                          <p className="text-brand-light/80">Preço unitário: {formatEuro(item.unit_price)}</p>
                          <p className="text-brand-light/80">Subtotal: {formatEuro(item.subtotal)}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="empty-devotion">Sem itens registados nesta encomenda.</div>
                  )}
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}
    </main>
  )
}
