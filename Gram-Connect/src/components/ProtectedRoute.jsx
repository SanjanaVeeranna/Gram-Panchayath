import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/** Renders children only when a session for one of the `roles` exists. */
export default function ProtectedRoute({ roles, redirectTo, children }) {
  const { tokens, ready } = useAuth();
  // Until the saved session has been checked (always the case on the server),
  // show a placeholder instead of redirecting.
  if (!ready) return <div className="loading">…</div>;
  if (!roles.some((r) => tokens[r])) return <Navigate to={redirectTo} replace />;
  return children;
}
