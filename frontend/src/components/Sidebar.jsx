import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  ClipboardList,
  FileText,
  Database,
  BookOpen,
  Search,
  Sparkles,
  MessageCircle,
  Bell,
  Settings,
  UserRound,
  GraduationCap,
} from "lucide-react";

const navigation = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Overview", path: "/dashboard", icon: LayoutDashboard },
      { label: "Projects", path: "/projects", icon: FolderKanban },
      { label: "Teams", path: "/teams", icon: Users },
      { label: "Tasks", path: "/tasks", icon: ClipboardList },
    ],
  },
  {
    title: "RESEARCH",
    items: [
      { label: "Documents", path: "/documents", icon: FileText },
      { label: "Datasets", path: "/datasets", icon: Database },
      { label: "References", path: "/references", icon: BookOpen },
      { label: "Paper Search", path: "/research-search", icon: Search },
      { label: "AI Assistant", path: "/ai-assistant", icon: Sparkles },
      {
        label: "Literature Review",
        path: "/literature-review",
        icon: GraduationCap,
      },
    ],
  },
  {
    title: "COMMUNICATION",
    items: [
      { label: "Messages", path: "/chat", icon: MessageCircle },
      { label: "Discussions", path: "/discussions", icon: MessageCircle },
      { label: "Notifications", path: "/notifications", icon: Bell },
    ],
  },
];

const Sidebar = () => {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div>
          <h2>ResearchHub</h2>
          <span>Research workspace</span>
        </div>
      </div>

      <div className="sidebar-navigation">
        {navigation.map((group) => (
          <div className="nav-group" key={group.title}>
            <p className="nav-group-title">{group.title}</p>

            {group.items.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </div>

      <div className="sidebar-bottom">
        <NavLink to="/profile" className="nav-link">
          <UserRound size={18} />
          <span>My Profile</span>
        </NavLink>

        <NavLink to="/settings" className="nav-link">
          <Settings size={18} />
          <span>Settings</span>
        </NavLink>

        <div className="sidebar-footer">
          <span className="status-dot" />
          Workspace online
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;