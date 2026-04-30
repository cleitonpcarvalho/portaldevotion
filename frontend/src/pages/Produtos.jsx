import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../lib/api'

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

export default function Produtos() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState('')
  const [successOrder, setSuccessOrder] = useState(null)

  useEffect(() => {
    document.title = 'Portal Devotion | Produtos'

    const loadProducts = async () => {
      try {
        const { data } = await apiClient.get('/products/distribuidora/')
        const onlyActiveProducts = (Array.isArray(data) ? data : []).filter((product) => product.is_active !== false)
        setProducts(onlyActiveProducts)
      } catch {
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [])

  const cartItems = useMemo(() => {
    return Object.values(cart).filter((item) => item.quantity > 0)
  }, [cart])

  const cartTotal = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + Number(item.price_admin) * item.quantity, 0)
  }, [cartItems])

  const addToCart = (product) => {
    setCart((prev) => {
      const current = prev[product.id]
      const quantity = (current?.quantity || 0) + 1
      return {
        ...prev,
        [product.id]: {
          ...product,
          quantity,
        },
      }
    })
  }

  const removeFromCart = (productId) => {
    setCart((prev) => {
      const next = { ...prev }
      delete next[productId]
      return next
    })
  }

  const changeQuantity = (productId, delta) => {
    setCart((prev) => {
      const current = prev[productId]
      if (!current) {
        return prev
      }
      const quantity = Math.max(0, current.quantity + delta)
      if (quantity === 0) {
        const next = { ...prev }
        delete next[productId]
        return next
      }
      return {
        ...prev,
        [productId]: {
          ...current,
          quantity,
        },
      }
    })
  }

  const submitOrder = async () => {
    if (!cartItems.length) {
      setActionError('Adicione pelo menos um produto ao carrinho.')
      return
    }

    setActionError('')
    setSubmitting(true)
    try {
      const payload = {
        items: cartItems.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
        })),
      }
      const { data } = await apiClient.post('/orders/', payload)
      setSuccessOrder(data)
      setCart({})
    } catch {
      setActionError('Não foi possível finalizar a encomenda.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-6 py-10 text-brand-light">
      <header className="mb-8 border-b border-brand-light/20 pb-6">
        <h1 className="font-heading text-3xl uppercase tracking-luxe text-brand-gold md:text-5xl">Produtos</h1>
        <p className="mt-2 text-sm text-brand-light/80">Selecione produtos e registe a sua encomenda.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? (
        <p className="mb-6 rounded-pill border border-red-400/70 bg-red-500/10 px-4 py-2 text-sm text-red-200">{actionError}</p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="grid gap-6 md:grid-cols-2">
          {products.length ? (
            products.map((product) => (
              <article key={product.id} className="brand-card overflow-hidden">
                <div className="h-[200px] w-full bg-black/20">
                  {product.image_url ? (
                    <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div
                      style={{
                        background: 'oklch(0.15 0 0)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '200px',
                        color: 'oklch(0.71 0.085 80)',
                        fontFamily: "'Cormorant Garamond', serif",
                        letterSpacing: '2px',
                      }}
                    >
                      SEM IMAGEM
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <h2 className="mb-2 text-xl uppercase tracking-luxury text-brand-gold">{product.name}</h2>
                  <p className="mb-3 text-sm text-brand-light/80">{product.description || 'Descrição indisponível.'}</p>
                  <p className="text-sm text-brand-light/80">Preço distribuidora: {formatEuro(product.price_admin)}</p>
                  <p className="mb-4 text-sm text-brand-light/80">Pontos: {product.points}</p>
                  <button
                    type="button"
                    className="brand-pill border border-brand-gold/70 px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15"
                    onClick={() => addToCart(product)}
                  >
                    Adicionar ao Carrinho
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="empty-devotion md:col-span-2">Não existem produtos ativos para encomenda neste momento.</div>
          )}
        </section>

        <aside className="brand-card h-fit p-6">
          <h2 className="mb-4 text-2xl uppercase tracking-luxe text-brand-gold">Carrinho</h2>
          {!cartItems.length ? <p className="text-sm text-brand-light/75">Sem produtos selecionados.</p> : null}
          <div className="space-y-4">
            {cartItems.map((item) => (
              <div key={item.id} className="border-b border-brand-light/15 pb-3">
                <p className="text-sm font-semibold text-brand-light">{item.name}</p>
                <p className="text-xs text-brand-light/70">{formatEuro(item.price_admin)} por unidade</p>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    className="brand-pill border border-brand-light/30 px-3 py-1 text-xs hover:border-brand-gold hover:text-brand-gold"
                    onClick={() => changeQuantity(item.id, -1)}
                  >
                    -
                  </button>
                  <span className="min-w-8 text-center text-sm">{item.quantity}</span>
                  <button
                    type="button"
                    className="brand-pill border border-brand-light/30 px-3 py-1 text-xs hover:border-brand-gold hover:text-brand-gold"
                    onClick={() => changeQuantity(item.id, 1)}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="brand-pill ml-auto border border-red-400/50 px-3 py-1 text-xs text-red-200 hover:border-red-300"
                    onClick={() => removeFromCart(item.id)}
                  >
                    Remover
                  </button>
                </div>
                <p className="mt-2 text-sm text-brand-light">{formatEuro(Number(item.price_admin) * item.quantity)}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-brand-light/20 pt-4">
            <p className="text-sm text-brand-light/80">Total</p>
            <p className="text-2xl font-semibold text-brand-gold">{formatEuro(cartTotal)}</p>
            <button
              type="button"
              className="brand-pill mt-4 w-full border border-brand-gold bg-brand-gold/15 px-4 py-2 text-sm uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/25 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={submitOrder}
              disabled={submitting}
            >
              {submitting ? 'A processar...' : 'Finalizar Encomenda'}
            </button>
          </div>
        </aside>
      </div>

      {successOrder ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/70 px-4">
          <div className="brand-card w-full max-w-lg p-6">
            <h3 className="mb-3 text-2xl uppercase tracking-luxe text-brand-gold">Encomenda Registada</h3>
            <p className="mt-1 text-xs uppercase tracking-luxury text-brand-light/70">Código da encomenda</p>
            <p className="mb-3 text-3xl font-semibold uppercase tracking-luxe text-brand-gold">{successOrder.order_code}</p>
            <p className="text-sm text-brand-light/80">Total: {formatEuro(successOrder.total_amount)}</p>
            <div className="mt-4 border-t border-brand-light/20 pt-4 text-sm">
              <p className="text-brand-light/80">IBAN: {successOrder.payment_instructions?.iban}</p>
              <p className="text-brand-light/80">Referência: {successOrder.payment_instructions?.reference || successOrder.order_code}</p>
              <p className="mt-2 text-brand-light/80">Use o código acima como referência da transferência.</p>
            </div>
            <button
              type="button"
              className="brand-pill mt-5 border border-brand-gold px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15"
              onClick={() => {
                setCart({})
                setSuccessOrder(null)
              }}
            >
              Fechar
            </button>
          </div>
        </div>
      ) : null}
    </main>
  )
}
