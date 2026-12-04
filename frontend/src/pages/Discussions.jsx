
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import { MessageCircle, Send, Heart, Trash2, Reply } from "lucide-react";

function Discussions() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [discussions, setDiscussions] = useState([]);
  const [message, setMessage] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      loadDiscussions();
    }
  }, [selectedProject]);

  const loadProjects = async () => {
    try {
      const data = await apiRequest("/projects");
      const list = data.projects || [];

      setProjects(list);

      if (list.length > 0) {
        setSelectedProject(list[0]._id);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const loadDiscussions = async () => {
    try {
      setLoading(true);
      const data = await apiRequest(
        `/discussions/project/${selectedProject}`
      );
      setDiscussions(data.discussions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const postMessage = async (text, parentDiscussion = null) => {
    if (!text.trim()) return;

    try {
      await apiRequest(`/discussions/project/${selectedProject}`, {
        method: "POST",
        body: JSON.stringify({
          message: text,
          parentDiscussion,
        }),
      });

      setMessage("");
      setReplyText("");
      setReplyingTo(null);
      loadDiscussions();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteMessage = async (id) => {
    if (!window.confirm("Delete this discussion?")) return;

    try {
      await apiRequest(`/discussions/${id}`, {
        method: "DELETE",
      });
      loadDiscussions();
    } catch (err) {
      setError(err.message);
    }
  };

  const likeMessage = async (id) => {
    try {
      await apiRequest(`/discussions/${id}/like`, {
        method: "POST",
      });
      loadDiscussions();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="discussions-page">
      <div className="discussions-header">
        <div>
          <h1>Project Discussions</h1>
          <p>Share ideas and discuss research with your team.</p>
        </div>
        <MessageCircle size={28} />
      </div>

      {error && <p className="discussion-error">{error}</p>}

      <div className="discussion-project-select">
        <label>Select Project</label>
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

      <div className="discussion-compose">
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share your research ideas or updates..."
        />
        <button onClick={() => postMessage(message)}>
          <Send size={16} /> Post Discussion
        </button>
      </div>

      <div className="discussion-list">
        {loading ? (
          <p>Loading discussions...</p>
        ) : discussions.length === 0 ? (
          <p className="discussion-empty">
            No discussions yet. Start the conversation!
          </p>
        ) : (
          discussions.map((item) => (
            <div className="discussion-card" key={item._id}>
              <div className="discussion-author">
                <strong>{item.author?.name || item.author?.email || "Researcher"}</strong>
                <span>
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </div>

              <p>{item.message}</p>

              <div className="discussion-actions">
                <button onClick={() => likeMessage(item._id)}>
                  <Heart size={16} /> {item.likes?.length || 0}
                </button>

                <button
                  onClick={() =>
                    setReplyingTo(
                      replyingTo === item._id ? null : item._id
                    )
                  }
                >
                  <Reply size={16} /> Reply
                </button>

                <button onClick={() => deleteMessage(item._id)}>
                  <Trash2 size={16} /> Delete
                </button>
              </div>

              {replyingTo === item._id && (
                <div className="discussion-reply">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply..."
                  />
                  <button
                    onClick={() => postMessage(replyText, item._id)}
                  >
                    Send Reply
                  </button>
                </div>
              )}

              {(item.replies || []).map((reply) => (
                <div className="discussion-reply-card" key={reply._id}>
                  <strong>
                    {reply.author?.name || reply.author?.email || "Researcher"}
                  </strong>
                  <p>{reply.message}</p>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Discussions;
