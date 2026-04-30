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
    setUsers(data)
  }

  const loadRanks = async () => {
    const { data } = await apiClient.get('/admin/ranks/')
    setRanks(data)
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

    const boot = async () => {
      setLoadError(false)
      try {
        await Promise.all([loadUsers(), loadRanks()])
      } catch {
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    boot()
  }, [])

  const handleSelectUser = async (userProfileId) => {
    setSelectedUserId(userProfileId)
    setActionError('')
    setSuccess('')

    try {
      await loadUserDetail(userProfileId)
    } catch {
      setActionError('Não foi possível carregar os detalhes do utilizador.')
    }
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
    <main className="mx-auto min-h-screen w-full max-w-7xl px-6 py-10 text-brand-light">
      <header className="mb-8 border-b border-brand-light/20 pb-6">
        <h1 className="font-heading text-3xl uppercase tracking-luxe text-brand-gold md:text-5xl">Utilizadores</h1>
        <p className="mt-2 text-sm text-brand-light/80">Gestão completa de distribuidoras, patrocínios e atividade mensal.</p>
      </header>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? (
        <p className="mb-6 rounded-pill border border-red-400/70 bg-red-500/10 px-4 py-2 text-sm text-red-200">{actionError}</p>
      ) : null}
      {success ? (
        <p className="mb-6 rounded-pill border border-emerald-400/70 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200">{success}</p>
      ) : null}

      <section className="brand-card overflow-x-auto p-4">
        <table className="w-full min-w-[900px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-brand-light/20 text-left text-xs uppercase tracking-luxury text-brand-light/70">
              <th className="px-3 py-2">Nome</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Escalão</th>
              <th className="px-3 py-2">Patrocinadora</th>
              <th className="px-3 py-2">Ativa</th>
              <th className="px-3 py-2">Volume Pessoal</th>
              <th className="px-3 py-2">Criada em</th>
            </tr>
          </thead>
          <tbody>
            {users.length ? (
              users.map((profile) => {
                const isSelected = selectedUserId === profile.id
                return (
                  <tr
                    key={profile.id}
                    className={`cursor-pointer border-b border-brand-light/10 transition-colors duration-500 ${
                      isSelected ? 'bg-brand-gold/10' : 'hover:bg-brand-light/5'
                    }`}
                    onClick={() => handleSelectUser(profile.id)}
                  >
                    <td className="px-3 py-3 font-semibold text-brand-light">{profile.username}</td>
                    <td className="px-3 py-3 text-brand-light/85">{profile.email || 'Sem email'}</td>
                    <td className="px-3 py-3 text-brand-light/85">{profile.rank || 'Sem escalão'}</td>
                    <td className="px-3 py-3 text-brand-light/85">{profile.sponsor || 'Sem patrocinadora'}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`brand-pill border px-3 py-1 text-xs uppercase tracking-luxury ${
                          profile.is_active_this_month
                            ? 'border-emerald-400/60 bg-emerald-500/10 text-emerald-200'
                            : 'border-red-400/60 bg-red-500/10 text-red-200'
                        }`}
                      >
                        {profile.is_active_this_month ? 'Ativa' : 'Inativa'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-brand-light/85">{formatEuro(profile.personal_volume)}</td>
                    <td className="px-3 py-3 text-brand-light/85">{formatDate(profile.created_at)}</td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-brand-light/70">
                  Não existem utilizadores para apresentar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {selectedUserId ? (
        <div className="fixed inset-0 z-30 bg-black/60">
          <button
            type="button"
            className="absolute inset-0 h-full w-full cursor-default"
            aria-label="Fechar painel"
            onClick={() => {
              setSelectedUserId(null)
              setSelectedUser(null)
            }}
          />

          <aside className="absolute right-0 top-0 h-full w-full max-w-xl overflow-y-auto border-l border-brand-light/20 bg-brand-dark p-6 text-brand-light">
            <div className="mb-5 flex items-center justify-between border-b border-brand-light/20 pb-4">
              <h2 className="font-heading text-2xl uppercase tracking-luxe text-brand-gold">Detalhe da Distribuidora</h2>
              <button
                type="button"
                className="brand-pill border border-brand-light/40 px-3 py-1 text-xs uppercase tracking-luxury hover:border-brand-gold hover:text-brand-gold"
                onClick={() => {
                  setSelectedUserId(null)
                  setSelectedUser(null)
                }}
              >
                Fechar
              </button>
            </div>

            {detailLoading ? <div className="loading-devotion">A carregar...</div> : null}

            {!detailLoading && selectedUser ? (
              <div className="space-y-4 text-sm">
                <div className="space-y-1">
                  <p>
                    <span className="text-brand-light/70">Nome:</span> {selectedUser.username}
                  </p>
                  <p>
                    <span className="text-brand-light/70">Email:</span> {selectedUser.email || 'Sem email'}
                  </p>
                  <p>
                    <span className="text-brand-light/70">Código de referência:</span> {selectedUser.referral_code}
                  </p>
                  <p>
                    <span className="text-brand-light/70">Patrocinadora:</span> {selectedUser.sponsor?.username || 'Sem patrocinadora'}
                  </p>
                  <p>
                    <span className="text-brand-light/70">Volume pessoal:</span> {formatEuro(selectedUser.personal_volume_this_month)}
                  </p>
                  <p>
                    <span className="text-brand-light/70">Volume de grupo:</span> {formatEuro(selectedUser.group_volume_this_month)}
                  </p>
                </div>

                <label className="block text-xs uppercase tracking-luxury text-brand-light/75" htmlFor="user-rank">
                  Escalão
                </label>
                <select
                  id="user-rank"
                  className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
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

                <label className="flex items-center gap-3 text-sm text-brand-light/90" htmlFor="user-active-status">
                  <input
                    id="user-active-status"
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

                <button
                  type="button"
                  className="brand-pill w-full border border-brand-gold/80 bg-brand-gold/15 px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/25 disabled:opacity-40"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? 'A guardar...' : 'Guardar Alterações'}
                </button>
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}
    </main>
  )
}
