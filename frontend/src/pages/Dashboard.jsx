import {
  FolderKanban,
  Users,
  ClipboardList,
  FileText,
  ArrowUpRight,
  Clock3,
  Plus,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const Dashboard = () => {
  const { user } = useAuth();

  const stats = [
    {
      title: "Active Projects",
      value: "04",
      icon: FolderKanban,
      color: "purple",
      change: "Your research workspace",
    },
    {
      title: "Team Members",
      value: "08",
      icon: Users,
      color: "teal",
      change: "Across your projects",
    },
    {
      title: "Pending Tasks",
      value: "06",
      icon: ClipboardList,
      color: "orange",
      change: "Tasks to complete",
    },
    {
      title: "Documents",
      value: "12",
      icon: FileText,
      color: "blue",
      change: "Research files shared",
    },
  ];

  return (
    <div className="dashboard-page">
      <div className="welcome-section">
        <div>
          <span className="eyebrow">WORKSPACE OVERVIEW</span>
          <h1>Welcome back, {user?.name || "Researcher"}!</h1>
          <p>Here's what's happening with your research today.</p>
        </div>

        <button className="primary-button">
          <Plus size={17} />
          New Project
        </button>
      </div>

      <div className="stats-grid">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={item.title}>
              <div className={`stat-icon ${item.color}`}>
                <Icon size={21} />
              </div>

              <p>{item.title}</p>
              <h2>{item.value}</h2>
              <span>{item.change}</span>
            </div>
          );
        })}
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-card projects-overview">
          <div className="card-heading">
            <div>
              <h2>Recent Projects</h2>
              <p>Your latest research activities</p>
            </div>

            <button className="text-button">
              View all <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="empty-dashboard">
            <FolderKanban size={32} />
            <h3>No projects to display</h3>
            <p>Create a research project to get started.</p>
          </div>
        </section>

        <section className="dashboard-card activity-overview">
          <div className="card-heading">
            <div>
              <h2>Recent Activity</h2>
              <p>Latest workspace updates</p>
            </div>

            <Clock3 size={19} />
          </div>

          <div className="empty-dashboard">
            <Clock3 size={30} />
            <h3>No recent activity</h3>
            <p>Your project updates will appear here.</p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;