import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../lib/api'

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

function hasValidImageUrl(imageUrl) {
  return typeof imageUrl === 'string' && imageUrl.trim().toLowerCase().startsWith('http')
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
  const [existingImagePreview, setExistingImagePreview] = useState('')
  const [selectedImagePreview, setSelectedImagePreview] = useState('')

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

  useEffect(() => {
    return () => {
      if (selectedImagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(selectedImagePreview)
      }
    }
  }, [selectedImagePreview])

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-PT'))
  }, [products])

  const refreshProducts = async () => {
    const { data } = await apiClient.get('/products/distribuidora/')
    setProducts(Array.isArray(data) ? data : [])
  }

  const clearSelectedPreview = () => {
    if (selectedImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(selectedImagePreview)
    }
    setSelectedImagePreview('')
  }

  const resetForm = () => {
    clearSelectedPreview()
    setExistingImagePreview('')
    setForm(initialForm)
    setEditingProductId(null)
  }

  const handleEdit = (product) => {
    setActionError('')
    setSuccess('')
    setEditingProductId(product.id)
    clearSelectedPreview()
    setExistingImagePreview(hasValidImageUrl(product.image_url) ? product.image_url : '')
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

  const handleImageChange = (event) => {
    const selectedFile = event.target.files?.[0] || null

    clearSelectedPreview()

    if (selectedFile) {
      const objectUrl = URL.createObjectURL(selectedFile)
      setSelectedImagePreview(objectUrl)
    }

    setForm((prev) => ({
      ...prev,
      image: selectedFile,
    }))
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

  const previewToShow = selectedImagePreview || existingImagePreview

  return (
    <main className="page-shell">
      <header className="page-header">
        <h1 className="page-title">Gestão de Produtos</h1>
        <p className="page-subtitle">Criar, editar e gerir disponibilidade dos produtos da marca.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? <div className="error-devotion">{actionError}</div> : null}
      {success ? <p className="mb-5 text-sm text-emerald-300">{success}</p> : null}

      <section className="mb-6 brand-card">
        <h2 className="page-title !mb-4 !text-[34px]">{editingProductId ? 'Editar Produto' : 'Criar Produto'}</h2>

        <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <label className="md:col-span-2">
            <span className="brand-label">Nome</span>
            <input
              type="text"
              required
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              className="brand-input"
            />
          </label>

          <label className="md:col-span-2">
            <span className="brand-label">Descrição</span>
            <textarea
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              className="brand-textarea"
            />
          </label>

          <label>
            <span className="brand-label">Preço Distribuidora (€)</span>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={form.price_admin}
              onChange={(event) => setForm((prev) => ({ ...prev, price_admin: event.target.value }))}
              className="brand-input"
            />
          </label>

          <label>
            <span className="brand-label">Preço Catálogo (€)</span>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={form.price_catalog}
              onChange={(event) => setForm((prev) => ({ ...prev, price_catalog: event.target.value }))}
              className="brand-input"
            />
          </label>

          <label>
            <span className="brand-label">Pontos</span>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={form.points}
              onChange={(event) => setForm((prev) => ({ ...prev, points: event.target.value }))}
              className="brand-input"
            />
          </label>

          <label>
            <span className="brand-label">Imagem</span>
            <input type="file" accept="image/*" onChange={handleImageChange} className="brand-input" />
          </label>

          {previewToShow ? (
            <div className="md:col-span-2">
              <p className="brand-label">Pré-visualização da imagem</p>
              <div className="h-[180px] w-[180px] overflow-hidden rounded-sm border border-brand-gold/35 bg-black/20">
                <img
                  src={previewToShow}
                  alt="Pré-visualização"
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none'
                  }}
                />
              </div>
            </div>
          ) : null}

          <label className="md:col-span-2 flex items-center gap-3 text-sm text-brand-light/90">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) => setForm((prev) => ({ ...prev, is_active: event.target.checked }))}
            />
            Produto ativo
          </label>

          <div className="md:col-span-2 flex flex-wrap gap-3">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'A guardar...' : editingProductId ? 'Guardar Alterações' : 'Criar Produto'}
            </button>

            <button type="button" className="btn btn-secondary" onClick={resetForm} disabled={saving}>
              Cancelar
            </button>
          </div>
        </form>
      </section>

      <section className="brand-table-wrap">
        <table className="brand-table min-w-[980px]">
          <thead>
            <tr>
              <th>Imagem</th>
              <th>Nome</th>
              <th>Preço Distribuidora</th>
              <th>Preço Catálogo</th>
              <th>Pontos</th>
              <th>Estado</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {sortedProducts.length ? (
              sortedProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    {hasValidImageUrl(product.image_url) ? (
                      <img src={product.image_url} alt={product.name} className="h-[60px] w-[60px] rounded-sm object-cover" />
                    ) : (
                      <div className="flex h-[60px] w-[60px] items-center justify-center rounded-sm border border-brand-light/20 text-[10px] text-brand-light/60">
                        SEM
                      </div>
                    )}
                  </td>
                  <td className="font-semibold text-brand-light">{product.name}</td>
                  <td>{formatEuro(product.price_admin)}</td>
                  <td>{formatEuro(product.price_catalog)}</td>
                  <td>{Number(product.points || 0).toFixed(2)}</td>
                  <td>
                    <span className={product.is_active ? 'badge badge-active' : 'badge badge-inactive'}>
                      {product.is_active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="btn btn-secondary" onClick={() => handleEdit(product)}>
                        Editar
                      </button>

                      <button
                        type="button"
                        className={product.is_active ? 'btn btn-danger' : 'btn btn-secondary'}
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
                <td colSpan={7}>
                  <div className="empty-devotion">Não existem produtos registados.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  )
}
