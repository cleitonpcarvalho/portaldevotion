import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../lib/api'

export default function Perfil() {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({
    email: '',
    phone: '',
    country: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    document.title = 'Portal Devotion | O Meu Perfil'

    const loadProfile = async () => {
      setLoadError(false)
      try {
        const { data } = await apiClient.get('/auth/me/')
        setProfile(data)
        setForm({
          email: data.user?.email || '',
          phone: data.phone || '',
          country: data.country || '',
        })
      } catch {
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  const referralUrl = useMemo(() => {
    if (!profile?.referral_code) {
      return ''
    }
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    return `${origin}/registar?ref=${profile.referral_code}`
  }, [profile])

  const handleSave = async (event) => {
    event.preventDefault()
    setActionError('')
    setSuccess('')
    setSaving(true)

    try {
      const { data } = await apiClient.put('/auth/profile/', {
        email: form.email,
        phone: form.phone,
        country: form.country,
      })
      setProfile(data)
      setSuccess('Perfil atualizado com sucesso.')
    } catch (requestError) {
      const detail = requestError.response?.data?.detail || 'Não foi possível guardar alterações.'
      setActionError(detail)
    } finally {
      setSaving(false)
    }
  }

  const handleCopyReferral = async () => {
    if (!referralUrl) {
      return
    }

    try {
      await navigator.clipboard.writeText(referralUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setActionError('Não foi possível copiar o link de convite.')
    }
  }

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-6 py-10 text-brand-light">
      <header className="mb-8 border-b border-brand-light/20 pb-6">
        <h1 className="font-heading text-3xl uppercase tracking-luxe text-brand-gold md:text-5xl">O Meu Perfil</h1>
        <p className="mt-2 text-sm text-brand-light/80">Atualize os seus dados de contacto e partilhe o seu código de convite.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? (
        <p className="mb-6 rounded-pill border border-red-400/70 bg-red-500/10 px-4 py-2 text-sm text-red-200">{actionError}</p>
      ) : null}
      {success ? (
        <p className="mb-6 rounded-pill border border-emerald-400/70 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200">{success}</p>
      ) : null}

      {profile ? (
        <section className="space-y-6">
          <form className="brand-card space-y-4 p-6" onSubmit={handleSave}>
            <div>
              <label className="mb-2 block text-xs uppercase tracking-luxury text-brand-light/75">Nome de utilizador</label>
              <input
                type="text"
                value={profile.user?.username || ''}
                readOnly
                className="w-full cursor-not-allowed border border-brand-light/20 bg-black/30 px-3 py-2 text-sm text-brand-light/75"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs uppercase tracking-luxury text-brand-light/75" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-xs uppercase tracking-luxury text-brand-light/75" htmlFor="phone">
                Telefone
              </label>
              <input
                id="phone"
                type="text"
                value={form.phone}
                onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs uppercase tracking-luxury text-brand-light/75" htmlFor="country">
                País
              </label>
              <input
                id="country"
                type="text"
                value={form.country}
                onChange={(event) => setForm((prev) => ({ ...prev, country: event.target.value }))}
                className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
              />
            </div>

            <button
              type="submit"
              className="brand-pill border border-brand-gold/80 bg-brand-gold/15 px-5 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/25 disabled:opacity-40"
              disabled={saving}
            >
              {saving ? 'A guardar...' : 'Guardar Alterações'}
            </button>
          </form>

          <section className="brand-card border-brand-gold/60 p-6">
            <h2 className="mb-3 text-xl uppercase tracking-luxe text-brand-gold">Link de Convite</h2>
            <p className="mb-2 text-sm text-brand-light/80">Código: {profile.referral_code}</p>
            <div className="rounded-none border border-brand-gold/40 bg-black/20 px-4 py-3 font-mono text-xs text-brand-light/90">
              {referralUrl || 'Link indisponível'}
            </div>
            <button
              type="button"
              className="brand-pill mt-4 border border-brand-gold/70 px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15"
              onClick={handleCopyReferral}
              disabled={!referralUrl}
            >
              {copied ? 'Copiado!' : 'Copiar Link'}
            </button>
          </section>
        </section>
      ) : (
        <div className="empty-devotion">Sem dados de perfil disponíveis.</div>
      )}
    </main>
  )
}
