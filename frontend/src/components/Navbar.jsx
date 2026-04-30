import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { SignOut, UserCircle } from "@phosphor-icons/react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-surfaceborder bg-white/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 lg:px-12 h-16">
        <Link
          to="/"
          className="flex items-center gap-2 group"
          data-testid="nav-logo"
        >
          <div className="h-7 w-7 bg-anthracite rounded-sm flex items-center justify-center">
            <div className="h-2.5 w-2.5 bg-accentblue rounded-[2px] transition-transform duration-300 group-hover:rotate-45" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-anthracite">
            Atelier Visuel
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm">
          {user ? (
            <>
              <NavLink
                to="/studio"
                className={({ isActive }) =>
                  `transition-colors ${isActive ? "text-anthracite font-medium" : "text-mutedink hover:text-anthracite"}`
                }
                data-testid="nav-studio"
              >
                Atelier
              </NavLink>
              <NavLink
                to="/atelier/filigranes"
                className={({ isActive }) =>
                  `transition-colors ${isActive ? "text-anthracite font-medium" : "text-mutedink hover:text-anthracite"}`
                }
                data-testid="nav-watermarks"
              >
                Filigranes
              </NavLink>
              <NavLink
                to="/tableau-de-bord"
                className={({ isActive }) =>
                  `transition-colors ${isActive ? "text-anthracite font-medium" : "text-mutedink hover:text-anthracite"}`
                }
                data-testid="nav-dashboard"
              >
                Mes déclinaisons
              </NavLink>
              <NavLink
                to="/pro"
                className={({ isActive }) =>
                  `transition-colors ${isActive ? "text-anthracite font-medium" : "text-mutedink hover:text-anthracite"}`
                }
                data-testid="nav-pro"
              >
                Abonnement
              </NavLink>
            </>
          ) : (
            <>
              <NavLink
                to="/#fonctionnement"
                className="text-mutedink hover:text-anthracite transition-colors"
                data-testid="nav-how"
              >
                Fonctionnement
              </NavLink>
              <NavLink
                to="/pro"
                className="text-mutedink hover:text-anthracite transition-colors"
                data-testid="nav-pro-public"
              >
                Abonnement
              </NavLink>
            </>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden sm:flex items-center gap-2 text-sm text-mutedink" data-testid="nav-user-email">
                <UserCircle size={18} weight="thin" />
                {user.email}
              </span>
              <button
                onClick={handleLogout}
                className="btn-outline py-2 px-4 text-xs"
                data-testid="nav-logout-btn"
              >
                <SignOut size={14} weight="bold" />
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link
                to="/connexion"
                className="text-sm text-mutedink hover:text-anthracite transition-colors"
                data-testid="nav-login-link"
              >
                Connexion
              </Link>
              <Link
                to="/inscription"
                className="btn-dark py-2 px-4 text-xs"
                data-testid="nav-signup-btn"
              >
                Commencer
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
