import { useEffect, useState } from 'react'
import { apiClient } from '../lib/api'

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

function ProductCard({ product, onOpen }) {
  return (
    <article className="brand-card overflow-hidden">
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
        <h3 className="mb-2 text-xl uppercase tracking-luxury text-brand-gold">{product.name}</h3>
        <p className="mb-4 text-lg font-semibold text-brand-light">{formatEuro(product.price_catalog)}</p>
        <button
          type="button"
          className="brand-pill border border-brand-gold/70 px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15"
          onClick={() => onOpen(product)}
        >
          Saber Mais
        </button>
      </div>
    </article>
  )
}

export default function Catalogo() {
  const [products, setProducts] = useState([])
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    document.title = 'Portal Devotion | Catálogo'

    const loadProducts = async () => {
      try {
        const { data } = await apiClient.get('/products/')
        setProducts(data)
      } catch {
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [])

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-6 py-10 text-brand-light">
      <header className="mb-8 border-b border-brand-light/20 pb-6">
        <h1 className="font-heading text-3xl uppercase tracking-luxe text-brand-gold md:text-5xl">Catálogo</h1>
        <p className="mt-2 text-sm text-brand-light/80">Descubra os produtos disponíveis.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}

      <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {products.length ? (
          products.map((product) => <ProductCard key={product.id} product={product} onOpen={setSelectedProduct} />)
        ) : (
          <div className="empty-devotion md:col-span-2 lg:col-span-3">Não existem produtos disponíveis no catálogo.</div>
        )}
      </section>

      {selectedProduct ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/70 px-4">
          <div className="brand-card w-full max-w-lg p-6">
            <h2 className="mb-3 text-2xl uppercase tracking-luxe text-brand-gold">{selectedProduct.name}</h2>
            <p className="mb-2 text-sm text-brand-light/80">{formatEuro(selectedProduct.price_catalog)}</p>
            <p className="text-sm text-brand-light/85">{selectedProduct.description || 'Descrição indisponível.'}</p>
            <button
              type="button"
              className="brand-pill mt-5 border border-brand-gold px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15"
              onClick={() => setSelectedProduct(null)}
            >
              Fechar
            </button>
          </div>
        </div>
      ) : null}
    </main>
  )
}
