import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  Clock3,
  ExternalLink,
  Inbox,
  Sparkles
} from "lucide-react";
import { api, patch } from "../services/api";

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);

  async function load() {
    try {
      const data = await api("/admin/notifications?limit=100");
      setItems(data.notifications || []);
      setError("");
    } catch (err) {
      setError(err.message || "Customer alerts could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function markRead(id) {
    try {
      await patch(`/admin/notifications/${id}/read`, {});

      setItems(current =>
        current.map(item =>
          item.id === id ? { ...item, is_read: 1 } : item
        )
      );
    } catch (err) {
      setError(err.message || "This alert could not be updated.");
    }
  }

  async function markAllRead() {
    setWorking(true);

    try {
      await patch("/admin/notifications/read-all", {});

      setItems(current =>
        current.map(item => ({ ...item, is_read: 1 }))
      );
    } catch (err) {
      setError(err.message || "Alerts could not be updated.");
    } finally {
      setWorking(false);
    }
  }

  const unread = items.filter(item => !item.is_read).length;

  return (
    <div className="cafe-inner-page admin-alerts-page">
      <div className="page-heading cafe-inner-heading">
        <div>
          <div className="form-eyebrow">
            BREW & BLOOM · TEAM UPDATES
          </div>

          <h1>Customer alerts</h1>

          <p>
            New customer messages and updates that may need
            your attention.
          </p>
        </div>

        <button
          className="secondary-button"
          onClick={markAllRead}
          disabled={!unread || working}
        >
          <CheckCheck size={15} />
          {working ? "Updating…" : "Mark all as read"}
        </button>
      </div>

      <div className="alerts-summary-strip">
        <span className="alerts-summary-icon">
          <Bell size={18} />
        </span>

        <div>
          <b>
            {unread
              ? `${unread} unread ${unread === 1 ? "alert" : "alerts"}`
              : "You're all caught up"}
          </b>

          <small>
            {items.length} total updates in your inbox
          </small>
        </div>

        <span className="alerts-summary-sparkle">
          <Sparkles size={19} />
        </span>
      </div>

      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <div className="page-loading">
          Gathering your customer updates…
        </div>
      ) : items.length === 0 ? (
        <div className="content-card empty-state">
          <Inbox size={30} />
          <b>No customer alerts yet</b>
          <p>When a customer replies, you'll see the update here.</p>
        </div>
      ) : (
        <div className="notification-list cafe-notification-list">
          {items.map(item => (
            <article
              className={`notification-item ${
                item.is_read ? "is-read" : "is-unread"
              }`}
              key={item.id}
            >
              <div className="notification-icon">
                <Bell size={17} />
              </div>

              <div className="notification-body">
                <div className="notification-heading">
                  <b>
                    {item.is_read
                      ? "Customer update"
                      : "New customer reply"}{" "}
                    · Ticket #{item.ticket_id}
                  </b>

                  <span
                    className={`badge badge-${(
                      item.priority || "Medium"
                    ).toLowerCase()}`}
                  >
                    {item.priority || "Medium"} attention
                  </span>
                </div>

                <strong>{item.subject}</strong>

                <small>
                  {item.customer_email} ·{" "}
                  {new Date(item.created_at).toLocaleString()}
                </small>

                <p>“{item.reply_snippet}”</p>

                <div className="notification-meta">
                  <span>
                    <Clock3 size={13} />
                    {item.synthesis_status === "Completed"
                      ? "Priority suggestion updated"
                      : item.synthesis_status === "Failed"
                      ? "AI review needs attention"
                      : "Review in progress"}
                  </span>

                  <Link
                    to={`/tickets/${item.ticket_id}`}
                    onClick={() => !item.is_read && markRead(item.id)}
                  >
                    Open conversation <ExternalLink size={13} />
                  </Link>

                  {!item.is_read && (
                    <button onClick={() => markRead(item.id)}>
                      Mark as read
                    </button>
                  )}
                </div>
              </div>

              {!item.is_read && (
                <span className="unread-dot" aria-label="Unread" />
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}