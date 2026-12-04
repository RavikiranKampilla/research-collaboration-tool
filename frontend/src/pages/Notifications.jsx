
import { useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  Trash2,
  ClipboardList,
  Users,
  MessageCircle,
  Clock,
  BellRing,
  Check,
  X,
} from "lucide-react";
import { apiRequest } from "../services/api";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/notifications");

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  // Mark one notification as read
  const markAsRead = async (id) => {
    try {
      await apiRequest(`/notifications/${id}/read`, {
        method: "PUT",
      });

      await loadNotifications();
    } catch (err) {
      setError(err.message);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await apiRequest("/notifications/read-all", {
        method: "PUT",
      });

      await loadNotifications();
    } catch (err) {
      setError(err.message);
    }
  };

  // Delete a notification
  const deleteNotification = async (id) => {
    try {
      await apiRequest(`/notifications/${id}`, {
        method: "DELETE",
      });

      await loadNotifications();
    } catch (err) {
      setError(err.message);
    }
  };

  // Accept a team invitation
  const acceptInvitation = async (item) => {
    const invitationId = item.invitation?._id;

    if (!invitationId) {
      setError("Invitation details are not available.");
      return;
    }

    try {
      setActionLoading(invitationId);
      setError("");

      const data = await apiRequest(
        `/teams/invitations/${invitationId}/accept`,
        {
          method: "POST",
        }
      );

      await loadNotifications();

      alert(data.message || "Invitation accepted successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading("");
    }
  };

  // Reject a team invitation
  const rejectInvitation = async (item) => {
    const invitationId = item.invitation?._id;

    if (!invitationId) {
      setError("Invitation details are not available.");
      return;
    }

    if (!window.confirm("Are you sure you want to reject this invitation?")) {
      return;
    }

    try {
      setActionLoading(invitationId);
      setError("");

      const data = await apiRequest(
        `/teams/invitations/${invitationId}/reject`,
        {
          method: "POST",
        }
      );

      await loadNotifications();

      alert(data.message || "Invitation rejected successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading("");
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case "team_invitation":
        return <Users size={19} />;

      case "task_assigned":
        return <ClipboardList size={19} />;

      case "discussion":
      case "reply":
        return <MessageCircle size={19} />;

      case "deadline":
        return <Clock size={19} />;

      default:
        return <Bell size={19} />;
    }
  };

  const isPendingInvitation = (item) => {
    return (
      item.type === "team_invitation" &&
      item.invitation &&
      item.invitation.status === "pending" &&
      new Date(item.invitation.expiresAt) > new Date()
    );
  };

  const getInvitationStatus = (item) => {
    if (!item.invitation) {
      return "Invitation details unavailable";
    }

    return item.invitation.status;
  };

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <div>
          <h1>Notifications</h1>
          <p>Stay updated with your research activities.</p>
        </div>

        <div className="notification-count">
          <BellRing size={18} />
          <span>{unreadCount} unread</span>
        </div>
      </div>

      {error && (
        <p className="notification-error">{error}</p>
      )}

      <div className="notifications-toolbar">
        <h3>Recent Notifications</h3>

        {unreadCount > 0 && (
          <button onClick={markAllAsRead}>
            <CheckCheck size={16} />
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <p className="notification-empty">
          Loading notifications...
        </p>
      ) : notifications.length === 0 ? (
        <div className="notification-empty">
          <Bell size={32} />
          <h3>No notifications yet</h3>
          <p>You're all caught up!</p>
        </div>
      ) : (
        <div className="notification-list">
          {notifications.map((item) => {
            const pendingInvitation = isPendingInvitation(item);
            const invitationId = item.invitation?._id;
            const isProcessing =
              actionLoading === invitationId && !!invitationId;

            return (
              <div
                className={`notification-card ${
                  item.isRead ? "read" : "unread"
                }`}
                key={item._id}
              >
                <div className="notification-icon">
                  {getIcon(item.type)}
                </div>

                <div className="notification-content">
                  <div className="notification-title">
                    <strong>{item.title}</strong>

                    {!item.isRead && (
                      <span className="unread-dot" />
                    )}
                  </div>

                  <p>{item.message}</p>

                  {item.type === "team_invitation" && (
                    <p className="invitation-status">
                      Status: {getInvitationStatus(item)}
                    </p>
                  )}

                  <span className="notification-time">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>

                  {pendingInvitation && (
                    <div className="invitation-actions">
                      <button
                        onClick={() => acceptInvitation(item)}
                        disabled={isProcessing}
                      >
                        <Check size={16} />
                        {isProcessing ? "Processing..." : "Accept"}
                      </button>

                      <button
                        onClick={() => rejectInvitation(item)}
                        disabled={isProcessing}
                      >
                        <X size={16} />
                        Reject
                      </button>
                    </div>
                  )}
                </div>

                <div className="notification-actions">
                  {!item.isRead && (
                    <button
                      title="Mark as read"
                      onClick={() => markAsRead(item._id)}
                    >
                      <CheckCheck size={17} />
                    </button>
                  )}

                  <button
                    title="Delete notification"
                    onClick={() => deleteNotification(item._id)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Notifications;
