import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { post } from "../services/api";
import {
  ArrowLeft,
  Coffee,
  MessageCircle,
  ShieldCheck
} from "lucide-react";

export default function CreateTicket() {
  const [form, setForm] = useState({
    subject: "",
    productArea: "Billing",
    message: ""
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  function change(event) {
    setForm(current => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const data = await post("/tickets", form);
      navigate(`/tickets/${data.ticket.id}`);
    } catch (err) {
      setError(
        err.message || "Your message could not be sent. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cafe-inner-page create-ticket-page">
      <Link className="back-link cafe-back-link" to="/customer">
        <ArrowLeft size={14} />
        Back to your space
      </Link>

      <div className="create-ticket-intro">
        <span className="create-ticket-icon">
          <MessageCircle size={23} />
        </span>

        <div>
          <div className="form-eyebrow">WE'RE HERE TO HELP</div>
          <h1>Let's talk.</h1>
          <p>
            Tell us a little about what you need. A member
            of our team will take it from here.
          </p>
        </div>
      </div>

      <form
        className="content-card ticket-form cafe-ticket-form"
        onSubmit={submit}
      >
        <div className="cafe-form-section-heading">
          <Coffee size={17} />
          <div>
            <b>Tell us about your request</b>
            <small>Fields marked with * are required.</small>
          </div>
        </div>

        <label htmlFor="ticket-subject">
          What can we help you with? *
        </label>

        <input
          id="ticket-subject"
          name="subject"
          value={form.subject}
          onChange={change}
          placeholder="A short title for your request"
          maxLength={160}
          required
        />

        <label htmlFor="ticket-area">Choose a topic *</label>

        <select
          id="ticket-area"
          name="productArea"
          value={form.productArea}
          onChange={change}
        >
          <option>Billing</option>
          <option>Bug</option>
          <option>Feature Request</option>
          <option>Account</option>
        </select>

        <label htmlFor="ticket-message">Your message *</label>

        <textarea
          id="ticket-message"
          name="message"
          value={form.message}
          onChange={change}
          rows={7}
          maxLength={10000}
          placeholder="Share the details. The more context you provide, the easier it is for us to help…"
          required
        />

        <div className="cafe-message-count">
          {form.message.length.toLocaleString()} / 10,000 characters
        </div>

        <div className="cafe-privacy-hint">
          <ShieldCheck size={16} />
          <span>
            Please keep passwords, one-time codes and full
            payment-card details out of your message.
          </span>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="form-actions">
          <Link className="secondary-button" to="/customer">
            Cancel
          </Link>

          <button
            className="primary-button"
            disabled={
              busy ||
              !form.subject.trim() ||
              !form.message.trim()
            }
          >
            {busy ? "Sending your message…" : "Send to our team"}
          </button>
        </div>
      </form>
    </div>
  );
}