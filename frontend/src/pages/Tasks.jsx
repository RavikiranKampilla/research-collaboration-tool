import { useEffect, useState } from "react";
import {
  Plus, RefreshCw, Trash2, MessageSquare, X, CalendarDays,
  CheckCircle2, Clock3, Circle, AlertCircle
} from "lucide-react";
import { apiRequest } from "../services/api";

const Tasks = () => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [comment, setComment] = useState("");
  const [filter, setFilter] = useState("all");

  const [form, setForm] = useState({
    title: "",
    description: "",
    assignedTo: [],
    priority: "medium",
    deadline: "",
  });

  const loadProjects = async () => {
    try {
      const data = await apiRequest("/projects");
      const list = data.projects || [];
      setProjects(list);

      if (list.length > 0) {
        setSelectedProject((current) => current || list[0]._id);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const loadTasks = async () => {
    if (!selectedProject) return;

    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(
        `/tasks/project/${selectedProject}`
      );

      setTasks(data.tasks || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadMembers = async () => {
    if (!selectedProject) return;

    try {
      const data = await apiRequest(
        `/teams/${selectedProject}/members`
      );

      const teamMembers = data.members || [];
      const owner = data.owner ? [data.owner] : [];

      setMembers([...owner, ...teamMembers]);
    } catch {
      setMembers([]);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      loadTasks();
      loadMembers();
    }
  }, [selectedProject]);

  const handleCreate = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await apiRequest(`/tasks/project/${selectedProject}`, {
        method: "POST",
        body: JSON.stringify(form),
      });

      setForm({
        title: "",
        description: "",
        assignedTo: [],
        priority: "medium",
        deadline: "",
      });

      setShowForm(false);
      setMessage("Task created successfully.");
      await loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (task, status) => {
    try {
      await apiRequest(`/tasks/${task._id}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });

      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      await apiRequest(`/tasks/${taskId}`, {
        method: "DELETE",
      });

      setMessage("Task deleted.");
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const addComment = async (e) => {
    e.preventDefault();

    if (!comment.trim() || !selectedTask) return;

    try {
      await apiRequest(`/tasks/${selectedTask._id}/comments`, {
        method: "POST",
        body: JSON.stringify({ message: comment }),
      });

      setComment("");

      const data = await apiRequest(`/tasks/${selectedTask._id}`);
      setSelectedTask(data.task);
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredTasks =
    filter === "all"
      ? tasks
      : tasks.filter((task) => task.status === filter);

  const getAssignedNames = (task) => {
    return (task.assignedTo || [])
      .map((person) => {
        const user = person.user || person;
        return user.name || user.email || "Member";
      })
      .join(", ");
  };

  const getStatusIcon = (status) => {
    if (status === "completed") return <CheckCircle2 size={16} />;
    if (status === "inProgress") return <Clock3 size={16} />;
    if (status === "review") return <AlertCircle size={16} />;
    return <Circle size={16} />;
  };

  return (
    <div className="tasks-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">WORKSPACE</span>
          <h1>Research Tasks</h1>
          <p>Assign work, manage deadlines and track research progress.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowForm(!showForm)}
          disabled={!selectedProject}
        >
          <Plus size={17} /> Create task
        </button>
      </div>

      {error && <div className="alert error">{error}</div>}
      {message && <div className="alert success">{message}</div>}

      <section className="content-card task-toolbar">
        <div>
          <label>Research project</label>
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
          >
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.title}
              </option>
            ))}
          </select>
        </div>

        <button className="secondary-button" onClick={loadTasks}>
          <RefreshCw size={15} /> Refresh
        </button>
      </section>

      {showForm && (
        <section className="content-card task-form-card">
          <div className="task-form-heading">
            <h2>Create a task</h2>
            <button onClick={() => setShowForm(false)}>
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <label>
                Task title
                <input
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  placeholder="Enter task title"
                  required
                />
              </label>

              <label>
                Priority
                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm({ ...form, priority: e.target.value })
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </label>
            </div>

            <label>
              Description
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe the task..."
                rows={3}
              />
            </label>

            <div className="form-grid">
              <label>
                Assign to
                <select
                  value={form.assignedTo[0] || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      assignedTo: e.target.value ? [e.target.value] : [],
                    })
                  }
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => {
                    const user = member.user || member;
                    return (
                      <option key={user._id} value={user._id}>
                        {user.name || user.email}
                      </option>
                    );
                  })}
                </select>
              </label>

              <label>
                Deadline
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) =>
                    setForm({ ...form, deadline: e.target.value })
                  }
                />
              </label>
            </div>

            <button className="primary-button" disabled={saving}>
              {saving ? "Creating..." : "Create task"}
            </button>
          </form>
        </section>
      )}

      <div className="task-stats">
        <div className="content-card">
          <span>Total tasks</span>
          <strong>{tasks.length}</strong>
        </div>
        <div className="content-card">
          <span>To do</span>
          <strong>{tasks.filter((t) => t.status === "todo").length}</strong>
        </div>
        <div className="content-card">
          <span>In progress</span>
          <strong>
            {tasks.filter((t) => t.status === "inProgress").length}
          </strong>
        </div>
        <div className="content-card">
          <span>Completed</span>
          <strong>
            {tasks.filter((t) => t.status === "completed").length}
          </strong>
        </div>
      </div>

      <section className="content-card task-list-card">
        <div className="task-list-heading">
          <div>
            <h2>All tasks</h2>
            <p>Tasks belonging to the selected research project</p>
          </div>

          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="todo">To do</option>
            <option value="inProgress">In progress</option>
            <option value="review">Review</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {loading ? (
          <p className="task-empty">Loading tasks...</p>
        ) : filteredTasks.length === 0 ? (
          <p className="task-empty">No tasks found for this project.</p>
        ) : (
          <div className="task-list">
            {filteredTasks.map((task) => (
              <div className="task-item" key={task._id}>
                <div className="task-item-main">
                  <div className="task-item-icon">
                    {getStatusIcon(task.status)}
                  </div>

                  <div className="task-item-info">
                    <h3>{task.title}</h3>
                    <p>{task.description || "No description provided."}</p>

                    <div className="task-meta">
                      <span className={`priority-${task.priority}`}>
                        {task.priority}
                      </span>
                      <span>
                        <CalendarDays size={13} />
                        {task.deadline
                          ? new Date(task.deadline).toLocaleDateString()
                          : "No deadline"}
                      </span>
                      <span>
                        Assigned: {getAssignedNames(task) || "Nobody"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="task-item-actions">
                  <select
                    value={task.status}
                    onChange={(e) => updateStatus(task, e.target.value)}
                  >
                    <option value="todo">To do</option>
                    <option value="inProgress">In progress</option>
                    <option value="review">Review</option>
                    <option value="completed">Completed</option>
                  </select>

                  <button
                    className="icon-action"
                    title="Comments"
                    onClick={() => setSelectedTask(task)}
                  >
                    <MessageSquare size={16} />
                  </button>

                  <button
                    className="icon-action delete-action"
                    title="Delete task"
                    onClick={() => deleteTask(task._id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {selectedTask && (
        <div className="task-modal-backdrop">
          <section className="content-card task-modal">
            <div className="task-form-heading">
              <div>
                <span className="eyebrow">TASK DISCUSSION</span>
                <h2>{selectedTask.title}</h2>
              </div>
              <button onClick={() => setSelectedTask(null)}>
                <X size={19} />
              </button>
            </div>

            <div className="task-comments">
              {(selectedTask.comments || []).length === 0 ? (
                <p>No comments yet. Start the discussion.</p>
              ) : (
                selectedTask.comments.map((item, index) => (
                  <div className="task-comment" key={item._id || index}>
                    <strong>
                      {item.author?.name || "Researcher"}
                    </strong>
                    <p>{item.message}</p>
                    <small>
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleString()
                        : ""}
                    </small>
                  </div>
                ))
              )}
            </div>

            <form className="task-comment-form" onSubmit={addComment}>
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a comment..."
              />
              <button className="primary-button">Send</button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default Tasks;