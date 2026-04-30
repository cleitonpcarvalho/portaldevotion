import { Navigate } from 'react-router-dom'
import { useSessionStore } from '../stores/useSessionStore'

export default function ProtectedRoute({ children, allowedRoles = null }) {
  const accessToken = useSessionStore((state) => state.accessToken)
  const user = useSessionStore((state) => state.user)
  const hasHydrated = useSessionStore((state) => state.hasHydrated)

  if (!hasHydrated) {
    return <div className="loading-devotion">A carregar...</div>
  }

  if (!accessToken) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && (!user || !allowedRoles.includes(user.role))) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
