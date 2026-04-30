import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import logoUrl from '../assets/logo-devotion.webp'
import { apiClient } from '../lib/api'
import { useSessionStore } from '../stores/useSessionStore'

export default function Login() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const setSession = useSessionStore((state) => state.setSession)

  const [formData, setFormData] = useState({
    username: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const showRegisteredBanner = useMemo(() => searchParams.get('registered') === '1', [searchParams])

  useEffect(() => {
    document.title = 'Portal Devotion | Entrar'
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const { data } = await apiClient.post('/auth/login/', formData)
      setSession({
        access: data.access,
        refresh: data.refresh,
        user: data.user,
      })
      navigate('/dashboard', { replace: true })
    } catch {
      setError('Credenciais inválidas')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-6 py-12">
      <div className="w-full">
        <div className="mb-6 flex justify-center">
          <img src={logoUrl} alt="Portal Devotion" style={{ height: '64px', objectFit: 'contain' }} />
        </div>

        <section className="brand-card w-full p-8">
          <h1 className="mb-2 text-center font-heading text-3xl uppercase tracking-luxe text-brand-gold">Entrar</h1>
          <p className="mb-8 text-center text-sm text-brand-light/80">Aceda ao Portal Devotion</p>

          {showRegisteredBanner ? (
            <p className="mb-5 rounded-pill border border-brand-gold/60 bg-brand-gold/10 px-4 py-2 text-center text-sm text-brand-gold">
              Conta criada com sucesso. Pode agora iniciar sessão.
            </p>
          ) : null}

          {error ? (
            <p className="mb-5 rounded-pill border border-red-400/70 bg-red-500/10 px-4 py-2 text-center text-sm text-red-200">{error}</p>
          ) : null}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <label className="block text-sm">
              <span className="mb-2 block text-brand-light/90">Nome de utilizador</span>
              <input
                className="w-full rounded-none border border-brand-light/30 bg-black/20 px-4 py-3 text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
              />
            </label>

            <label className="block text-sm">
              <span className="mb-2 block text-brand-light/90">Palavra-passe</span>
              <input
                className="w-full rounded-none border border-brand-light/30 bg-black/20 px-4 py-3 text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </label>

            <button
              type="submit"
              className="brand-pill w-full border border-brand-gold bg-brand-gold/15 px-5 py-3 text-sm font-semibold uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/25 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isLoading}
            >
              {isLoading ? 'A entrar...' : 'Entrar'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-brand-light/80">
            Ainda não tem conta?{' '}
            <Link className="text-brand-gold hover:underline" to="/registar">
              Criar conta
            </Link>
          </p>
        </section>
      </div>
    </main>
  )
}
