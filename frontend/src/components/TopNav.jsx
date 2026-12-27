function TopNav({ view, onNavigate, user, onSignOut }) {
  const onProjects = view === "dashboard" || view === "project";
  const initial = (user?.name || user?.email || "?").charAt(0).toUpperCase();

  return (
    <header className="topnav">
      <div className="topnav-inner">
        <button className="brand" onClick={() => onNavigate("dashboard")}>
          <span className="brand-mark">⌂</span>
          Exterior Renovation
        </button>

        <nav className="topnav-links">
          <button
            className={`navlink ${onProjects ? "navlink-active" : ""}`}
            onClick={() => onNavigate("dashboard")}
          >
            Projects
          </button>
          <button
            className={`navlink ${view === "settings" ? "navlink-active" : ""}`}
            onClick={() => onNavigate("settings")}
          >
            Settings
          </button>
        </nav>

        <span className="muted-small">{user?.name || user?.email}</span>
        <button className="avatar" title="Sign out" onClick={onSignOut}>{initial}</button>
      </div>
    </header>
  );
}

export default TopNav;