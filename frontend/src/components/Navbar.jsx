
import { Bell, Search } from "lucide-react";
import { useLocation, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const pageNames = {
  dashboard: "Overview",
  projects: "Projects",
  teams: "Teams",
  tasks: "Tasks",
  documents: "Documents",
  datasets: "Datasets",
  references: "References",
  "research-search": "Paper Search",
  "ai-assistant": "AI Assistant",
  chat: "Messages",
  notifications: "Notifications",
  profile: "My Profile",
  settings: "Settings",
};

const Navbar = () => {
  const location = useLocation();
  const { user } = useAuth();

  const currentPage =
    pageNames[location.pathname.split("/")[1]] || "Workspace";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="topbar-section">Workspace</span>
        <span className="breadcrumb-divider">/</span>
        <span className="topbar-current">{currentPage}</span>
      </div>

      <div className="topbar-right">
        <Link to="/research-search" className="topbar-search">
          <Search size={16} />
          <span>Search research...</span>
          <kbd>⌘ K</kbd>
        </Link>

        <Link
          to="/notifications"
          className="topbar-icon"
          aria-label="Notifications"
        >
          <Bell size={19} />
        </Link>

        <Link to="/profile" className="topbar-user">
          <div className="avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          <div className="topbar-user-info">
            <strong>{user?.name || "Researcher"}</strong>
            <span>{user?.role || "Researcher"}</span>
          </div>
        </Link>
      </div>
    </header>
  );
};

export default Navbar;
