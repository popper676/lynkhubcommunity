import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protects routes for Creator-only access.
 * Learners are redirected to /communities or the specified fallback.
 */
export function RoleProtectedRoute({ children, requireCreator = true, fallback = '/communities' }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  const isCreator = user.role === 'COMMUNITY_OWNER';
  if (requireCreator && !isCreator) {
    return <Navigate to={fallback} replace />;
  }

  return children;
}
