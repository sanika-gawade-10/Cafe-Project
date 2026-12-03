import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Coffee,
  Plus,
  Ticket,
  UtensilsCrossed
} from "lucide-react";
import { api } from "../services/api";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

function formatDate(value) {
  if (!value) return "Recently updated";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently updated";
  return date.toLocaleString();
}

export default function CustomerDashboard() {
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    let active = true;

    api("/tickets")
      .then((data) => {
        if (active) setTickets(Array.isArray(data.tickets) ? data.tickets : []);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load your tickets.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const open = tickets.filter((ticket) => ticket.status === "Open").length;
  const closed = tickets.filter((ticket) => ticket.status === "Closed").length;
  const firstName = user?.firstName || "there";

  return (
    <div className="cafe-dashboard-theme cafe-customer-dashboard">
      <section className="cafe-dashboard-welcome">
        <div>
          <span className="cafe-dashboard-eyebrow"><Coffee size={14} /> YOUR BREW & BLOOM SPACE</span>
          <h1>A warm hello, {firstName}.</h1>
          <p>Here's a little overview of your conversations with our team.</p>
          <Link className="cafe-dashboard-primary" to="/customer/new">
            <Plus size={17} /> Start a conversation
          </Link>
        </div>
        <div className="cafe-dashboard-welcome-art" aria-hidden="true">
          <img src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=700&q=85" alt="A freshly brewed cup of coffee" />
          <span>TAKE A LITTLE BREAK</span>
        </div>
      </section>

      <div className="cafe-dashboard-section-label">
        <span>YOUR OVERVIEW</span>
        <span>All your support conversations, in one place</span>
      </div>

      <section className="cafe-customer-stats">
        <article className="cafe-customer-stat">
          <span className="cafe-customer-stat-icon"><Ticket size={19} /></span>
          <div><small>Total conversations</small><strong>{loading ? "—" : tickets.length}</strong><span>All your requests</span></div>
        </article>
        <article className="cafe-customer-stat">
          <span className="cafe-customer-stat-icon"><Clock3 size={19} /></span>
          <div><small>In progress</small><strong>{loading ? "—" : open}</strong><span>Waiting for a resolution</span></div>
        </article>
        <article className="cafe-customer-stat">
          <span className="cafe-customer-stat-icon"><CheckCircle2 size={19} /></span>
          <div><small>Resolved</small><strong>{loading ? "—" : closed}</strong><span>Conversations completed</span></div>
        </article>
      </section>

      <section className="cafe-customer-recent">
        <div className="cafe-customer-section-heading">
          <div><span className="cafe-dashboard-eyebrow">LET'S PICK UP WHERE WE LEFT OFF</span><h2>Your recent conversations</h2></div>
          <Link to="/customer/tickets">View all <ArrowRight size={15} /></Link>
        </div>

        {error && <div className="form-error">{error}</div>}

        {loading ? (
          <div className="cafe-customer-empty"><Coffee size={23} /><b>Getting things ready…</b><p>Your conversations will appear here.</p></div>
        ) : tickets.length ? (
          <div className="cafe-customer-ticket-list">
            {tickets.slice(0, 5).map((ticket) => (
              <Link className="cafe-customer-ticket-row" to={`/tickets/${ticket.id}`} key={ticket.id}>
                <span className="cafe-ticket-icon"><Ticket size={17} /></span>
                <span className="cafe-ticket-copy">
                  <b>#{ticket.id} · {ticket.subject}</b>
                  <small>{ticket.product_area} · Updated {formatDate(ticket.last_activity || ticket.created_at)}</small>
                </span>
                <StatusBadge value={ticket.status} />
                <ArrowRight className="cafe-ticket-arrow" size={16} />
              </Link>
            ))}
          </div>
        ) : (
          <div className="cafe-customer-empty">
            <span><UtensilsCrossed size={23} /></span>
            <b>No conversations just yet</b>
            <p>If you have a question or need a hand, we're always happy to help.</p>
            <Link to="/customer/new">Start your first conversation <ArrowRight size={15} /></Link>
          </div>
        )}
      </section>

      <div className="cafe-customer-note"><Coffee size={16} /><span>Need a hand? Start a conversation and our team will get back to you.</span></div>
    </div>
  );
}
