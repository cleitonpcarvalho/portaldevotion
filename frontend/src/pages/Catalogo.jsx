import { useEffect, useState } from 'react'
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

function ProductCard({ product, onOpen }) {
  return (
    <article className="brand-card overflow-hidden !p-0">
      <div className="h-[200px] w-full bg-black/20">
        <ProductImage imageUrl={product.image_url} alt={product.name} />
      </div>
      <div className="p-5">
        <h3 className="page-title !mb-2 !text-[26px]">{product.name}</h3>
        <p className="mb-4 text-lg font-semibold text-brand-light">{formatEuro(product.price_catalog)}</p>
        <button type="button" className="btn btn-secondary" onClick={() => onOpen(product)}>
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
        setProducts(Array.isArray(data) ? data : [])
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
    <main className="page-shell px-6 py-10">
      <header className="page-header">
        <h1 className="page-title">Catálogo</h1>
        <p className="page-subtitle">Descubra os produtos disponíveis.</p>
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-4">
          <div className="brand-card w-full max-w-lg">
            <h2 className="page-title !mb-3 !text-[32px]">{selectedProduct.name}</h2>
            <p className="mb-2 text-sm text-brand-light/80">{formatEuro(selectedProduct.price_catalog)}</p>
            <p className="text-sm text-brand-light/85">{selectedProduct.description || 'Descrição indisponível.'}</p>
            <button type="button" className="btn btn-secondary mt-5" onClick={() => setSelectedProduct(null)}>
              Fechar
            </button>
          </div>
        </div>
      ) : null}
    </main>
  )
}
