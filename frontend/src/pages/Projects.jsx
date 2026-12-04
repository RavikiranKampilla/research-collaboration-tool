
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  FolderKanban,
  Search,
  Trash2,
  Eye,
  X,
  LoaderCircle,
} from "lucide-react";

import { api } from "../services/api";

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    researchDomain: "",
    problemStatement: "",
  });

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await api("/projects");
      setProjects(data.projects || []);
    } catch (err) {
      setError(err.message || "Unable to load projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCreate = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await api("/projects", {
        method: "POST",
        body: JSON.stringify(form),
      });

      setForm({
        title: "",
        description: "",
        researchDomain: "",
        problemStatement: "",
      });

      setShowForm(false);
      setMessage("Research project created successfully.");
      await loadProjects();
    } catch (err) {
      setError(err.message || "Unable to create project");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.title}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await api(`/projects/${project._id}`, {
        method: "DELETE",
      });

      setMessage("Project deleted successfully.");
      await loadProjects();
    } catch (err) {
      setError(err.message || "Unable to delete project");
    }
  };

  const filteredProjects = projects.filter((project) => {
    const searchText = search.toLowerCase();

    return (
      project.title?.toLowerCase().includes(searchText) ||
      project.researchDomain?.toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="projects-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">RESEARCH WORKSPACE</span>
          <h1>Research Projects</h1>
          <p>Create, organize and manage your research projects.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            setShowForm(!showForm);
            setError("");
            setMessage("");
          }}
        >
          {showForm ? <X size={17} /> : <Plus size={17} />}
          {showForm ? "Close" : "New Project"}
        </button>
      </div>

      {error && <div className="alert error">{error}</div>}
      {message && <div className="alert success">{message}</div>}

      {showForm && (
        <section className="content-card project-form">
          <h2>Create a research project</h2>

          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <label>
                Project title *
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Enter project title"
                  required
                />
              </label>

              <label>
                Research domain
                <input
                  name="researchDomain"
                  value={form.researchDomain}
                  onChange={handleChange}
                  placeholder="Example: Artificial Intelligence"
                />
              </label>
            </div>

            <label>
              Description
              <textarea
                name="description"
                rows="3"
                value={form.description}
                onChange={handleChange}
                placeholder="What is this project about?"
              />
            </label>

            <label>
              Problem statement
              <textarea
                name="problemStatement"
                rows="3"
                value={form.problemStatement}
                onChange={handleChange}
                placeholder="What problem are you trying to solve?"
              />
            </label>

            <button className="primary-button" disabled={saving}>
              {saving ? "Creating..." : "Create Project"}
            </button>
          </form>
        </section>
      )}

      <div className="projects-toolbar">
        <div className="projects-count">
          <FolderKanban size={19} />
          <span>{projects.length} projects</span>
        </div>

        <div className="projects-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
          />
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <LoaderCircle className="loader-icon" size={28} />
          <p>Loading projects...</p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="content-card empty-state">
          <FolderKanban size={35} />
          <h3>{search ? "No matching projects" : "No projects yet"}</h3>
          <p>
            {search
              ? "Try another search term."
              : "Create your first research project to get started."}
          </p>
          {!search && (
            <button
              className="primary-button"
              onClick={() => setShowForm(true)}
            >
              <Plus size={16} />
              Create Project
            </button>
          )}
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <article className="content-card project-card" key={project._id}>
              <div className="project-card-top">
                <div className="project-icon">
                  <FolderKanban size={21} />
                </div>

                <span
                  className={`status-badge ${
                    project.status === "onHold" ? "onHold" : project.status
                  }`}
                >
                  {project.status || "planning"}
                </span>
              </div>

              <h2>{project.title}</h2>

              <p className="project-domain">
                {project.researchDomain || "General research"}
              </p>

              <p className="project-description">
                {project.description || "No description provided yet."}
              </p>

              <div className="project-card-footer">
                <Link
                  to={`/projects/${project._id}`}
                  className="project-view-link"
                >
                  <Eye size={15} />
                  View project
                </Link>

                <button
                  className="icon-action delete-action"
                  title="Delete project"
                  onClick={() => handleDelete(project)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default Projects;
