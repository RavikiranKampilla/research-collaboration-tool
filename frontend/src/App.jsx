
import { useEffect, useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  Link,
  useNavigate,
} from "react-router-dom";
import {
  FolderKanban,
  FileText,
  Database,
  Users,
  Plus,
  ArrowUpRight,
  RefreshCw,
  Download,
  Trash2,
  Upload,
  Microscope,
  Clock3,
} from "lucide-react";

import { useAuth } from "./context/AuthContext";
import { apiRequest, getToken } from "./services/api";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import Teams from "./pages/Teams";
import Tasks from "./pages/Tasks";
import References from "./pages/References";
import ResearchSearch from "./pages/ResearchSearch";
import AIAssistant from "./pages/AIAssistant";
import LiteratureReview from "./pages/LiteratureReview";
import Discussions from "./pages/Discussions";
import Notifications from "./pages/Notifications";

import "./App.css";

// --------------------------------------------------
// LOGIN AND REGISTRATION
// --------------------------------------------------

const AuthPage = ({ isRegister = false }) => {
  const { login, register, user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }

      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="brand-mark">
          <Microscope size={22} />
        </div>
        <span>ResearchHub</span>
      </div>

      <form className="auth-card" onSubmit={handleSubmit}>
        <span className="eyebrow">RESEARCH COLLABORATION PLATFORM</span>

        <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>

        <p className="auth-description">
          {isRegister
            ? "Create an account to join your research workspace."
            : "Sign in to continue to your research workspace."}
        </p>

        {error && <div className="alert error">{error}</div>}

        {isRegister && (
          <label>
            Full name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              required
            />
          </label>
        )}

        <label>
          Email address
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            minLength={8}
            required
          />
        </label>

        <button className="primary-button auth-submit" disabled={loading}>
          {loading
            ? "Please wait..."
            : isRegister
              ? "Create account"
              : "Sign in"}
        </button>

        <p className="auth-switch">
          {isRegister ? "Already have an account?" : "New to ResearchHub?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Create account"}
          </Link>
        </p>
      </form>

      <p className="auth-footer">
        ResearchHub · Collaborative research management
      </p>
    </div>
  );
};

// --------------------------------------------------
// COMMON PAGE COMPONENTS
// --------------------------------------------------

const PageHeading = ({ eyebrow, title, description, action }) => (
  <div className="page-heading">
    <div>
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
    {action}
  </div>
);

const Alert = ({ error, message }) => (
  <>
    {error && <div className="alert error">{error}</div>}
    {message && <div className="alert success">{message}</div>}
  </>
);

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatSize = (bytes) => {
  if (!bytes) return "0 KB";

  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

// --------------------------------------------------
// DASHBOARD
// --------------------------------------------------

const DashboardPage = () => {
  const { user } = useAuth();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/projects");
      setProjects(data.projects || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const activeProjects = projects.filter(
    (project) => project.status === "active"
  ).length;

  const completedProjects = projects.filter(
    (project) => project.status === "completed"
  ).length;

  return (
    <div>
      <PageHeading
        eyebrow="YOUR WORKSPACE"
        title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
        description="Here's an overview of your research workspace."
        action={
          <Link to="/projects" className="primary-button page-action">
            <Plus size={16} /> New project
          </Link>
        }
      />

      <Alert error={error} />

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">
            <FolderKanban size={20} />
          </div>
          <span>Total projects</span>
          <h2>{loading ? "—" : projects.length}</h2>
          <small>Your research projects</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon teal">
            <Microscope size={20} />
          </div>
          <span>Active projects</span>
          <h2>{loading ? "—" : activeProjects}</h2>
          <small>Currently in progress</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <FileText size={20} />
          </div>
          <span>Completed projects</span>
          <h2>{loading ? "—" : completedProjects}</h2>
          <small>Successfully completed</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <Users size={20} />
          </div>
          <span>Account role</span>
          <h2 className="role-value">
            {user?.role || "Researcher"}
          </h2>
          <small>Your workspace access</small>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="content-card">
          <div className="card-heading">
            <div>
              <h2>Recent projects</h2>
              <p>Your latest research work</p>
            </div>

            <Link to="/projects" className="text-link">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>

          {loading ? (
            <p className="empty-message">Loading projects...</p>
          ) : projects.length === 0 ? (
            <div className="empty-state">
              <FolderKanban size={30} />
              <h3>No projects yet</h3>
              <p>Create your first research project to get started.</p>
              <Link to="/projects" className="text-link">
                Create project <ArrowUpRight size={15} />
              </Link>
            </div>
          ) : (
            <div className="project-list">
              {projects.slice(0, 5).map((project) => (
                <div className="project-row" key={project._id}>
                  <div className="project-icon">
                    <FolderKanban size={19} />
                  </div>

                  <div className="project-info">
                    <strong>{project.title}</strong>
                    <span>
                      {project.researchDomain || "Research project"}
                    </span>
                  </div>

                  <span className={`status-badge ${project.status}`}>
                    {project.status || "planning"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="content-card quick-actions">
          <div className="card-heading">
            <div>
              <h2>Quick access</h2>
              <p>Manage your research resources</p>
            </div>
          </div>

          <Link to="/projects" className="quick-action">
            <FolderKanban size={19} />
            <span>
              <strong>Projects</strong>
              <small>Manage research projects</small>
            </span>
            <ArrowUpRight size={16} />
          </Link>

          <Link to="/documents" className="quick-action">
            <FileText size={19} />
            <span>
              <strong>Documents</strong>
              <small>Upload research papers</small>
            </span>
            <ArrowUpRight size={16} />
          </Link>

          <Link to="/datasets" className="quick-action">
            <Database size={19} />
            <span>
              <strong>Datasets</strong>
              <small>Manage research datasets</small>
            </span>
            <ArrowUpRight size={16} />
          </Link>

          <Link to="/teams" className="quick-action">
            <Users size={19} />
            <span>
              <strong>Teams</strong>
              <small>Collaborate with researchers</small>
            </span>
            <ArrowUpRight size={16} />
          </Link>
        </section>
      </div>
    </div>
  );
};

// --------------------------------------------------
// PROJECTS
// --------------------------------------------------

const ProjectsPage = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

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

      const data = await apiRequest("/projects");
      setProjects(data.projects || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await apiRequest("/projects", {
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
      setMessage("Project created successfully.");
      await loadProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeading
        eyebrow="WORKSPACE"
        title="Research Projects"
        description="Create and manage your research projects."
        action={
          <button
            className="primary-button page-action"
            onClick={() => setShowForm(!showForm)}
          >
            <Plus size={16} />
            {showForm ? "Close form" : "New project"}
          </button>
        }
      />

      <Alert error={error} message={message} />

      {showForm && (
        <form className="content-card project-form" onSubmit={handleCreate}>
          <h2>Create a research project</h2>

          <div className="form-grid">
            <label>
              Project title
              <input
                value={form.title}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="Enter project title"
                required
              />
            </label>

            <label>
              Research domain
              <input
                value={form.researchDomain}
                onChange={(e) =>
                  setForm({ ...form, researchDomain: e.target.value })
                }
                placeholder="e.g. Artificial Intelligence"
              />
            </label>
          </div>

          <label>
            Description
            <textarea
              rows="2"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Describe your research project"
            />
          </label>

          <label>
            Problem statement
            <textarea
              rows="2"
              value={form.problemStatement}
              onChange={(e) =>
                setForm({ ...form, problemStatement: e.target.value })
              }
              placeholder="What problem are you researching?"
            />
          </label>

          <button className="primary-button" disabled={saving}>
            {saving ? "Creating..." : "Create project"}
          </button>
        </form>
      )}

      <section className="content-card projects-card">
        <div className="card-heading">
          <div>
            <h2>All projects</h2>
            <p>{projects.length} projects in your workspace</p>
          </div>

          <button
            className="icon-action"
            onClick={loadProjects}
            disabled={loading}
            title="Refresh projects"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        {loading ? (
          <p className="empty-message">Loading projects...</p>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <FolderKanban size={30} />
            <h3>No projects found</h3>
            <p>Create a project to start organizing your research.</p>
          </div>
        ) : (
          <div className="project-list">
            {projects.map((project) => (
              <div className="project-row" key={project._id}>
                <div className="project-icon">
                  <FolderKanban size={20} />
                </div>

                <div className="project-info">
                  <strong>{project.title}</strong>
                  <span>
                    {project.researchDomain || project.description || "Research project"}
                  </span>
                </div>

                <span className={`status-badge ${project.status}`}>
                  {project.status || "planning"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

// --------------------------------------------------
// DOCUMENTS AND DATASETS
// --------------------------------------------------

const ResourcePage = ({ type }) => {
  const isDocuments = type === "documents";
  const endpoint = isDocuments ? "documents" : "datasets";

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [description, setDescription] = useState("");
  const [versionTarget, setVersionTarget] = useState(null);
  const [historyDocument, setHistoryDocument] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loadingVersions, setLoadingVersions] = useState(false);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadProjects = async () => {
    try {
      const data = await apiRequest("/projects");
      const list = data.projects || [];
      setProjects(list);

      if (list.length > 0) {
        setSelectedProject((current) =>
          list.some((project) => project._id === current)
            ? current
            : list[0]._id
        );
      } else {
        setSelectedProject("");
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const loadFiles = async () => {
    if (!selectedProject) {
      setFiles([]);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(
        `/${endpoint}/project/${selectedProject}`
      );

      setFiles(isDocuments ? data.files || [] : data.datasets || []);
    } catch (err) {
      setError(err.message);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    let isCurrent = true;

    const fetchFiles = async () => {
      // Clear files from the previous resource page immediately.
      setFiles([]);
      setLoading(true);
      setError("");

      // Reset upload and version-history state when the resource changes.
      setSelectedFile(null);
      setDescription("");
      setVersionTarget(null);
      setHistoryDocument(null);
      setVersions([]);
      setMessage("");

      const input = document.getElementById("resource-file");
      if (input) input.value = "";

      if (!selectedProject) {
        setLoading(false);
        return;
      }

      try {
        const data = await apiRequest(
          `/${endpoint}/project/${selectedProject}`
        );

        if (!isCurrent) return;

        setFiles(isDocuments ? data.files || [] : data.datasets || []);
      } catch (err) {
        if (!isCurrent) return;

        setError(err.message);
        setFiles([]);
      } finally {
        if (isCurrent) {
          setLoading(false);
        }
      }
    };

    fetchFiles();

    return () => {
      isCurrent = false;
    };
  }, [endpoint, selectedProject, isDocuments]);

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!selectedProject || !selectedFile) {
      setError("Select a project and file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("description", description);

    // Supplying the current file ID creates a new version of that document.
    if (isDocuments && versionTarget) {
      formData.append("documentId", versionTarget.id);
    }

    try {
      setUploading(true);
      setError("");
      setMessage("");

      await apiRequest(
        `/${endpoint}/project/${selectedProject}`,
        {
          method: "POST",
          body: formData,
        }
      );

      setMessage(
        versionTarget
          ? `New version uploaded for "${versionTarget.name}".`
          : `${isDocuments ? "Document" : "Dataset"} uploaded successfully.`
      );

      setSelectedFile(null);
      setDescription("");
      setVersionTarget(null);

      const input = document.getElementById("resource-file");
      if (input) input.value = "";

      await loadFiles();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (file) => {
    try {
      setError("");

      const response = await fetch(
        `http://localhost:5000/api/${endpoint}/${file.id}/download`,
        {
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Download failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (file) => {
    if (!window.confirm(`Delete "${file.name}"?`)) return;

    try {
      setError("");
      setMessage("");

      await apiRequest(`/${endpoint}/${file.id}`, {
        method: "DELETE",
      });

      setMessage("File deleted successfully.");
      await loadFiles();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleShowVersions = async (file) => {
    try {
      setError("");
      setHistoryDocument(file);
      setLoadingVersions(true);
      setVersions([]);

      const data = await apiRequest(
        `/documents/${file.id}/versions`
      );

      setVersions(data.versions || []);
    } catch (err) {
      setError(err.message);
      setHistoryDocument(null);
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleRestoreVersion = async (version) => {
    if (
      !window.confirm(
        `Restore version ${version.version}? This will create a new latest version.`
      )
    ) return;

    try {
      setError("");
      setMessage("");

      await apiRequest(`/documents/${version.id}/restore`, {
        method: "POST",
      });

      setMessage(`Version ${version.version} restored as a new version.`);
      setHistoryDocument(null);
      await loadFiles();
    } catch (err) {
      setError(err.message);
    }
  };

  // Show only the latest version in the main list. Older versions stay
  // available through the Version History dialog.
  const visibleFiles = isDocuments
    ? Object.values(
        files.reduce((groups, file) => {
          const key = file.logicalDocumentId || file.id;
          if (
            !groups[key] ||
            (file.version || 1) > (groups[key].version || 1)
          ) {
            groups[key] = file;
          }
          return groups;
        }, {})
      )
    : files;

  return (
    <div>
      <PageHeading
        eyebrow="RESEARCH RESOURCES"
        title={isDocuments ? "Documents" : "Datasets"}
        description={
          isDocuments
            ? "Upload and manage research papers, project documents and their versions."
            : "Upload and organize datasets for your research projects."
        }
      />

      <Alert error={error} message={message} />

      <section className="content-card resource-toolbar">
        <label>
          Select research project
          <select
            value={selectedProject}
            onChange={(e) => {
              setSelectedProject(e.target.value);
              setVersionTarget(null);
              setHistoryDocument(null);
            }}
          >
            {projects.length === 0 && (
              <option value="">No projects available</option>
            )}

            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.title}
              </option>
            ))}
          </select>
        </label>
      </section>

      <div className="resource-grid">
        <section className="content-card">
          <div className="card-heading">
            <div>
              <h2>
                {versionTarget ? "Upload new version" : `Upload ${isDocuments ? "document" : "dataset"}`}
              </h2>
              <p>
                {versionTarget
                  ? `Adding a new version of ${versionTarget.name}`
                  : "Add a file to your selected project."}
              </p>
            </div>

            <div className="stat-icon purple">
              <Upload size={19} />
            </div>
          </div>

          {versionTarget && (
            <div className="alert success">
              New version selected.{" "}
              <button
                type="button"
                className="text-link"
                onClick={() => setVersionTarget(null)}
              >
                Cancel
              </button>
            </div>
          )}

          <form onSubmit={handleUpload}>
            <label className="file-drop" htmlFor="resource-file">
              <Upload size={25} />
              <strong>
                {selectedFile ? selectedFile.name : "Choose a file"}
              </strong>
              <span>
                {selectedFile
                  ? formatSize(selectedFile.size)
                  : isDocuments
                    ? "PDF, DOC or DOCX · Maximum 20 MB"
                    : "CSV, XLS, XLSX or JSON · Maximum 20 MB"}
              </span>

              <input
                id="resource-file"
                type="file"
                accept={
                  isDocuments
                    ? ".pdf,.doc,.docx"
                    : ".csv,.xls,.xlsx,.json"
                }
                onChange={(e) =>
                  setSelectedFile(e.target.files[0] || null)
                }
              />
            </label>

            <label className="field-label">
              Description
              <textarea
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a short description..."
              />
            </label>

            <button
              className="primary-button upload-button"
              disabled={uploading || !selectedProject || !selectedFile}
            >
              {uploading
                ? "Uploading..."
                : versionTarget
                  ? "Upload new version"
                  : "Upload file"}
            </button>
          </form>
        </section>

        <section className="content-card">
          <div className="card-heading">
            <div>
              <h2>{isDocuments ? "Project documents" : "Project datasets"}</h2>
              <p>
                {isDocuments
                  ? "Latest versions of files shared in this project."
                  : "Files shared in this project."}
              </p>
            </div>

            <button
              className="icon-action"
              onClick={loadFiles}
              disabled={loading || !selectedProject}
              title="Refresh files"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          {!selectedProject ? (
            <div className="empty-state">
              <FolderKanban size={28} />
              <h3>No project selected</h3>
              <p>Create a project before uploading files.</p>
            </div>
          ) : loading ? (
            <p className="empty-message">Loading files...</p>
          ) : visibleFiles.length === 0 ? (
            <div className="empty-state">
              {isDocuments ? <FileText size={28} /> : <Database size={28} />}
              <h3>No files yet</h3>
              <p>Uploaded files will appear here.</p>
            </div>
          ) : (
            <div className="file-list">
              {visibleFiles.map((file) => (
                <div className="file-row" key={file.id}>
                  <div className="file-type-icon">
                    {file.name.split(".").pop()?.toUpperCase().slice(0, 4)}
                  </div>

                  <div className="file-info">
                    <strong title={file.name}>{file.name}</strong>
                    <span>
                      {formatSize(file.size)} · {formatDate(file.uploadedAt)}
                      {isDocuments && ` · Version ${file.version || 1}`}
                    </span>
                  </div>

                  <div className="file-actions">
                    {isDocuments && (
                      <>
                        <button
                          className="icon-action"
                          onClick={() => handleShowVersions(file)}
                          title="Version history"
                        >
                          <Clock3 size={16} />
                        </button>

                        <button
                          className="icon-action"
                          onClick={() => {
                            setVersionTarget(file);
                            setSelectedFile(null);
                            setMessage("");
                          }}
                          title="Upload new version"
                        >
                          <Upload size={16} />
                        </button>
                      </>
                    )}

                    <button
                      className="icon-action"
                      onClick={() => handleDownload(file)}
                      title="Download"
                    >
                      <Download size={16} />
                    </button>

                    <button
                      className="icon-action delete-action"
                      onClick={() => handleDelete(file)}
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {isDocuments && historyDocument && (
        <div className="modal-backdrop" onClick={() => setHistoryDocument(null)}>
          <section
            className="content-card version-history-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-heading">
              <div>
                <h2>Version history</h2>
                <p>{historyDocument.name}</p>
              </div>
              <button
                className="icon-action"
                onClick={() => setHistoryDocument(null)}
                title="Close"
              >
                ×
              </button>
            </div>

            {loadingVersions ? (
              <p className="empty-message">Loading version history...</p>
            ) : versions.length === 0 ? (
              <p className="empty-message">No versions found.</p>
            ) : (
              <div className="version-list">
                {versions.map((version, index) => (
                  <div className="version-row" key={version.id}>
                    <div className="version-number">
                      v{version.version}
                    </div>
                    <div className="file-info">
                      <strong>
                        Version {version.version}
                        {index === 0 && (
                          <span className="status-badge active"> Latest</span>
                        )}
                      </strong>
                      <span>
                        {formatSize(version.size)} · {formatDate(version.uploadedAt)}
                      </span>
                    </div>
                    <div className="file-actions">
                      <button
                        className="icon-action"
                        onClick={() =>
                          handleDownload({
                            id: version.id,
                            name: version.name,
                          })
                        }
                        title="Download this version"
                      >
                        <Download size={16} />
                      </button>

                      {index !== 0 && (
                        <button
                          className="icon-action"
                          onClick={() => handleRestoreVersion(version)}
                          title="Restore this version"
                        >
                          <RefreshCw size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

// --------------------------------------------------
// OTHER WORKSPACE PAGES
// --------------------------------------------------

const PlaceholderPage = ({ title, description }) => (
  <div>
    <PageHeading
      eyebrow="RESEARCH WORKSPACE"
      title={title}
      description={description}
    />

    <section className="content-card placeholder-card">
      <div className="placeholder-icon">
        <Clock3 size={25} />
      </div>
      <h2>{title}</h2>
      <p>
        This module is not connected yet. Its features will be implemented
        in the next development steps.
      </p>
    </section>
  </div>
);

// --------------------------------------------------
// APPLICATION ROUTES
// --------------------------------------------------

const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<AuthPage />} />
    <Route path="/register" element={<AuthPage isRegister />} />

    <Route element={<ProtectedRoute />}>
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route
          path="/documents"
          element={<ResourcePage type="documents" />}
        />
        <Route
          path="/datasets"
          element={<ResourcePage type="datasets" />}
        />

        <Route path="/teams" element={<Teams />} />

        <Route path="/tasks" element={<Tasks />} />

        <Route path="/references" element={<References />} />

        <Route path="/research-search" element={<ResearchSearch />} />

        <Route path="/ai-assistant" element={<AIAssistant />} />

        <Route path="/literature-review" element={<LiteratureReview />} />

        <Route path="/discussions" element={<Discussions />} />

        <Route
          path="/chat"
          element={
            <PlaceholderPage
              title="Messages"
              description="Communicate with your research team."
            />
          }
        />

        <Route path="/notifications" element={<Notifications />} />

        <Route
          path="/profile"
          element={
            <PlaceholderPage
              title="My Profile"
              description="Manage your researcher profile."
            />
          }
        />

        <Route
          path="/settings"
          element={
            <PlaceholderPage
              title="Settings"
              description="Manage your workspace preferences."
            />
          }
        />
      </Route>
    </Route>

    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

const App = () => <AppRoutes />;

export default App;