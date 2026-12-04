
import { useEffect, useState } from "react";
import {
  BookOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  ExternalLink,
  X,
  Library,
} from "lucide-react";
import { apiRequest } from "../services/api";

const emptyForm = {
  title: "",
  authors: "",
  publication: "",
  publicationYear: "",
  doi: "",
  url: "",
  referenceType: "journal",
  notes: "",
};

const References = () => {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [references, setReferences] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (projectId) loadReferences();
  }, [projectId]);

  const loadProjects = async () => {
    try {
      const data = await apiRequest("/projects");
      const list = data.projects || [];
      setProjects(list);

      if (list.length > 0) {
        setProjectId(list[0]._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadReferences = async () => {
    try {
      setLoading(true);
      const data = await apiRequest(`/references/project/${projectId}`);
      setReferences(data.references || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim()) {
      setError("Please enter a reference title.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        ...form,
        authors: form.authors
          .split(",")
          .map((author) => author.trim())
          .filter(Boolean),
        publicationYear: form.publicationYear
          ? Number(form.publicationYear)
          : undefined,
      };

      if (editingId) {
        await apiRequest(`/references/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest(`/references/project/${projectId}`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      await loadReferences();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (reference) => {
    setForm({
      title: reference.title || "",
      authors: (reference.authors || []).join(", "),
      publication: reference.publication || "",
      publicationYear: reference.publicationYear || "",
      doi: reference.doi || "",
      url: reference.url || "",
      referenceType: reference.referenceType || "journal",
      notes: reference.notes || "",
    });

    setEditingId(reference._id);
    setShowForm(true);
    setError("");
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this reference?")) return;

    try {
      await apiRequest(`/references/${id}`, {
        method: "DELETE",
      });
      await loadReferences();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredReferences = references.filter((reference) => {
    const text = [
      reference.title,
      reference.publication,
      ...(reference.authors || []),
    ]
      .join(" ")
      .toLowerCase();

    return text.includes(search.toLowerCase());
  });

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  if (loading && projects.length === 0) {
    return <div className="page-content">Loading references...</div>;
  }

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <h1>References</h1>
          <p>Organize research papers, journals, books and other sources.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(true);
          }}
          disabled={!projectId}
        >
          <Plus size={17} /> Add Reference
        </button>
      </div>

      {error && (
        <div className="reference-error">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="reference-toolbar">
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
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

        <div className="reference-search">
          <Search size={17} />
          <input
            placeholder="Search references..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {showForm && (
        <form className="reference-form" onSubmit={handleSubmit}>
          <div className="reference-form-heading">
            <h2>{editingId ? "Edit Reference" : "Add New Reference"}</h2>
            <button type="button" onClick={closeForm}>
              <X size={19} />
            </button>
          </div>

          <div className="reference-form-grid">
            <label>
              Title *
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Research paper title"
                required
              />
            </label>

            <label>
              Authors
              <input
                name="authors"
                value={form.authors}
                onChange={handleChange}
                placeholder="Author 1, Author 2"
              />
            </label>

            <label>
              Publication / Journal
              <input
                name="publication"
                value={form.publication}
                onChange={handleChange}
                placeholder="Journal or conference name"
              />
            </label>

            <label>
              Publication Year
              <input
                type="number"
                name="publicationYear"
                value={form.publicationYear}
                onChange={handleChange}
                placeholder="2026"
                min="1000"
                max="9999"
              />
            </label>

            <label>
              Reference Type
              <select
                name="referenceType"
                value={form.referenceType}
                onChange={handleChange}
              >
                <option value="journal">Journal</option>
                <option value="conference">Conference</option>
                <option value="book">Book</option>
                <option value="website">Website</option>
                <option value="thesis">Thesis</option>
                <option value="other">Other</option>
              </select>
            </label>

            <label>
              DOI
              <input
                name="doi"
                value={form.doi}
                onChange={handleChange}
                placeholder="10.xxxx/example"
              />
            </label>

            <label className="reference-full">
              URL
              <input
                type="url"
                name="url"
                value={form.url}
                onChange={handleChange}
                placeholder="https://example.com"
              />
            </label>

            <label className="reference-full">
              Notes
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                placeholder="Add useful notes about this source..."
                rows="3"
              />
            </label>
          </div>

          <div className="reference-form-actions">
            <button type="button" className="secondary-button" onClick={closeForm}>
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Update Reference" : "Save Reference"}
            </button>
          </div>
        </form>
      )}

      <div className="reference-list-heading">
        <div>
          <h2>Saved References</h2>
          <p>{filteredReferences.length} references found</p>
        </div>
      </div>

      {loading ? (
        <p>Loading references...</p>
      ) : filteredReferences.length === 0 ? (
        <div className="reference-empty">
          <Library size={35} />
          <h3>No references found</h3>
          <p>Add research papers, journals or other sources to this project.</p>
        </div>
      ) : (
        <div className="reference-grid">
          {filteredReferences.map((reference) => (
            <div className="reference-card" key={reference._id}>
              <div className="reference-card-top">
                <span className="reference-type">
                  <BookOpen size={14} />
                  {reference.referenceType}
                </span>
                <span className="reference-year">
                  {reference.publicationYear || "Year not specified"}
                </span>
              </div>

              <h3>{reference.title}</h3>

              <p className="reference-authors">
                {(reference.authors || []).join(", ") || "Authors not specified"}
              </p>

              {reference.publication && (
                <p className="reference-publication">
                  {reference.publication}
                </p>
              )}

              {reference.notes && (
                <p className="reference-notes">{reference.notes}</p>
              )}

              <div className="reference-card-footer">
                <div>
                  {reference.url && (
                    <a href={reference.url} target="_blank" rel="noreferrer">
                      Open source <ExternalLink size={14} />
                    </a>
                  )}
                </div>

                <div className="reference-actions">
                  <button onClick={() => handleEdit(reference)} title="Edit">
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(reference._id)}
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default References;
