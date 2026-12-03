import { NavLink, Outlet, useNavigate } from "react-router-dom";

import {
  Bell,
  ChartNoAxesCombined,
  Coffee,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  PlusCircle,
  ShieldCheck,
  Ticket
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const admin = user?.role === "admin";

  function logout() {
    signOut();
    navigate("/login");
  }

  return (
    <div
      className={`app-shell cafe-app-shell ${
        admin ? "admin-shell" : "customer-shell"
      }`}
    >
      {/* Sidebar */}
      <aside className="sidebar cafe-sidebar">
        <NavLink
          className="cafe-sidebar-brand"
          to={admin ? "/admin" : "/customer"}
        >
          <span className="cafe-sidebar-brand-icon">
            <Coffee size={20} />
          </span>

          <span>
            brew <i>&</i> bloom
            <small>
              {admin ? "SUPPORT DESK" : "CAFÉ · KITCHEN"}
            </small>
          </span>
        </NavLink>

        <div className="workspace-label">
          {admin ? "SUPPORT WORKSPACE" : "YOUR ACCOUNT"}
        </div>

        <nav>
          <NavLink to={admin ? "/admin" : "/customer"} end>
            <LayoutDashboard size={18} />
            Overview
          </NavLink>

          {admin ? (
            <>
              <NavLink to="/admin/tickets">
                <Ticket size={18} />
                All tickets
              </NavLink>

              <NavLink to="/admin/notifications">
                <Bell size={18} />
                Customer alerts
              </NavLink>

              <NavLink to="/admin/analytics">
                <ChartNoAxesCombined size={18} />
                Insights & charts
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/customer/new">
                <PlusCircle size={18} />
                Create ticket
              </NavLink>

              <NavLink to="/customer/tickets">
                <Ticket size={18} />
                My conversations
              </NavLink>
            </>
          )}
        </nav>

        {/* Sidebar bottom */}
        <div className="sidebar-bottom">
          <div className="help-card cafe-help-card">
            <LifeBuoy size={18} />
            <strong>Need a hand?</strong>
            <span>We're always happy to help.</span>
          </div>

          <button className="logout-button" onClick={logout}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-area cafe-main-area">
        <header className="topbar cafe-topbar">
          <div>
            <span className="topbar-kicker">
              {admin
                ? "BREW & BLOOM · TEAM"
                : "BREW & BLOOM · YOUR SPACE"}
            </span>

            <strong>
              {admin ? "Customer support" : "Your conversations"}
            </strong>
          </div>

          <div className="user-chip cafe-user-chip">
            <span className="avatar">
              {(user?.firstName || "U")[0].toUpperCase()}
            </span>

            <span>
              <b>
                {user?.firstName} {user?.lastName}
              </b>

              <small>
                {admin ? "Administrator" : "Customer"}
              </small>
            </span>

            {admin && (
              <ShieldCheck size={16} className="role-icon" />
            )}
          </div>
        </header>

        <div className="content cafe-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}