import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/useStore'

const getRoleFromToken = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.user_type
  } catch {
    return null
  }
}

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, lawyer, admin, role: storeRole } = useAuthStore()
  const token = localStorage.getItem('access_token')
  const tokenRole = token ? getRoleFromToken(token) : null
  const userRole = storeRole || tokenRole

  if (!token) {
    const dest = allowedRoles.includes('admin') ? '/admin' : '/login'
    return <Navigate to={dest} replace />
  }

  if (allowedRoles.length > 0 && userRole && !allowedRoles.includes(userRole)) {
    const homeMap = { citizen: '/dashboard', lawyer: '/dashboard', admin: '/admin/dashboard' }
    return <Navigate to={homeMap[userRole] || '/login'} replace />
  }

  const hasProfile = !!user || !!lawyer || !!admin
  if (allowedRoles.length > 0 && !userRole && !hasProfile) {
    return children ?? <Outlet />
  }

  return children ?? <Outlet />
}
