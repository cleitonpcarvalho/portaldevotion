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
    <main className="mx-auto min-h-screen w-full max-w-7xl px-6 py-10 text-brand-light">
      <header className="mb-8 border-b border-brand-light/20 pb-6">
        <h1 className="font-heading text-3xl uppercase tracking-luxe text-brand-gold md:text-5xl">Configurações</h1>
        <p className="mt-2 text-sm text-brand-light/80">Parâmetros do sistema, escalões e regras de comissão.</p>
      </header>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          className={`brand-pill border px-4 py-2 text-xs uppercase tracking-luxury ${
            activeTab === 'config'
              ? 'border-brand-gold bg-brand-gold/15 text-brand-gold'
              : 'border-brand-light/30 text-brand-light/80 hover:border-brand-gold hover:text-brand-gold'
          }`}
          onClick={() => setActiveTab('config')}
        >
          Configurações do Sistema
        </button>

        <button
          type="button"
          className={`brand-pill border px-4 py-2 text-xs uppercase tracking-luxury ${
            activeTab === 'niveis'
              ? 'border-brand-gold bg-brand-gold/15 text-brand-gold'
              : 'border-brand-light/30 text-brand-light/80 hover:border-brand-gold hover:text-brand-gold'
          }`}
          onClick={() => setActiveTab('niveis')}
        >
          Escalões e Comissões
        </button>
      </div>

      {loadError ? <div className="error-devotion">Erro ao carregar dados. Tente novamente.</div> : null}
      {actionError ? (
        <p className="mb-6 rounded-pill border border-red-400/70 bg-red-500/10 px-4 py-2 text-sm text-red-200">{actionError}</p>
      ) : null}

      {activeTab === 'config' ? (
        <section className="brand-card overflow-x-auto p-4">
          <table className="w-full min-w-[840px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-brand-light/20 text-left text-xs uppercase tracking-luxury text-brand-light/70">
                <th className="px-3 py-2">Chave</th>
                <th className="px-3 py-2">Descrição</th>
                <th className="px-3 py-2">Valor</th>
                <th className="px-3 py-2">Ação</th>
              </tr>
            </thead>
            <tbody>
              {configs.length ? (
                configs.map((config) => {
                  const rowKey = `config-${config.key}`
                  const resolvedDescription =
                    config.description || (config.key === 'payment_iban' ? 'IBAN para transferências bancárias' : 'Sem descrição')
                  return (
                    <tr key={config.key} className="border-b border-brand-light/10">
                      <td className="px-3 py-3 font-mono text-xs text-brand-light">{config.key}</td>
                      <td className="px-3 py-3 text-brand-light/85">{resolvedDescription}</td>
                      <td className="px-3 py-3">
                        <input
                          type="text"
                          className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
                          value={configDrafts[config.key] ?? ''}
                          onChange={(event) =>
                            setConfigDrafts((prev) => ({
                              ...prev,
                              [config.key]: event.target.value,
                            }))
                          }
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            className="brand-pill border border-brand-gold/70 px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15 disabled:opacity-40"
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
                  <td colSpan={4} className="px-3 py-6 text-center text-brand-light/70">
                    Não existem configurações registadas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      ) : (
        <div className="space-y-6">
          <section className="brand-card overflow-x-auto p-4">
            <h2 className="mb-4 text-2xl uppercase tracking-luxe text-brand-gold">Escalões</h2>
            <table className="w-full min-w-[1120px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-brand-light/20 text-left text-xs uppercase tracking-luxury text-brand-light/70">
                  <th className="px-3 py-2">Nome</th>
                  <th className="px-3 py-2">Nível</th>
                  <th className="px-3 py-2">Vol. pessoal mín.</th>
                  <th className="px-3 py-2">Diretos qualificados mín.</th>
                  <th className="px-3 py-2">Vol. grupo mín.</th>
                  <th className="px-3 py-2">Níveis desbloqueados</th>
                  <th className="px-3 py-2">Ação</th>
                </tr>
              </thead>
              <tbody>
                {ranks.length ? (
                  ranks.map((rank) => {
                    const rowKey = `rank-${rank.id}`
                    const draft = rankDrafts[rank.id] || {}

                    return (
                      <tr key={rank.id} className="border-b border-brand-light/10">
                        <td className="px-3 py-3">
                          <input
                            type="text"
                            className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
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
                        <td className="px-3 py-3">
                          <input
                            type="number"
                            className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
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
                        <td className="px-3 py-3">
                          <input
                            type="number"
                            step="0.01"
                            className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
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
                        <td className="px-3 py-3">
                          <input
                            type="number"
                            className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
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
                        <td className="px-3 py-3">
                          <input
                            type="number"
                            step="0.01"
                            className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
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
                        <td className="px-3 py-3">
                          <input
                            type="number"
                            className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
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
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              className="brand-pill border border-brand-gold/70 px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15 disabled:opacity-40"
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
                    <td colSpan={7} className="px-3 py-6 text-center text-brand-light/70">
                      Não existem escalões configurados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>

          <section className="brand-card overflow-x-auto p-4">
            <h2 className="mb-4 text-2xl uppercase tracking-luxe text-brand-gold">Regras de Comissão</h2>
            <table className="w-full min-w-[960px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-brand-light/20 text-left text-xs uppercase tracking-luxury text-brand-light/70">
                  <th className="px-3 py-2">Escalão</th>
                  <th className="px-3 py-2">Nível de rede</th>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2">Valor</th>
                  <th className="px-3 py-2">Ativa</th>
                  <th className="px-3 py-2">Ação</th>
                </tr>
              </thead>
              <tbody>
                {sortedRules.length ? (
                  sortedRules.map((rule) => {
                    const rowKey = `rule-${rule.id}`
                    const draft = ruleDrafts[rule.id] || {}

                    return (
                      <tr key={rule.id} className="border-b border-brand-light/10">
                        <td className="px-3 py-3 font-semibold text-brand-light">{rule.rank_name}</td>
                        <td className="px-3 py-3 text-brand-light/85">{rule.network_level}</td>
                        <td className="px-3 py-3">
                          <select
                            className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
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
                        <td className="px-3 py-3">
                          <input
                            type="number"
                            step="0.01"
                            className="w-full border border-brand-light/30 bg-transparent px-3 py-2 text-sm text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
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
                        <td className="px-3 py-3 text-brand-light/85">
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
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              className="brand-pill border border-brand-gold/70 px-4 py-2 text-xs uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/15 disabled:opacity-40"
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
                    <td colSpan={6} className="px-3 py-6 text-center text-brand-light/70">
                      Não existem regras de comissão para apresentar.
                    </td>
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
