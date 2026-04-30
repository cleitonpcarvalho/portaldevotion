import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../lib/api'

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

const initialForm = {
  name: '',
  description: '',
  price_admin: '',
  price_catalog: '',
  points: '',
  is_active: true,
  image: null,
}

export default function AdminProdutos() {
  const [products, setProducts] = useState([])
  const [form, setForm] = useState(initialForm)
  const [editingProductId, setEditingProductId] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    document.title = 'Portal Devotion | Admin Produtos'

    const loadProducts = async () => {
      setLoadError(false)
      try {
        const { data } = await apiClient.get('/products/distribuidora/')
        setProducts(Array.isArray(data) ? data : [])
      } catch {
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [])

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-PT'))
  }, [products])

  const refreshProducts = async () => {
    const { data } = await apiClient.get('/products/distribuidora/')
    setProducts(Array.isArray(data) ? data : [])
  }

  const resetForm = () => {
    setForm(initialForm)
    setEditingProductId(null)
  }

  const handleEdit = (product) => {
    setActionError('')
    setSuccess('')
    setEditingProductId(product.id)
    setForm({
      name: product.name || '',
      description: product.description || '',
      price_admin: String(product.price_admin ?? ''),
      price_catalog: String(product.price_catalog ?? ''),
      points: String(product.points ?? ''),
      is_active: Boolean(product.is_active),
      image: null,
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setActionError('')
    setSuccess('')

    try {
      const payload = new FormData()
      payload.append('name', form.name)
      payload.append('description', form.description)
      payload.append('price_admin', form.price_admin)
      payload.append('price_catalog', form.price_catalog)
      payload.append('points', form.points)
      payload.append('is_active', String(form.is_active))
      if (form.image) {
        payload.append('image', form.image)
      }

      if (editingProductId) {
        await apiClient.put(`/products/${editingProductId}/`, payload)
      } else {
        await apiClient.post('/products/', payload)
      }

      await refreshProducts()
      setSuccess('Produto guardado com sucesso')
      resetForm()
    } catch {
      setActionError('Não foi possível guardar o produto.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (product) => {
    setActionError('')
    setSuccess('')

    try {
      if (product.is_active) {
        await apiClient.delete(`/products/${product.id}/`)
      } else {
        const payload = new FormData()
        payload.append('is_active', 'true')
        await apiClient.put(`/products/${product.id}/`, payload)
      }
      await refreshProducts()
    } catch {
      setActionError('Não foi possível atualizar o estado do produto.')
    }
  }

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-6 py-10 text-brand-light">
      <header className="mb-8 border-b border-brand-light/20 pb-6">
        <h1 className="font-heading text-3xl uppercase tracking-luxe text-brand-gold md:text-5xl">Produtos (Admin)</h1>
        <p className="mt-2 text-sm text-brand-light/80">Criar, editar e gerir disponibilidade dos produtos da marca.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? (
        <p className="mb-6 rounded-pill border border-red-400/70 bg-red-500/10 px-4 py-2 text-sm text-red-200">{actionError}</p>
      ) : null}
      {success ? (
        <p className="mb-6 rounded-pill border border-emerald-400/70 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200">{success}</p>
      ) : null}

      <section className="mb-8 brand-card p-6">
        <h2 className="mb-4 text-2xl uppercase tracking-luxe text-brand-gold">
          {editingProductId ? 'Editar Produto' : 'Criar Produto'}
        </h2>

        <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <label className="block text-sm md:col-span-2">
            <span className="mb-2 block text-brand-light/90">Nome</span>
            <input
              type="text"
              required
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              className="w-full border border-brand-light/30 bg-black/20 px-4 py-3 text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
            />
          </label>

          <label className="block text-sm md:col-span-2">
            <span className="mb-2 block text-brand-light/90">Descrição</span>
            <textarea
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              className="min-h-28 w-full border border-brand-light/30 bg-black/20 px-4 py-3 text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-2 block text-brand-light/90">Preço Distribuidora (€)</span>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={form.price_admin}
              onChange={(event) => setForm((prev) => ({ ...prev, price_admin: event.target.value }))}
              className="w-full border border-brand-light/30 bg-black/20 px-4 py-3 text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-2 block text-brand-light/90">Preço Catálogo (€)</span>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={form.price_catalog}
              onChange={(event) => setForm((prev) => ({ ...prev, price_catalog: event.target.value }))}
              className="w-full border border-brand-light/30 bg-black/20 px-4 py-3 text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-2 block text-brand-light/90">Pontos</span>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={form.points}
              onChange={(event) => setForm((prev) => ({ ...prev, points: event.target.value }))}
              className="w-full border border-brand-light/30 bg-black/20 px-4 py-3 text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-2 block text-brand-light/90">Imagem</span>
            <input
              type="file"
              accept="image/*"
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  image: event.target.files?.[0] || null,
                }))
              }
              className="w-full border border-brand-light/30 bg-black/20 px-4 py-3 text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
            />
          </label>

          <label className="md:col-span-2 flex items-center gap-3 text-sm text-brand-light/90">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) => setForm((prev) => ({ ...prev, is_active: event.target.checked }))}
            />
            Produto ativo
          </label>

          <div className="md:col-span-2 flex flex-wrap gap-3">
            <button
              type="submit"
              className="brand-pill border border-brand-gold/80 bg-brand-gold/15 px-5 py-3 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/25 disabled:opacity-40"
              disabled={saving}
            >
              {saving ? 'A guardar...' : editingProductId ? 'Guardar Alterações' : 'Criar Produto'}
            </button>

            <button
              type="button"
              className="brand-pill border border-brand-light/40 px-5 py-3 text-xs uppercase tracking-luxury text-brand-light/80 hover:border-brand-gold hover:text-brand-gold"
              onClick={resetForm}
              disabled={saving}
            >
              Cancelar
            </button>
          </div>
        </form>
      </section>

      <section className="brand-card overflow-x-auto p-4">
        <h2 className="mb-4 text-2xl uppercase tracking-luxe text-brand-gold">Lista de Produtos</h2>
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-brand-light/20 text-left text-xs uppercase tracking-luxury text-brand-light/70">
              <th className="px-3 py-2">Imagem</th>
              <th className="px-3 py-2">Nome</th>
              <th className="px-3 py-2">Preço Distribuidora</th>
              <th className="px-3 py-2">Preço Catálogo</th>
              <th className="px-3 py-2">Pontos</th>
              <th className="px-3 py-2">Estado</th>
              <th className="px-3 py-2">Ações</th>
            </tr>
          </thead>
          <tbody>
            {sortedProducts.length ? (
              sortedProducts.map((product) => (
                <tr key={product.id} className="border-b border-brand-light/10">
                  <td className="px-3 py-3">
                    {product.image_url ? (
                      <img src={product.image_url} alt={product.name} className="h-[60px] w-[60px] object-cover" />
                    ) : (
                      <div className="flex h-[60px] w-[60px] items-center justify-center border border-brand-light/20 text-[10px] text-brand-light/60">
                        SEM
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 font-semibold text-brand-light">{product.name}</td>
                  <td className="px-3 py-3 text-brand-light/85">{formatEuro(product.price_admin)}</td>
                  <td className="px-3 py-3 text-brand-light/85">{formatEuro(product.price_catalog)}</td>
                  <td className="px-3 py-3 text-brand-light/85">{Number(product.points || 0).toFixed(2)}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`brand-pill border px-3 py-1 text-xs uppercase tracking-luxury ${
                        product.is_active
                          ? 'border-emerald-400/60 bg-emerald-500/10 text-emerald-200'
                          : 'border-red-400/60 bg-red-500/10 text-red-200'
                      }`}
                    >
                      {product.is_active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="brand-pill border border-brand-gold/70 px-3 py-1 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15"
                        onClick={() => handleEdit(product)}
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        className={`brand-pill border px-3 py-1 text-xs uppercase tracking-luxury ${
                          product.is_active
                            ? 'border-red-400/60 text-red-200 hover:bg-red-500/10'
                            : 'border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/10'
                        }`}
                        onClick={() => handleToggleStatus(product)}
                      >
                        {product.is_active ? 'Desativar' : 'Ativar'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-brand-light/70">
                  Não existem produtos registados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  )
}
