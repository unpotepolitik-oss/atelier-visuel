import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="h-8 w-8 border-2 border-surfaceborder border-t-accentblue rounded-full animate-spin" />
      </div>
    );
  }
  if (user === null) return <Navigate to="/connexion" replace />;
  return children;
}
