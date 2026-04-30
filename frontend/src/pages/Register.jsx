import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import logoUrl from '../assets/logo-devotion.webp'
import { apiClient } from '../lib/api'

function extractRegisterError(requestError) {
  const data = requestError?.response?.data
  if (!data) {
    return 'Não foi possível criar a conta.'
  }

  if (typeof data.detail === 'string') {
    return data.detail
  }

  const firstFieldError = Object.values(data).flat().find((message) => typeof message === 'string')
  if (firstFieldError) {
    return firstFieldError
  }

  return 'Não foi possível criar a conta.'
}

export default function Register() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    referral_code: '',
  })
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const referralFromQuery = useMemo(() => (searchParams.get('ref') || '').trim(), [searchParams])
  const hasReferralFromQuery = Boolean(referralFromQuery)

  useEffect(() => {
    document.title = 'Portal Devotion | Registo'
  }, [])

  useEffect(() => {
    if (referralFromQuery) {
      setFormData((prev) => ({
        ...prev,
        referral_code: referralFromQuery,
      }))
    }
  }, [referralFromQuery])

  const handleChange = (event) => {
    const { name, value } = event.target
    if (name === 'referral_code' && hasReferralFromQuery) {
      return
    }
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      await apiClient.post('/auth/register/', formData)
      navigate('/login?registered=1', { replace: true })
    } catch (requestError) {
      setError(extractRegisterError(requestError))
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
          <h1 className="mb-2 text-center font-heading text-3xl uppercase tracking-luxe text-brand-gold">Registo</h1>
          <p className="mb-8 text-center text-sm text-brand-light/80">Crie a sua conta de distribuidora</p>

          {hasReferralFromQuery ? (
            <p className="mb-5 rounded-none border border-brand-gold/50 bg-brand-gold/10 px-4 py-2 text-center text-xs uppercase tracking-luxury text-brand-gold">
              Está a ser convidada por uma distribuidora Devotion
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
              <span className="mb-2 block text-brand-light/90">Email</span>
              <input
                className="w-full rounded-none border border-brand-light/30 bg-black/20 px-4 py-3 text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold"
                type="email"
                name="email"
                value={formData.email}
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

            <label className="block text-sm">
              <span className="mb-2 block text-brand-light/90">Código de convite (opcional)</span>
              <input
                className={`w-full rounded-none border border-brand-light/30 bg-black/20 px-4 py-3 text-brand-light outline-none transition-all duration-500 ease-brand focus:border-brand-gold ${
                  hasReferralFromQuery ? 'cursor-not-allowed opacity-80' : ''
                }`}
                type="text"
                name="referral_code"
                value={formData.referral_code}
                onChange={handleChange}
                placeholder="Introduza o código da sua patrocinadora"
                readOnly={hasReferralFromQuery}
              />
            </label>

            <button
              type="submit"
              className="brand-pill w-full border border-brand-gold bg-brand-gold/15 px-5 py-3 text-sm font-semibold uppercase tracking-luxury text-brand-gold hover:bg-brand-gold/25 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isLoading}
            >
              {isLoading ? 'A registar...' : 'Criar conta'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-brand-light/80">
            Já tem conta?{' '}
            <Link className="text-brand-gold hover:underline" to="/login">
              Entrar
            </Link>
          </p>
        </section>
      </div>
    </main>
  )
}
