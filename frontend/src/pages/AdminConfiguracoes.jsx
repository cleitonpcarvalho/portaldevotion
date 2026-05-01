import { useEffect, useMemo, useState } from 'react'
import { apiClient } from '../lib/api'

export default function AdminConfiguracoes() {
  const [activeTab, setActiveTab] = useState('config')
  const [configs, setConfigs] = useState([])
  const [ranks, setRanks] = useState([])
  const [rules, setRules] = useState([])

  const [configDrafts, setConfigDrafts] = useState({})
  const [rankDrafts, setRankDrafts] = useState({})
  const [ruleDrafts, setRuleDrafts] = useState({})

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState('')
  const [savedRow, setSavedRow] = useState('')
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState('')

  const bootstrap = async () => {
    setLoadError(false)
    try {
      const [configsResponse, ranksResponse, rulesResponse] = await Promise.all([
        apiClient.get('/admin/config/'),
        apiClient.get('/admin/ranks/'),
        apiClient.get('/admin/commission-rules/'),
      ])

      const configsData = configsResponse.data
      const ranksData = ranksResponse.data
      const rulesData = rulesResponse.data

      setConfigs(configsData)
      setRanks(ranksData)
      setRules(rulesData)

      setConfigDrafts(Object.fromEntries(configsData.map((config) => [config.key, String(config.value ?? '')])))

      setRankDrafts(
        Object.fromEntries(
          ranksData.map((rank) => [
            rank.id,
            {
              name: rank.name,
              level: String(rank.level),
              min_personal_volume: String(rank.min_personal_volume),
              min_qualified_directs: String(rank.min_qualified_directs),
              min_group_volume: String(rank.min_group_volume),
              commission_levels_unlocked: String(rank.commission_levels_unlocked),
            },
          ]),
        ),
      )

      setRuleDrafts(
        Object.fromEntries(
          rulesData.map((rule) => [
            rule.id,
            {
              commission_type: rule.commission_type,
              value: String(rule.value),
              is_active: Boolean(rule.is_active),
            },
          ]),
        ),
      )
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    document.title = 'Portal Devotion | Admin Configurações'
    bootstrap()
  }, [])

  const sortedRules = useMemo(
    () => [...rules].sort((a, b) => a.rank_id - b.rank_id || a.network_level - b.network_level),
    [rules],
  )

  const markSaved = (rowKey) => {
    setSavedRow(rowKey)
    setTimeout(() => {
      setSavedRow((current) => (current === rowKey ? '' : current))
    }, 1800)
  }

  const handleSaveConfig = async (key) => {
    const rowKey = `config-${key}`
    setSaving(rowKey)
    setActionError('')
    try {
      await apiClient.put(`/admin/config/${encodeURIComponent(key)}/`, {
        value: configDrafts[key],
      })
      await bootstrap()
      markSaved(rowKey)
    } catch {
      setActionError(`Não foi possível atualizar a configuração ${key}.`)
    } finally {
      setSaving('')
    }
  }

  const handleSaveRank = async (rankId) => {
    const payload = rankDrafts[rankId]
    if (!payload) {
      return
    }

    const rowKey = `rank-${rankId}`
    setSaving(rowKey)
    setActionError('')
    try {
      await apiClient.put(`/admin/ranks/${rankId}/`, {
        name: payload.name,
        level: Number(payload.level),
        min_personal_volume: payload.min_personal_volume,
        min_qualified_directs: Number(payload.min_qualified_directs),
        min_group_volume: payload.min_group_volume,
        commission_levels_unlocked: Number(payload.commission_levels_unlocked),
      })
      await bootstrap()
      markSaved(rowKey)
    } catch {
      setActionError('Não foi possível atualizar o escalão.')
    } finally {
      setSaving('')
    }
  }

  const handleSaveRule = async (ruleId) => {
    const payload = ruleDrafts[ruleId]
    if (!payload) {
      return
    }

    const rowKey = `rule-${ruleId}`
    setSaving(rowKey)
    setActionError('')
    try {
      await apiClient.put(`/admin/commission-rules/${ruleId}/`, {
        commission_type: payload.commission_type,
        value: payload.value,
        is_active: payload.is_active,
      })
      await bootstrap()
      markSaved(rowKey)
    } catch {
      setActionError('Não foi possível atualizar a regra de comissão.')
    } finally {
      setSaving('')
    }
  }

  if (loading) {
    return <div className="loading-devotion">A carregar...</div>
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <h1 className="page-title">Configurações</h1>
        <p className="page-subtitle">Parâmetros do sistema, escalões e regras de comissão.</p>
      </header>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          className={`btn ${activeTab === 'config' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('config')}
        >
          Configurações do Sistema
        </button>

        <button
          type="button"
          className={`btn ${activeTab === 'niveis' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('niveis')}
        >
          Escalões e Comissões
        </button>
      </div>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? <div className="error-devotion">{actionError}</div> : null}

      {activeTab === 'config' ? (
        <section className="brand-table-wrap">
          <table className="brand-table min-w-[840px]">
            <thead>
              <tr>
                <th>Chave</th>
                <th>Descrição</th>
                <th>Valor</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {configs.length ? (
                configs.map((config) => {
                  const rowKey = `config-${config.key}`
                  const resolvedDescription =
                    config.description || (config.key === 'payment_iban' ? 'IBAN para transferências bancárias' : 'Sem descrição')
                  return (
                    <tr key={config.key}>
                      <td className="font-mono text-xs text-brand-light">{config.key}</td>
                      <td>{resolvedDescription}</td>
                      <td>
                        <input
                          type="text"
                          className="brand-input"
                          value={configDrafts[config.key] ?? ''}
                          onChange={(event) =>
                            setConfigDrafts((prev) => ({
                              ...prev,
                              [config.key]: event.target.value,
                            }))
                          }
                        />
                      </td>
                      <td>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => handleSaveConfig(config.key)}
                            disabled={saving === rowKey}
                          >
                            {saving === rowKey ? 'A guardar...' : 'Guardar'}
                          </button>
                          {savedRow === rowKey ? <span className="text-xs text-emerald-200">Guardado</span> : null}
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={4}><div className="empty-devotion">Não existem configurações registadas.</div></td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      ) : (
        <div className="space-y-6">
          <section className="brand-table-wrap">
            <div className="px-6 pt-6">
              <h2 className="page-title !text-[32px]">Escalões</h2>
            </div>
            <table className="brand-table min-w-[1120px]">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Nível</th>
                  <th>Vol. pessoal mín.</th>
                  <th>Diretos qualificados mín.</th>
                  <th>Vol. grupo mín.</th>
                  <th>Níveis desbloqueados</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {ranks.length ? (
                  ranks.map((rank) => {
                    const rowKey = `rank-${rank.id}`
                    const draft = rankDrafts[rank.id] || {}

                    return (
                      <tr key={rank.id}>
                        <td>
                          <input
                            type="text"
                            className="brand-input"
                            value={draft.name ?? ''}
                            onChange={(event) =>
                              setRankDrafts((prev) => ({
                                ...prev,
                                [rank.id]: {
                                  ...prev[rank.id],
                                  name: event.target.value,
                                },
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="brand-input"
                            value={draft.level ?? ''}
                            onChange={(event) =>
                              setRankDrafts((prev) => ({
                                ...prev,
                                [rank.id]: {
                                  ...prev[rank.id],
                                  level: event.target.value,
                                },
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            className="brand-input"
                            value={draft.min_personal_volume ?? ''}
                            onChange={(event) =>
                              setRankDrafts((prev) => ({
                                ...prev,
                                [rank.id]: {
                                  ...prev[rank.id],
                                  min_personal_volume: event.target.value,
                                },
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="brand-input"
                            value={draft.min_qualified_directs ?? ''}
                            onChange={(event) =>
                              setRankDrafts((prev) => ({
                                ...prev,
                                [rank.id]: {
                                  ...prev[rank.id],
                                  min_qualified_directs: event.target.value,
                                },
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            className="brand-input"
                            value={draft.min_group_volume ?? ''}
                            onChange={(event) =>
                              setRankDrafts((prev) => ({
                                ...prev,
                                [rank.id]: {
                                  ...prev[rank.id],
                                  min_group_volume: event.target.value,
                                },
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="brand-input"
                            value={draft.commission_levels_unlocked ?? ''}
                            onChange={(event) =>
                              setRankDrafts((prev) => ({
                                ...prev,
                                [rank.id]: {
                                  ...prev[rank.id],
                                  commission_levels_unlocked: event.target.value,
                                },
                              }))
                            }
                          />
                        </td>
                        <td>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => handleSaveRank(rank.id)}
                              disabled={saving === rowKey}
                            >
                              {saving === rowKey ? 'A guardar...' : 'Guardar'}
                            </button>
                            {savedRow === rowKey ? <span className="text-xs text-emerald-200">Guardado</span> : null}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={7}><div className="empty-devotion">Não existem escalões configurados.</div></td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>

          <section className="brand-table-wrap">
            <div className="px-6 pt-6">
              <h2 className="page-title !text-[32px]">Regras de Comissão</h2>
            </div>
            <table className="brand-table min-w-[960px]">
              <thead>
                <tr>
                  <th>Escalão</th>
                  <th>Nível de rede</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Ativa</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {sortedRules.length ? (
                  sortedRules.map((rule) => {
                    const rowKey = `rule-${rule.id}`
                    const draft = ruleDrafts[rule.id] || {}

                    return (
                      <tr key={rule.id}>
                        <td className="font-semibold text-brand-light">{rule.rank_name}</td>
                        <td>{rule.network_level}</td>
                        <td>
                          <select
                            className="brand-select"
                            value={draft.commission_type ?? 'fixed'}
                            onChange={(event) =>
                              setRuleDrafts((prev) => ({
                                ...prev,
                                [rule.id]: {
                                  ...prev[rule.id],
                                  commission_type: event.target.value,
                                },
                              }))
                            }
                          >
                            <option value="fixed" className="bg-black text-brand-light">
                              Fixo
                            </option>
                            <option value="percent" className="bg-black text-brand-light">
                              Percentagem
                            </option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            className="brand-input"
                            value={draft.value ?? ''}
                            onChange={(event) =>
                              setRuleDrafts((prev) => ({
                                ...prev,
                                [rule.id]: {
                                  ...prev[rule.id],
                                  value: event.target.value,
                                },
                              }))
                            }
                          />
                        </td>
                        <td>
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={Boolean(draft.is_active)}
                              onChange={(event) =>
                                setRuleDrafts((prev) => ({
                                  ...prev,
                                  [rule.id]: {
                                    ...prev[rule.id],
                                    is_active: event.target.checked,
                                  },
                                }))
                              }
                            />
                            {draft.is_active ? 'Sim' : 'Não'}
                          </label>
                        </td>
                        <td>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => handleSaveRule(rule.id)}
                              disabled={saving === rowKey}
                            >
                              {saving === rowKey ? 'A guardar...' : 'Guardar'}
                            </button>
                            {savedRow === rowKey ? <span className="text-xs text-emerald-200">Guardado</span> : null}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={6}><div className="empty-devotion">Não existem regras de comissão para apresentar.</div></td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </main>
  )
}
