import { Component } from 'react'
import logoUrl from '../assets/logo-devotion.webp'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('Erro de runtime capturado pelo ErrorBoundary:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto flex min-h-screen w-full max-w-4xl items-center justify-center px-6 py-12 text-brand-light">
          <section className="brand-card w-full p-8 text-center">
            <div className="mb-6 flex justify-center">
              <img src={logoUrl} alt="Portal Devotion" style={{ height: '64px', objectFit: 'contain' }} />
            </div>
            <p className="mt-4 text-sm text-brand-light/80">Ocorreu um erro inesperado na aplicação.</p>
            <p className="mt-2 text-sm text-brand-light/80">Recarregue a página para continuar.</p>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}
