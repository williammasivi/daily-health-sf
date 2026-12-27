import { Navigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

export default function ProtectedRoute({ children }) {
  const status = useAuth();

  if (status === "checking") {
    return <main className="auth-loading"><span className="auth-loading-mark">+</span><p>Ouverture de votre espace Daily Health…</p></main>;
  }
  if (status !== "signed-in") {
    return <Navigate to="/login" replace />;
  }
  return children;
}
