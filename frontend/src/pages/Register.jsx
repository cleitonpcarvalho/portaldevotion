import { useEffect, useMemo, useState } from 'react'
import { Lock } from 'lucide-react'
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
  const refCode = (searchParams.get('ref') || '').trim()

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
  })
  const [referralCode, setReferralCode] = useState(refCode || '')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const hasReferralFromQuery = useMemo(() => Boolean(refCode), [refCode])

  useEffect(() => {
    document.title = 'Portal Devotion | Registo'
  }, [])

  useEffect(() => {
    setReferralCode(refCode || '')
  }, [refCode])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleReferralChange = (event) => {
    if (hasReferralFromQuery) {
      return
    }
    setReferralCode(event.target.value)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      await apiClient.post('/auth/register/', {
        ...formData,
        referral_code: referralCode,
      })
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

        <section className="brand-card w-full">
          <h1 className="page-title !mb-2 !text-center !text-[40px]">Registo</h1>
          <p className="mb-8 text-center text-sm text-brand-light/80">Crie a sua conta de distribuidora</p>

          {hasReferralFromQuery ? (
            <div className="mb-5 border border-brand-gold/60 bg-[oklch(0.09_0_0)] px-4 py-3 text-brand-gold">
              <p className="font-heading text-base tracking-[1px]">
                Está a ser convidada por uma distribuidora Dévotion. O seu código de convite foi preenchido automaticamente.
              </p>
            </div>
          ) : null}

          {error ? <div className="error-devotion">{error}</div> : null}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <label className="block text-sm">
              <span className="brand-label">Nome de utilizador</span>
              <input className="brand-input" type="text" name="username" value={formData.username} onChange={handleChange} required />
            </label>

            <label className="block text-sm">
              <span className="brand-label">Email</span>
              <input className="brand-input" type="email" name="email" value={formData.email} onChange={handleChange} required />
            </label>

            <label className="block text-sm">
              <span className="brand-label">Palavra-passe</span>
              <input className="brand-input" type="password" name="password" value={formData.password} onChange={handleChange} required />
            </label>

            <label className="block text-sm">
              <span className="mb-2 flex items-center gap-2 brand-label">
                Código de convite (opcional)
                {hasReferralFromQuery ? <Lock size={14} /> : null}
              </span>
              <input
                className={`brand-input ${hasReferralFromQuery ? 'border-brand-gold/70 bg-[oklch(0.12_0.01_85)]' : ''}`}
                type="text"
                name="referral_code"
                value={referralCode}
                onChange={handleReferralChange}
                placeholder="Introduza o código da sua patrocinadora"
                readOnly={hasReferralFromQuery}
              />
            </label>

            <button type="submit" className="btn btn-primary w-full" disabled={isLoading}>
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
