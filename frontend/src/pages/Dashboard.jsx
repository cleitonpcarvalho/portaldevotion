import { useEffect, useMemo, useRef, useState } from 'react'
import { apiClient } from '../lib/api'
import { useSessionStore } from '../stores/useSessionStore'

function formatEuro(value) {
  const number = Number(value || 0)
  return `€${number.toFixed(2)}`
}

function getInitials(name) {
  const cleaned = String(name || '').trim()
  if (!cleaned) {
    return '??'
  }

  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }

  return cleaned.slice(0, 2).toUpperCase()
}

export default function Dashboard() {
  const user = useSessionStore((state) => state.user)
  const setStoreProfile = useSessionStore((state) => state.setProfile)

  const [profile, setProfile] = useState(null)
  const [stats, setStats] = useState(null)
  const [adminStats, setAdminStats] = useState(null)
  const [form, setForm] = useState({
    email: '',
    phone: '',
    country: '',
  })

  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [selectedAvatarFile, setSelectedAvatarFile] = useState(null)
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState('')
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')
  const [copied, setCopied] = useState(false)

  const fileInputRef = useRef(null)

  useEffect(() => {
    document.title = 'Portal Devotion | Dashboard'

    const fetchDashboard = async () => {
      setLoadError(false)
      try {
        const [profileResponse, statsResponse] = await Promise.all([
          apiClient.get('/auth/me/'),
          apiClient.get('/network/my-stats/'),
        ])

        const profileData = profileResponse.data
        const statsData = statsResponse.data

        setProfile(profileData)
        setStats(statsData)
        setStoreProfile(profileData)

        if (profileData?.role === 'admin') {
          try {
            const { data } = await apiClient.get('/admin/dashboard/')
            setAdminStats(data)
          } catch {
            setAdminStats(null)
          }
        } else {
          setAdminStats(null)
        }

        setForm({
          email: profileData.user?.email || '',
          phone: profileData.phone || '',
          country: profileData.country || '',
        })
      } catch {
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [setStoreProfile])

  useEffect(() => {
    const refreshDashboardData = async () => {
      try {
        const { data: statsData } = await apiClient.get('/network/my-stats/')
        setStats(statsData)
        if ((profile?.role || user?.role) === 'admin') {
          const { data: adminData } = await apiClient.get('/admin/dashboard/')
          setAdminStats(adminData)
        }
      } catch {
        // Manter último valor visível para não piscar o dashboard.
      }
    }

    const onWindowFocus = () => {
      refreshDashboardData()
    }

    window.addEventListener('focus', onWindowFocus)
    return () => window.removeEventListener('focus', onWindowFocus)
  }, [profile?.role, user?.role])

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreviewUrl)
      }
    }
  }, [avatarPreviewUrl])

  const username = user?.username || profile?.user?.username || 'Distribuidora'
  const isAdmin = (profile?.role || user?.role) === 'admin'

  const referralUrl = useMemo(() => {
    const code = profile?.referral_code
    if (!code) {
      return ''
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    return `${origin}/registar?ref=${code}`
  }, [profile?.referral_code])

  const avatarSrc = avatarPreviewUrl || profile?.avatar_url || ''

  useEffect(() => {
    setAvatarLoadFailed(false)
  }, [avatarSrc])

  const handleCopyLink = async () => {
    if (!referralUrl) {
      return
    }

    try {
      await navigator.clipboard.writeText(referralUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setActionError('Não foi possível copiar o link de convite.')
    }
  }

  const resetAvatarSelection = () => {
    if (avatarPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreviewUrl)
    }
    setAvatarPreviewUrl('')
    setSelectedAvatarFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleCancelEdit = () => {
    setIsEditingProfile(false)
    setActionError('')
    setSuccess('')
    setUploadProgress(0)
    resetAvatarSelection()
    setForm({
      email: profile?.user?.email || '',
      phone: profile?.phone || '',
      country: profile?.country || '',
    })
  }

  const handleAvatarButtonClick = () => {
    fileInputRef.current?.click()
  }

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    resetAvatarSelection()
    const previewUrl = URL.createObjectURL(file)
    setSelectedAvatarFile(file)
    setAvatarPreviewUrl(previewUrl)
    setIsEditingProfile(true)
    setActionError('')
    setSuccess('')
  }

  const handleSaveProfile = async (event) => {
    event.preventDefault()
    setSaving(true)
    setUploadProgress(0)
    setActionError('')
    setSuccess('')

    const payload = new FormData()
    payload.append('email', form.email)
    payload.append('phone', form.phone)
    payload.append('country', form.country)
    if (selectedAvatarFile) {
      payload.append('avatar', selectedAvatarFile)
    }

    try {
      const { data } = await apiClient.put('/auth/profile/', payload, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
            setUploadProgress(percent)
          }
        },
      })

      setProfile(data)
      setStoreProfile(data)
      setForm({
        email: data.user?.email || '',
        phone: data.phone || '',
        country: data.country || '',
      })
      setIsEditingProfile(false)
      setSuccess('Dados actualizados com sucesso')
      setUploadProgress(0)
      resetAvatarSelection()
    } catch (requestError) {
      if (selectedAvatarFile) {
        setActionError('Erro ao actualizar foto')
      } else {
        const detail = requestError.response?.data?.detail || 'Não foi possível atualizar os dados.'
        setActionError(detail)
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  const roleLabel = isAdmin ? 'ADMIN' : 'DISTRIBUIDORA'
  const rankLabel = stats?.rank?.name || profile?.rank?.name || 'Sem Escalão'
  const isActiveThisMonth = Boolean(stats?.is_active_this_month ?? profile?.is_active_this_month)

  return (
    <main className="page-shell">
      <header className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">
          {isAdmin ? `Visão global da operação e da conta de ${username}.` : `Resumo da sua atividade e rede, ${username}.`}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className={isAdmin ? 'badge badge-admin' : 'badge badge-rank'}>{roleLabel}</span>
          <span className="badge badge-rank">{rankLabel}</span>
        </div>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? <div className="error-devotion">{actionError}</div> : null}
      {success ? <p className="mb-5 text-sm text-emerald-300">{success}</p> : null}

      {isAdmin ? (
        <>
          <section className="mb-6">
            <h2 className="page-title !mb-4 !text-[34px]">Resumo Operacional</h2>
            {adminStats ? (
              <>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <article className="brand-card">
                    <p className="stats-label">Total Distribuidoras</p>
                    <p className="stats-number">{adminStats.total_distribuidoras}</p>
                  </article>

                  <article className="brand-card">
                    <p className="stats-label">Ativas Este Mês</p>
                    <p className="stats-number">{adminStats.active_this_month}</p>
                  </article>

                  <article className="brand-card">
                    <p className="stats-label">Encomendas Este Mês</p>
                    <p className="stats-number">{adminStats.total_orders_this_month}</p>
                  </article>

                  <article className="brand-card">
                    <p className="stats-label">Receita Este Mês</p>
                    <p className="stats-number">{formatEuro(adminStats.total_revenue_this_month)}</p>
                  </article>

                  <article className="brand-card">
                    <p className="stats-label">Comissões Pagas</p>
                    <p className="stats-number">{formatEuro(adminStats.total_commissions_this_month)}</p>
                  </article>

                  <article className="brand-card">
                    <p className="stats-label">Encomendas Pendentes</p>
                    <p className="stats-number">{adminStats.pending_orders}</p>
                  </article>
                </div>

                <div className="brand-table-wrap mt-4">
                  <table className="brand-table min-w-[720px]">
                    <thead>
                      <tr>
                        <th>Nome de Utilizador</th>
                        <th>Escalão</th>
                        <th>Volume Pessoal</th>
                        <th>Volume de Grupo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminStats.top_distribuidoras?.length ? (
                        adminStats.top_distribuidoras.map((item) => (
                          <tr key={item.username}>
                            <td className="font-semibold text-brand-light">{item.username}</td>
                            <td>{item.rank || 'Sem escalão'}</td>
                            <td>{formatEuro(item.personal_volume)}</td>
                            <td>{formatEuro(item.group_volume)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4}>
                            <div className="empty-devotion">Ainda não existem distribuidoras para apresentar.</div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="empty-devotion">Sem dados operacionais disponíveis no momento.</div>
            )}
          </section>

          <div className="my-8 section-divider" />
        </>
      ) : null}

      <section className="mb-4">
        <h2 className="page-title !mb-4 !text-[34px]">{isAdmin ? 'Minha Conta' : 'Resumo Pessoal'}</h2>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <article className="brand-card">
          <p className="stats-label">Volume Pessoal Este Mês</p>
          <p className="stats-number">{formatEuro(stats?.personal_volume_this_month ?? profile?.personal_volume_this_month)}</p>
        </article>

        <article className="brand-card">
          <p className="stats-label">Volume de Grupo Este Mês</p>
          <p className="stats-number">{formatEuro(stats?.group_volume_this_month ?? profile?.group_volume_this_month)}</p>
        </article>

        <article className="brand-card">
          <p className="stats-label">Diretos Qualificados</p>
          <p className="stats-number">{stats?.qualified_directs_this_month ?? profile?.qualified_directs_this_month ?? 0}</p>
        </article>

        <article className="brand-card">
          <p className="stats-label">Estado de Atividade</p>
          <div className="mt-3">
            <span className={isActiveThisMonth ? 'badge badge-active' : 'badge badge-inactive'}>
              {isActiveThisMonth ? 'Ativo' : 'Inativo'}
            </span>
          </div>
        </article>

        <article className="brand-card md:col-span-2 xl:col-span-1">
          <p className="stats-label">Comissões Este Mês</p>
          <p className="stats-number">{formatEuro(stats?.total_commissions_this_month)}</p>
        </article>
      </section>

      <div className="my-8 section-divider" />

      <section className="brand-card">
        <h2 className="page-title !text-[34px]">Partilhar Link de Convite</h2>
        <p className="page-subtitle">Use este link para convidar novas distribuidoras para a sua rede.</p>
        <div className="mt-4 border border-[color:var(--color-border-gold-soft)] bg-[oklch(0.1_0_0)] px-4 py-3 font-mono text-xs text-brand-light">
          {referralUrl || 'Link indisponível'}
        </div>
        <button type="button" className="btn btn-secondary mt-4" onClick={handleCopyLink} disabled={!referralUrl}>
          {copied ? 'Copiado!' : 'Copiar Link'}
        </button>
      </section>

      <div className="my-8 section-divider" />

      <section className="brand-card">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="avatar-frame avatar-frame-80">
              {avatarSrc && !avatarLoadFailed ? (
                <img src={avatarSrc} alt={`Avatar de ${username}`} className="avatar-photo" onError={() => setAvatarLoadFailed(true)} />
              ) : (
                <span>{getInitials(username)}</span>
              )}
            </div>
            <div>
              <h2 className="page-title !text-[34px]">Os Meus Dados</h2>
              <button type="button" className="btn btn-secondary mt-3" onClick={handleAvatarButtonClick}>
                Alterar Foto
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </div>
          </div>

          {!isEditingProfile ? (
            <button type="button" className="btn btn-secondary" onClick={() => setIsEditingProfile(true)}>
              Editar Dados
            </button>
          ) : null}
        </div>

        {!isEditingProfile ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="brand-label">Email</p>
              <p>{profile?.user?.email || 'Não definido'}</p>
            </div>
            <div>
              <p className="brand-label">Telefone</p>
              <p>{profile?.phone || 'Não definido'}</p>
            </div>
            <div>
              <p className="brand-label">País</p>
              <p>{profile?.country || 'Não definido'}</p>
            </div>
            <div>
              <p className="brand-label">Código de referência</p>
              <p>{profile?.referral_code || '-'}</p>
            </div>
          </div>
        ) : (
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSaveProfile}>
            <label>
              <span className="brand-label">Email</span>
              <input
                type="email"
                className="brand-input"
                value={form.email}
                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                required
              />
            </label>

            <label>
              <span className="brand-label">Telefone</span>
              <input
                type="text"
                className="brand-input"
                value={form.phone}
                onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
              />
            </label>

            <label className="md:col-span-2">
              <span className="brand-label">País</span>
              <input
                type="text"
                className="brand-input"
                value={form.country}
                onChange={(event) => setForm((prev) => ({ ...prev, country: event.target.value }))}
              />
            </label>

            <label className="md:col-span-2">
              <span className="brand-label">Código de referência (somente leitura)</span>
              <input type="text" className="brand-input" value={profile?.referral_code || ''} readOnly />
            </label>

            <div className="md:col-span-2 flex flex-wrap gap-3">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? `A guardar...${uploadProgress ? ` ${uploadProgress}%` : ''}` : 'Guardar'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleCancelEdit} disabled={saving}>
                Cancelar
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  )
}
