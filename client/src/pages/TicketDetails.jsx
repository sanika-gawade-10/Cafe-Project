
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, post, patch } from "../services/api";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Coffee,
  ShieldAlert,
  Sparkles,
  Trash2
} from "lucide-react";

function formatDateTime(value) {
  if (!value) return "—";

  let dateValue = String(value);
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(dateValue);

  if (!hasTimezone) {
    dateValue = dateValue.replace(" ", "T") + "Z";
  }

  const date = new Date(dateValue);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
}

function formatCost(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "Unavailable";
  }

  return `$${Number(value).toFixed(8)}`;
}

export default function TicketDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [ticket, setTicket] = useState(null);
  const [message, setMessage] = useState("");
  const [internal, setInternal] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retrying, setRetrying] = useState(false);

  const [editingReplyId, setEditingReplyId] = useState(null);
  const [editedMessage, setEditedMessage] = useState("");
  const [savingReplyId, setSavingReplyId] = useState(null);
  const [deletingReplyId, setDeletingReplyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [moderatingReplyId, setModeratingReplyId] = useState(null);
  const [moderationReason, setModerationReason] = useState("");
  const [moderating, setModerating] = useState(false);

  async function load() {
    try {
      const data = await api(`/tickets/${id}`);
      setTicket(data.ticket);
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  useEffect(() => {
    if (!isAdmin) return undefined;

    if (
      !ticket ||
      !["Pending", "Processing"].includes(ticket.synthesis_status)
    ) {
      return undefined;
    }

    const timer = setInterval(load, 2500);
    return () => clearInterval(timer);
  }, [id, isAdmin, ticket?.synthesis_status]);

  async function reply(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    try {
      await post(`/tickets/${id}/replies`, {
        message,
        isInternal: internal
      });

      setMessage("");
      setInternal(false);
      setNotice("Your message has been sent.");
      await load();
    } catch (replyError) {
      setError(replyError.message);
    }
  }

  function startEditing(replyItem) {
    setEditingReplyId(replyItem.id);
    setEditedMessage(replyItem.message);
    setError("");
    setNotice("");
  }

  function cancelEditing() {
    setEditingReplyId(null);
    setEditedMessage("");
  }

  async function saveEditedMessage(replyId) {
    if (!editedMessage.trim()) {
      setError("Message cannot be empty.");
      return;
    }

    setSavingReplyId(replyId);
    setError("");
    setNotice("");

    try {
      const result = await patch(
        `/tickets/${id}/replies/${replyId}`,
        { message: editedMessage }
      );

      setNotice(result.message || "Message updated.");
      cancelEditing();
      await load();
    } catch (saveError) {
      setError(saveError.message);
      await load();
    } finally {
      setSavingReplyId(null);
    }
  }

  async function deleteOwnMessage(replyId) {
    setConfirmDeleteId(null);
    setDeletingReplyId(replyId);
    setError("");
    setNotice("");

    try {
      const result = await api(
        `/tickets/${id}/replies/${replyId}`,
        { method: "DELETE" }
      );

      setNotice(result.message || "Message deleted.");
      await load();
    } catch (deleteError) {
      setError(deleteError.message);
      await load();
    } finally {
      setDeletingReplyId(null);
    }
  }

  async function removeAbusiveMessage(replyId) {
    if (!moderationReason.trim()) {
      setError("Please provide a reason for removing this message.");
      return;
    }

    setModerating(true);
    setError("");
    setNotice("");

    try {
      const result = await post(
        `/tickets/${id}/replies/${replyId}/moderate`,
        { reason: moderationReason.trim() }
      );

      setNotice(result.message || "Message removed.");
      setModeratingReplyId(null);
      setModerationReason("");
      await load();
    } catch (moderationError) {
      setError(moderationError.message);
      await load();
    } finally {
      setModerating(false);
    }
  }

  async function update(fields) {
    setError("");

    try {
      await patch(`/admin/tickets/${id}`, fields);
      await load();
      setNotice("Ticket details updated.");
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  async function retryAI() {
    setError("");
    setNotice("");
    setRetrying(true);

    try {
      const data = await post(`/admin/tickets/${id}/retry-ai`, {});
      setNotice(data.message || "AI review started.");
      await load();
    } catch (retryError) {
      setError(retryError.message);
      await load();
    } finally {
      setRetrying(false);
    }
  }

  if (!ticket) {
    return (
      <div className="page-loading">
        {error || "Loading conversation…"}
      </div>
    );
  }

  return (
    <div className="cafe-dashboard-theme ticket-detail-page">
      <Link
        className="back-link cafe-back-link"
        to={isAdmin ? "/admin/tickets" : "/customer/tickets"}
      >
        <ArrowLeft size={14} />
        Back to conversations
      </Link>

      <div className="page-heading">
        <div>
          <div className="form-eyebrow">
            CONVERSATION #{ticket.id} · {ticket.product_area}
          </div>

          <h1>{ticket.subject}</h1>
          <p>{ticket.customer_email}</p>
        </div>

        <div className="badge-group">
          <StatusBadge value={ticket.status} />
          {isAdmin && <StatusBadge value={ticket.priority} />}
        </div>
      </div>

      {isAdmin && (
        <>
          <section className="content-card admin-controls">
            <div>
              <label>Conversation status</label>
              <select
                value={ticket.status}
                onChange={event =>
                  update({ status: event.target.value })
                }
              >
                <option>Open</option>
                <option>Closed</option>
              </select>
            </div>

            <div>
              <label>Priority level</label>
              <select
                value={ticket.priority}
                onChange={event =>
                  update({
                    priority: event.target.value,
                    prioritySource: "Admin"
                  })
                }
              >
                {["Low", "Medium", "High", "Urgent"].map(value => (
                  <option key={value}>{value}</option>
                ))}
              </select>

              <p className="field-hint">
                {ticket.priority_source === "Admin"
                  ? "Set manually by your team."
                  : "Currently following the AI suggestion."}
              </p>

              {ticket.ai_priority &&
                ticket.priority_source === "Admin" && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      update({
                        priority: ticket.ai_priority,
                        prioritySource: "AI"
                      })
                    }
                  >
                    Use AI suggestion ({ticket.ai_priority})
                  </button>
                )}
            </div>

            <div>
              <label>AI review</label>

              <p className="field-hint">
                {ticket.synthesis_status === "Completed"
                  ? "Review completed"
                  : ticket.synthesis_status === "Failed"
                  ? "Review needs another try"
                  : ticket.synthesis_status === "Processing"
                  ? "Review in progress"
                  : "Waiting for review"}
              </p>

              {ticket.synthesis_status === "Failed" && (
                <button
                  className="secondary-button"
                  onClick={retryAI}
                  disabled={retrying}
                >
                  {retrying ? "Trying again…" : "Try review again"}
                </button>
              )}
            </div>
          </section>

          <div className="ticket-meta-strip">
            <div>
              <span>Email address check</span>
              <b className={`domain-flag domain-${(
                ticket.domain_flag || "unknown"
              ).toLowerCase()}`}>
                {ticket.domain_flag || "Unknown"}
              </b>
            </div>

            <div>
              <span>Priority selected by</span>
              <b>
                {ticket.priority_source === "Admin"
                  ? "Support team"
                  : "AI suggestion"}
              </b>
            </div>

            <div>
              <span>Last activity</span>
              <b>{formatDateTime(ticket.last_activity)}</b>
            </div>
          </div>

          <section className="content-card ai-usage-card">
            <div className="ai-label">
              AI ASSISTANCE · COST OVERVIEW
            </div>

            <h3 className="ai-usage-heading">
              How AI has helped with this conversation
            </h3>

            <div className="ai-usage-grid">
              <div>
                <span>Times AI reviewed this conversation</span>
                <b>{Number(ticket.synthesis_count || 0)}</b>
              </div>

              <div>
                <span>Cost of the latest review</span>
                <b>{formatCost(ticket.synthesis_cost)}</b>
              </div>

              <div>
                <span>Total estimated AI spend</span>
                <b>{formatCost(ticket.total_synthesis_cost)}</b>
              </div>
            </div>

            <p className="ai-usage-note">
              These are estimated service costs for AI summaries
              and priority suggestions. They are not charges to
              the customer.
            </p>
          </section>

          {ticket.ai_summary && (
            <section className="ai-card">
              <div className="ai-label">
                <Sparkles size={14} />
                AI-GENERATED SUMMARY · SUGGESTED PRIORITY:{" "}
                {ticket.ai_priority || "Not available"}
              </div>
              <p>{ticket.ai_summary}</p>
            </section>
          )}

          {!ticket.ai_summary &&
            ticket.synthesis_status === "Failed" && (
              <section className="content-card ai-empty-card">
                <b>The AI review could not be completed.</b>
                <p>
                  You can try the review again. The conversation
                  itself is safely saved.
                </p>
              </section>
            )}

          {!ticket.ai_summary &&
            ticket.synthesis_status !== "Failed" && (
              <section className="content-card ai-empty-card">
                <b>The AI review is being prepared.</b>
              </section>
            )}
        </>
      )}

      {error && <div className="form-error">{error}</div>}
      {notice && <div className="success-message">{notice}</div>}

      <section className="conversation">
        {ticket.replies.map(replyItem => {
          const deleted = Boolean(replyItem.is_deleted);
          const editing = editingReplyId === replyItem.id;

          return (
            <article
              className={`message ${
                replyItem.is_internal
                  ? "internal"
                  : replyItem.sender_type.toLowerCase()
              }`}
              key={replyItem.id}
            >
              <div className="message-meta">
                <b>
                  {replyItem.is_internal
                    ? "Private team note"
                    : replyItem.sender_type}
                </b>

                <span>{formatDateTime(replyItem.created_at)}</span>
              </div>

              {deleted ? (
                <>
                  <p className="deleted-message-text">
                    This message was removed.
                  </p>

                  {isAdmin && replyItem.moderation_reason && (
                    <div className="moderation-record">
                      <b>Reason recorded by the support team</b>
                      <p>{replyItem.moderation_reason}</p>
                      <small>
                        This record is visible only to administrators.
                      </small>
                    </div>
                  )}
                </>
              ) : editing ? (
                <div className="message-edit-area">
                  <textarea
                    rows="4"
                    value={editedMessage}
                    onChange={event =>
                      setEditedMessage(event.target.value)
                    }
                    maxLength={10000}
                  />

                  <div className="message-action-row">
                    <button
                      className="primary-button"
                      type="button"
                      disabled={savingReplyId !== null}
                      onClick={() => saveEditedMessage(replyItem.id)}
                    >
                      {savingReplyId === replyItem.id
                        ? "Saving…"
                        : "Save changes"}
                    </button>

                    <button
                      className="secondary-button"
                      type="button"
                      onClick={cancelEditing}
                      disabled={savingReplyId !== null}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p>{replyItem.message}</p>

                  {replyItem.edited_at && (
                    <span className="message-edited-label">
                      Edited
                    </span>
                  )}
                </>
              )}

              {!deleted && !editing && replyItem.can_manage && (
                <div
                  className="message-action-row"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    marginTop: "10px"
                  }}
                >
                  <button
                    className="secondary-button"
                    type="button"
                    style={{
                      width: "90px",
                      minWidth: "90px",
                      height: "36px",
                      padding: "0 10px",
                      margin: 0,
                      boxSizing: "border-box",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flex: "0 0 90px"
                    }}
                    onClick={() => startEditing(replyItem)}
                    disabled={
                      savingReplyId !== null ||
                      deletingReplyId !== null
                    }
                  >
                    Edit
                  </button>

                  <button
                    className="delete-message-button"
                    type="button"
                    style={{
                      width: "90px",
                      minWidth: "90px",
                      height: "36px",
                      padding: "0 10px",
                      margin: 0,
                      boxSizing: "border-box",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "5px",
                      flex: "0 0 90px"
                    }}
                    onClick={() => setConfirmDeleteId(replyItem.id)}
                    disabled={
                      deletingReplyId !== null ||
                      savingReplyId !== null
                    }
                  >
                    <Trash2 size={13} />
                    {deletingReplyId === replyItem.id
                      ? "Deleting…"
                      : "Delete"}
                  </button>
                </div>
              )}

              {!deleted && isAdmin && replyItem.can_moderate && (
                <div className="moderation-actions">
                  {moderatingReplyId === replyItem.id ? (
                    <>
                      <label>
                        Reason for removing this message
                      </label>

                      <textarea
                        rows="3"
                        maxLength={500}
                        value={moderationReason}
                        onChange={event =>
                          setModerationReason(event.target.value)
                        }
                        placeholder="Explain why this message needs to be removed…"
                      />

                      <div className="message-action-row">
                        <button
                          type="button"
                          className="danger-button"
                          onClick={() =>
                            removeAbusiveMessage(replyItem.id)
                          }
                          disabled={
                            moderating || !moderationReason.trim()
                          }
                        >
                          {moderating
                            ? "Removing…"
                            : "Confirm removal"}
                        </button>

                        <button
                          type="button"
                          className="secondary-button"
                          disabled={moderating}
                          onClick={() => {
                            setModeratingReplyId(null);
                            setModerationReason("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="delete-message-button"
                      onClick={() => {
                        setModeratingReplyId(replyItem.id);
                        setModerationReason("");
                        setError("");
                      }}
                    >
                      <ShieldAlert size={14} />
                      Remove as abusive
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </section>

      <form className="content-card reply-form" onSubmit={reply}>
        <label>
          {isAdmin ? "Write a reply" : "Add a reply"}
        </label>

        <textarea
          rows="4"
          value={message}
          onChange={event => setMessage(event.target.value)}
          placeholder="Write your message…"
          maxLength={10000}
          required
        />

        {isAdmin && (
          <label className="terms-check">
            <input
              type="checkbox"
              checked={internal}
              onChange={event => setInternal(event.target.checked)}
            />
            Add as private internal note
          </label>
        )}

        <button
          className="primary-button"
          disabled={!message.trim()}
        >
          Send message
        </button>
      </form>

      {confirmDeleteId !== null && (
        <div
          className="dialog-backdrop"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setConfirmDeleteId(null);
            }
          }}
        >
          <section
            className="confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
          >
            <span className="confirm-dialog-mark">!</span>

            <h2 id="delete-dialog-title">
              Delete this message?
            </h2>

            <p>
              The message will be replaced with a note saying
              it was deleted. This action cannot be undone.
            </p>

            <div>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setConfirmDeleteId(null)}
              >
                Keep message
              </button>

              <button
                type="button"
                className="danger-button"
                disabled={deletingReplyId !== null}
                onClick={() => deleteOwnMessage(confirmDeleteId)}
              >
                {deletingReplyId !== null
                  ? "Deleting…"
                  : "Yes, delete message"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
