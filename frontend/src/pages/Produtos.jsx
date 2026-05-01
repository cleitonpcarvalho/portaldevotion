import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../lib/api'

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

function hasValidImageUrl(imageUrl) {
  return typeof imageUrl === 'string' && imageUrl.trim().toLowerCase().startsWith('http')
}

function ProductImage({ imageUrl, alt }) {
  const [failed, setFailed] = useState(false)
  const canRender = hasValidImageUrl(imageUrl) && !failed

  if (!canRender) {
    return (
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
    )
  }

  return <img src={imageUrl} alt={alt} className="h-full w-full object-cover" onError={() => setFailed(true)} />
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
    <main className="page-shell">
      <header className="page-header">
        <h1 className="page-title">Produtos</h1>
        <p className="page-subtitle">Selecione produtos e registe a sua encomenda.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? <div className="error-devotion">{actionError}</div> : null}

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <section className="grid gap-5 md:grid-cols-2">
          {products.length ? (
            products.map((product) => (
              <article key={product.id} className="brand-card overflow-hidden !p-0">
                <div className="h-[200px] w-full bg-black/20">
                  <ProductImage imageUrl={product.image_url} alt={product.name} />
                </div>
                <div className="p-5">
                  <h2 className="page-title !mb-2 !text-[26px]">{product.name}</h2>
                  <p className="mb-3 text-sm text-brand-light/80">{product.description || 'Descrição indisponível.'}</p>
                  <p className="text-sm text-brand-light/80">Preço distribuidora: {formatEuro(product.price_admin)}</p>
                  <p className="mb-4 text-sm text-brand-light/80">Pontos: {product.points}</p>
                  <button type="button" className="btn btn-secondary" onClick={() => addToCart(product)}>
                    Adicionar ao Carrinho
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="empty-devotion md:col-span-2">Não existem produtos ativos para encomenda neste momento.</div>
          )}
        </section>

        <aside className="brand-card h-fit">
          <h2 className="page-title !mb-4 !text-[30px]">Carrinho</h2>
          {!cartItems.length ? <p className="text-sm text-brand-light/75">Sem produtos selecionados.</p> : null}
          <div className="space-y-4">
            {cartItems.map((item) => (
              <div key={item.id} className="border-b border-brand-light/15 pb-3">
                <p className="text-sm font-semibold text-brand-light">{item.name}</p>
                <p className="text-xs text-brand-light/70">{formatEuro(item.price_admin)} por unidade</p>
                <div className="mt-2 flex items-center gap-2">
                  <button type="button" className="btn btn-secondary" onClick={() => changeQuantity(item.id, -1)}>
                    -
                  </button>
                  <span className="min-w-8 text-center text-sm">{item.quantity}</span>
                  <button type="button" className="btn btn-secondary" onClick={() => changeQuantity(item.id, 1)}>
                    +
                  </button>
                  <button type="button" className="btn btn-danger ml-auto" onClick={() => removeFromCart(item.id)}>
                    Remover
                  </button>
                </div>
                <p className="mt-2 text-sm text-brand-light">{formatEuro(Number(item.price_admin) * item.quantity)}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-brand-light/20 pt-4">
            <p className="brand-label">Total</p>
            <p className="stats-number">{formatEuro(cartTotal)}</p>
            <button type="button" className="btn btn-primary mt-4 w-full" onClick={submitOrder} disabled={submitting}>
              {submitting ? 'A processar...' : 'Finalizar Encomenda'}
            </button>
          </div>
        </aside>
      </div>

      {successOrder ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-4">
          <div className="brand-card w-full max-w-lg">
            <h3 className="page-title !mb-3 !text-[32px]">Encomenda Registada</h3>
            <p className="stats-label">Código da encomenda</p>
            <p className="mb-3 text-3xl font-semibold uppercase tracking-[2px] text-brand-gold">{successOrder.order_code}</p>
            <p className="text-sm text-brand-light/80">Total: {formatEuro(successOrder.total_amount)}</p>
            <div className="mt-4 border-t border-brand-light/20 pt-4 text-sm">
              <p className="text-brand-light/80">IBAN: {successOrder.payment_instructions?.iban}</p>
              <p className="text-brand-light/80">Referência: {successOrder.payment_instructions?.reference || successOrder.order_code}</p>
              <p className="mt-2 text-brand-light/80">
                Efectue a transferência bancária para o IBAN indicado e use o código como referência de pagamento.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setCart({})
                  setSuccessOrder(null)
                }}
              >
                Já Efectuei a Transferência
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setCart({})
                  setSuccessOrder(null)
                }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  )
}
