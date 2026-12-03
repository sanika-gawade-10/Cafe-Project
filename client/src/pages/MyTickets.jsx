import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import { ArrowRight, Coffee, Plus, Search, Ticket } from "lucide-react";
import StatusBadge from "../components/StatusBadge";

export default function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");

  useEffect(() => {
    let active = true;

    api("/tickets")
      .then(data => {
        if (active) {
          setTickets(Array.isArray(data.tickets) ? data.tickets : []);
        }
      })
      .catch(err => {
        if (active) {
          setError(err.message || "Your conversations could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = tickets.filter(ticket => {
    const matchesStatus =
      status === "All" || ticket.status === status;

    const text =
      `${ticket.subject} ${ticket.product_area} ${ticket.id}`.toLowerCase();

    return matchesStatus && text.includes(search.toLowerCase());
  });

  return (
    <div className="cafe-inner-page customer-tickets-page">
      <div className="page-heading cafe-inner-heading">
        <div>
          <div className="form-eyebrow">YOUR BREW & BLOOM SPACE</div>
          <h1>Your conversations</h1>
          <p>Every question and update, gathered in one place.</p>
        </div>

        <Link className="button-link" to="/customer/new">
          <Plus size={15} />
          Start a conversation
        </Link>
      </div>

      <div className="cafe-ticket-toolbar">
        <div className="cafe-ticket-search">
          <Search size={16} />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search your conversations…"
          />
        </div>

        <div className="cafe-filter-tabs">
          {["All", "Open", "Closed"].map(item => (
            <button
              key={item}
              className={status === item ? "active" : ""}
              onClick={() => setStatus(item)}
            >
              {item}
              {item === "All"
                ? ` (${tickets.length})`
                : ` (${tickets.filter(t => t.status === item).length})`}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      <section className="cafe-customer-recent cafe-all-tickets">
        {loading ? (
          <div className="cafe-customer-empty">
            <Coffee size={23} />
            <b>Gathering your conversations…</b>
            <p>Just a moment.</p>
          </div>
        ) : filtered.length ? (
          <div className="cafe-customer-ticket-list">
            {filtered.map(ticket => (
              <Link
                className="cafe-customer-ticket-row"
                to={`/tickets/${ticket.id}`}
                key={ticket.id}
              >
                <span className="cafe-ticket-icon">
                  <Ticket size={17} />
                </span>

                <span className="cafe-ticket-copy">
                  <b>#{ticket.id} · {ticket.subject}</b>
                  <small>
                    {ticket.product_area} · {ticket.reply_count || 0} messages ·{" "}
                    {new Date(
                      ticket.last_activity || ticket.created_at
                    ).toLocaleString()}
                  </small>
                </span>

                <StatusBadge value={ticket.status} />
                <ArrowRight className="cafe-ticket-arrow" size={16} />
              </Link>
            ))}
          </div>
        ) : (
          <div className="cafe-customer-empty">
            <span><Coffee size={23} /></span>
            <b>
              {tickets.length
                ? "No matching conversations"
                : "Nothing here just yet"}
            </b>
            <p>
              {tickets.length
                ? "Try another search or select a different status."
                : "Whenever you need a hand, our team is just a message away."}
            </p>

            {!tickets.length && (
              <Link to="/customer/new">
                Start your first conversation <ArrowRight size={15} />
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}