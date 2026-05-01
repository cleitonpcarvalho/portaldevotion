import { useEffect, useState } from 'react'
import { apiClient } from '../lib/api'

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

function AvatarCell({ name, avatarUrl }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [avatarUrl])

  return (
    <div className="avatar-frame avatar-frame-40">
      {avatarUrl && !failed ? (
        <img src={avatarUrl} alt={`Avatar de ${name}`} className="avatar-photo" onError={() => setFailed(true)} />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  )
}

export default function AdminUtilizadores() {
  const [users, setUsers] = useState([])
  const [ranks, setRanks] = useState([])
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [selectedUser, setSelectedUser] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [form, setForm] = useState({
    rank: '',
    is_active_this_month: false,
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

  const loadUsers = async () => {
    const { data } = await apiClient.get('/admin/users/')
    setUsers(Array.isArray(data) ? data : [])
  }

  const loadRanks = async () => {
    const { data } = await apiClient.get('/admin/ranks/')
    setRanks(Array.isArray(data) ? data : [])
  }

  const loadUserDetail = async (userProfileId) => {
    setDetailLoading(true)
    try {
      const { data } = await apiClient.get(`/admin/users/${userProfileId}/`)
      setSelectedUser(data)
      setForm({
        rank: data.rank?.id ? String(data.rank.id) : '',
        is_active_this_month: Boolean(data.is_active_this_month),
      })
    } finally {
      setDetailLoading(false)
    }
  }

  useEffect(() => {
    document.title = 'Portal Devotion | Admin Utilizadores'

    const bootstrap = async () => {
      setLoadError(false)
      try {
        await Promise.all([loadUsers(), loadRanks()])
      } catch {
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    bootstrap()
  }, [])

  const handleSelectUser = async (userProfileId) => {
    setActionError('')
    setSuccess('')
    setSelectedUserId(userProfileId)

    try {
      await loadUserDetail(userProfileId)
    } catch {
      setActionError('Não foi possível carregar os detalhes do utilizador.')
    }
  }

  const closePanel = () => {
    setSelectedUserId(null)
    setSelectedUser(null)
    setActionError('')
  }

  const handleSave = async () => {
    if (!selectedUserId) {
      return
    }

    setSaving(true)
    setActionError('')
    setSuccess('')

    try {
      await apiClient.put(`/admin/users/${selectedUserId}/`, {
        rank: form.rank ? Number(form.rank) : null,
        is_active_this_month: form.is_active_this_month,
      })
      await Promise.all([loadUsers(), loadUserDetail(selectedUserId)])
      setSuccess('Alterações guardadas com sucesso.')
    } catch {
      setActionError('Não foi possível guardar as alterações.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <h1 className="page-title">Utilizadores</h1>
        <p className="page-subtitle">Gestão completa de distribuidoras, patrocínios e atividade mensal.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? <div className="error-devotion">{actionError}</div> : null}
      {success ? <p className="mb-5 text-sm text-emerald-300">{success}</p> : null}

      <section className="brand-table-wrap">
        <table className="brand-table min-w-[1040px]">
          <thead>
            <tr>
              <th>Avatar</th>
              <th>Nome</th>
              <th>Email</th>
              <th>Escalão</th>
              <th>Patrocinadora</th>
              <th>Ativa</th>
              <th>Volume Pessoal</th>
              <th>Criada em</th>
            </tr>
          </thead>
          <tbody>
            {users.length ? (
              users.map((profile) => {
                const isSelected = selectedUserId === profile.id
                return (
                  <tr
                    key={profile.id}
                    className={isSelected ? 'bg-brand-gold/10' : ''}
                    onClick={() => handleSelectUser(profile.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <AvatarCell name={profile.username} avatarUrl={profile.avatar_url} />
                    </td>
                    <td className="font-semibold text-brand-light">{profile.username}</td>
                    <td>{profile.email || 'Sem email'}</td>
                    <td>{profile.rank || 'Sem escalão'}</td>
                    <td>{profile.sponsor || 'Sem patrocinadora'}</td>
                    <td>
                      <span className={profile.is_active_this_month ? 'badge badge-active' : 'badge badge-inactive'}>
                        {profile.is_active_this_month ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>{formatEuro(profile.personal_volume)}</td>
                    <td>{formatDate(profile.created_at)}</td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan={8}>
                  <div className="empty-devotion">Não existem utilizadores para apresentar.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <div className="slide-panel-wrap" style={{ display: selectedUserId ? 'block' : 'none', pointerEvents: selectedUserId ? 'auto' : 'none' }}>
        <button type="button" className="slide-panel-backdrop" onClick={closePanel} aria-label="Fechar painel" />
        <aside className={`slide-panel ${selectedUserId ? 'slide-panel-open' : ''}`}>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="page-title !text-[34px]">Detalhe da Distribuidora</h2>
            <button type="button" className="btn btn-secondary" onClick={closePanel}>
              Fechar
            </button>
          </div>
          <div className="section-divider mb-5" />

          {detailLoading ? <div className="loading-devotion">A carregar...</div> : null}

          {!detailLoading && selectedUser ? (
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-3">
                <AvatarCell name={selectedUser.username} avatarUrl={selectedUser.avatar_url} />
                <div>
                  <p className="font-semibold text-brand-light">{selectedUser.username}</p>
                  <p className="text-xs text-brand-light/70">{selectedUser.email || 'Sem email'}</p>
                </div>
              </div>

              <div className="grid gap-3">
                <div>
                  <p className="brand-label">Código de referência</p>
                  <p>{selectedUser.referral_code}</p>
                </div>
                <div>
                  <p className="brand-label">Patrocinadora</p>
                  <p>{selectedUser.sponsor?.username || 'Sem patrocinadora'}</p>
                </div>
                <div>
                  <p className="brand-label">Volume pessoal</p>
                  <p>{formatEuro(selectedUser.personal_volume_this_month)}</p>
                </div>
                <div>
                  <p className="brand-label">Volume de grupo</p>
                  <p>{formatEuro(selectedUser.group_volume_this_month)}</p>
                </div>
              </div>

              <div className="section-divider" />

              <label>
                <span className="brand-label">Escalão</span>
                <select
                  className="brand-select"
                  value={form.rank}
                  onChange={(event) => setForm((prev) => ({ ...prev, rank: event.target.value }))}
                >
                  <option value="" className="bg-black text-brand-light">
                    Sem escalão
                  </option>
                  {ranks.map((rank) => (
                    <option key={rank.id} value={rank.id} className="bg-black text-brand-light">
                      {rank.name} (Nível {rank.level})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-3 text-sm text-brand-light/90">
                <input
                  type="checkbox"
                  checked={form.is_active_this_month}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      is_active_this_month: event.target.checked,
                    }))
                  }
                />
                Estado de atividade
              </label>

              <button type="button" className="btn btn-primary w-full" onClick={handleSave} disabled={saving}>
                {saving ? 'A guardar...' : 'Guardar Alterações'}
              </button>
            </div>
          ) : null}
        </aside>
      </div>
    </main>
  )
}
