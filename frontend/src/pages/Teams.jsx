
import { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Mail,
  Trash2,
  RefreshCw,
  Crown,
  ShieldCheck,
  Clock,
  XCircle,
} from "lucide-react";
import { apiRequest } from "../services/api";

const Teams = () => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [members, setMembers] = useState([]);
  const [owner, setOwner] = useState(null);
  const [invitations, setInvitations] = useState([]);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState("researcher");

  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [cancelling, setCancelling] = useState("");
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

  const loadMembers = async () => {
    if (!selectedProject) {
      setMembers([]);
      setOwner(null);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(
        `/teams/${selectedProject}/members`
      );

      setOwner(data.owner || null);
      setMembers(data.members || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load pending invitations
  const loadInvitations = async () => {
    if (!selectedProject) {
      setInvitations([]);
      return;
    }

    try {
      const data = await apiRequest(
        `/teams/${selectedProject}/invitations`
      );

      setInvitations(data.invitations || []);
    } catch (err) {
      setInvitations([]);
      setError(err.message);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      loadMembers();
      loadInvitations();
    } else {
      setMembers([]);
      setOwner(null);
      setInvitations([]);
    }
  }, [selectedProject]);

  const handleInvite = async (e) => {
    e.preventDefault();

    try {
      setSending(true);
      setError("");
      setMessage("");

      const data = await apiRequest(
        `/teams/${selectedProject}/invite`,
        {
          method: "POST",
          body: JSON.stringify({ email, role }),
        }
      );

      setMessage(
        `${data.message || "Invitation created."} Invitation token: ${
          data.invitationToken || "Check the server response"
        }`
      );

      setEmail("");
      await loadInvitations();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  // Cancel pending invitation
  const handleCancelInvitation = async (invitation) => {
    if (
      !window.confirm(
        `Cancel the invitation sent to ${invitation.email}?`
      )
    ) {
      return;
    }

    try {
      setCancelling(invitation._id);
      setError("");
      setMessage("");

      const data = await apiRequest(
        `/teams/${selectedProject}/invitations/${invitation._id}`,
        {
          method: "DELETE",
        }
      );

      setMessage(data.message || "Invitation cancelled successfully.");
      await loadInvitations();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancelling("");
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      setError("");
      setMessage("");

      await apiRequest(
        `/teams/${selectedProject}/members/${userId}/role`,
        {
          method: "PUT",
          body: JSON.stringify({ role: newRole }),
        }
      );

      setMessage("Member role updated.");
      await loadMembers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemove = async (member) => {
    const user = member.user || member;
    const userId = user._id;

    if (!userId) return;

    if (!window.confirm(`Remove ${user.name || "this member"}?`)) {
      return;
    }

    try {
      setError("");
      setMessage("");

      await apiRequest(
        `/teams/${selectedProject}/members/${userId}`,
        { method: "DELETE" }
      );

      setMessage("Member removed from the project.");
      await loadMembers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRefresh = async () => {
    await Promise.all([loadMembers(), loadInvitations()]);
  };

  const getMemberUser = (member) => member.user || member;

  return (
    <div>
      <div className="page-heading">
        <div>
          <span className="eyebrow">COLLABORATION</span>
          <h1>Research Teams</h1>
          <p>Manage researchers working on your projects.</p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {message && <div className="alert success">{message}</div>}

      <section className="content-card team-project-select">
        <label>
          Select research project
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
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

      {!selectedProject ? (
        <section className="content-card empty-state">
          <Users size={32} />
          <h3>No project available</h3>
          <p>Create a research project before managing its team.</p>
        </section>
      ) : (
        <>
          <div className="team-summary">
            <div className="team-summary-icon">
              <Users size={22} />
            </div>

            <div>
              <strong>{members.length + (owner ? 1 : 0)} members</strong>
              <span>In this research project</span>
            </div>

            <button
              className="icon-action"
              onClick={handleRefresh}
              disabled={loading}
              title="Refresh team"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          <div className="team-grid">
            <section className="content-card invite-card">
              <div className="card-heading">
                <div>
                  <h2>Invite a researcher</h2>
                  <p>Invite an existing ResearchHub user.</p>
                </div>

                <div className="stat-icon purple">
                  <UserPlus size={19} />
                </div>
              </div>

              <form onSubmit={handleInvite}>
                <label className="team-label">
                  Email address
                  <div className="team-input">
                    <Mail size={17} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="researcher@example.com"
                      required
                    />
                  </div>
                </label>

                <label className="team-label">
                  Team role
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="researcher">Researcher</option>
                    <option value="teamLeader">Team Leader</option>
                  </select>
                </label>

                <button
                  className="primary-button invite-submit"
                  disabled={sending || !selectedProject}
                >
                  <UserPlus size={16} />
                  {sending ? "Sending..." : "Create invitation"}
                </button>
              </form>

              <p className="team-note">
                The invitation token is returned by the backend.
                Share it with the invited researcher so they can accept.
              </p>
            </section>

            <section className="content-card members-card">
              <div className="card-heading">
                <div>
                  <h2>Team members</h2>
                  <p>People collaborating on this project.</p>
                </div>
                <Users size={19} />
              </div>

              {loading ? (
                <p className="empty-message">Loading team members...</p>
              ) : (
                <div className="team-member-list">
                  {owner && (
                    <div className="team-member">
                      <div className="member-avatar">
                        {(owner.name || "O").charAt(0).toUpperCase()}
                      </div>

                      <div className="member-info">
                        <strong>{owner.name || "Project owner"}</strong>
                        <span>{owner.email || "Owner"}</span>
                      </div>

                      <span className="owner-badge">
                        <Crown size={13} /> Owner
                      </span>
                    </div>
                  )}

                  {members.map((member) => {
                    const user = getMemberUser(member);
                    const userId = user._id;
                    const memberRole = member.role || "researcher";

                    return (
                      <div className="team-member" key={userId}>
                        <div className="member-avatar">
                          {(user.name || "R").charAt(0).toUpperCase()}
                        </div>

                        <div className="member-info">
                          <strong>{user.name || "Researcher"}</strong>
                          <span>{user.email || "No email available"}</span>
                        </div>

                        <select
                          className="member-role-select"
                          value={memberRole}
                          onChange={(e) =>
                            handleRoleChange(userId, e.target.value)
                          }
                        >
                          <option value="researcher">Researcher</option>
                          <option value="teamLeader">Team Leader</option>
                        </select>

                        <button
                          className="icon-action delete-action"
                          title="Remove member"
                          onClick={() => handleRemove(member)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}

                  {!owner && members.length === 0 && (
                    <div className="empty-state">
                      <ShieldCheck size={28} />
                      <h3>No team members yet</h3>
                      <p>Invite researchers to start collaborating.</p>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Pending invitations */}
          <section className="content-card pending-invitations-card">
            <div className="card-heading">
              <div>
                <h2>Pending Invitations</h2>
                <p>Invitations waiting for a response.</p>
              </div>
              <Clock size={20} />
            </div>

            {invitations.length === 0 ? (
              <div className="empty-message">
                No pending invitations for this project.
              </div>
            ) : (
              <div className="pending-invitation-list">
                {invitations.map((invitation) => (
                  <div
                    className="pending-invitation"
                    key={invitation._id}
                  >
                    <div className="member-avatar">
                      {(invitation.email || "R")
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div className="member-info">
                      <strong>{invitation.email}</strong>
                      <span>
                        Role: {invitation.role || "Researcher"}
                      </span>
                      <span>
                        Expires:{" "}
                        {invitation.expiresAt
                          ? new Date(
                              invitation.expiresAt
                            ).toLocaleDateString()
                          : "Not available"}
                      </span>
                    </div>

                    <span className="pending-badge">
                      Pending
                    </span>

                    <button
                      className="cancel-invitation-button"
                      disabled={cancelling === invitation._id}
                      onClick={() =>
                        handleCancelInvitation(invitation)
                      }
                    >
                      <XCircle size={16} />
                      {cancelling === invitation._id
                        ? "Cancelling..."
                        : "Cancel"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default Teams;
