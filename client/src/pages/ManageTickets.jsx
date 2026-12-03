import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Filter, Search, X } from "lucide-react";
import { api } from "../services/api";

const initialFilters = {
  status: "",
  priority: "",
  productArea: "",
  domainFlag: "",
  synthesisStatus: "",
  search: ""
};

export default function ManageTickets() {
  const [tickets, setTickets] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  async function load(currentFilters = appliedFilters, requestedPage = page) {
    setLoading(true);

    try {
      const query = new URLSearchParams(
        Object.entries(currentFilters).filter(([, value]) => value)
      );

      query.set("page", String(requestedPage));
      query.set("limit", "25");

      const data = await api(`/admin/tickets?${query}`);

      setTickets(data.tickets || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(appliedFilters, page);
  }, [appliedFilters, page]);

  function changeFilter(name, value) {
    setFilters(current => ({
      ...current,
      [name]: value
    }));

    if (name !== "search") {
      setAppliedFilters(current => ({
        ...current,
        [name]: value
      }));

      setPage(1);
    }
  }

  function applySearch() {
    setAppliedFilters(filters);
    setPage(1);
  }

  function clearFilters() {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
    setPage(1);
  }

  const activeFilters = Object.values(filters).some(Boolean);

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="form-eyebrow">
            BREW & BLOOM · SUPPORT DESK
          </div>

          <h1>All conversations</h1>

          <p>
            Find a customer request, review its progress
            and decide what needs attention next.
          </p>
        </div>

        <div className="ticket-count-pill">
          {total.toLocaleString()} matching tickets
        </div>
      </div>

      <section className="content-card ticket-filter-panel">
        <div className="filter-panel-title">
          <Filter size={15} />
          <b>Find the right conversation</b>
        </div>

        <div className="filter-bar ticket-filter-grid">
          <input
            placeholder="Search by subject or customer email…"
            value={filters.search}
            onChange={event =>
              changeFilter("search", event.target.value)
            }
            onKeyDown={event =>
              event.key === "Enter" && applySearch()
            }
          />

          <select
            value={filters.status}
            onChange={event =>
              changeFilter("status", event.target.value)
            }
          >
            <option value="">All statuses</option>
            <option>Open</option>
            <option>Closed</option>
          </select>

          <select
            value={filters.priority}
            onChange={event =>
              changeFilter("priority", event.target.value)
            }
          >
            <option value="">All priorities</option>
            {["Low", "Medium", "High", "Urgent"].map(value => (
              <option key={value}>{value}</option>
            ))}
          </select>

          <select
            value={filters.productArea}
            onChange={event =>
              changeFilter("productArea", event.target.value)
            }
          >
            <option value="">All product areas</option>
            {["Billing", "Bug", "Feature Request", "Account"].map(value => (
              <option key={value}>{value}</option>
            ))}
          </select>

          <select
            value={filters.domainFlag}
            onChange={event =>
              changeFilter("domainFlag", event.target.value)
            }
          >
            <option value="">All email checks</option>
            {["Normal", "Suspicious", "Invalid", "Unknown"].map(value => (
              <option key={value}>{value}</option>
            ))}
          </select>

          <select
            value={filters.synthesisStatus}
            onChange={event =>
              changeFilter("synthesisStatus", event.target.value)
            }
          >
            <option value="">All review statuses</option>
            {["Pending", "Processing", "Completed", "Failed"].map(value => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>

        <div className="filter-panel-actions">
          <button
            className="button-link"
            onClick={applySearch}
            disabled={loading}
          >
            <Search size={14} />
            {loading ? "Searching…" : "Search tickets"}
          </button>

          {activeFilters && (
            <button
              className="clear-filter-button"
              onClick={clearFilters}
            >
              <X size={13} />
              Clear filters
            </button>
          )}
        </div>
      </section>

      {error && <div className="form-error">{error}</div>}

      <div className="ticket-list admin-ticket-list">
        {tickets.map(ticket => (
          <Link
            className="admin-ticket-row"
            to={`/tickets/${ticket.id}`}
            key={ticket.id}
          >
            <div className="admin-ticket-main">
              <div className="admin-ticket-title">
                <b>#{ticket.id} · {ticket.subject}</b>

                <span className={`badge badge-${ticket.status.toLowerCase()}`}>
                  {ticket.status}
                </span>
              </div>

              <small>
                {ticket.customer_email} · {ticket.product_area} ·{" "}
                {ticket.reply_count} replies
              </small>

              <div className="admin-ticket-submeta">
                <span
                  className={`domain-flag domain-${(
                    ticket.domain_flag || "unknown"
                  ).toLowerCase()}`}
                >
                  Email: {ticket.domain_flag || "Unknown"}
                </span>

                <span>
                  AI review:{" "}
                  {ticket.synthesis_status === "Completed"
                    ? "Ready"
                    : ticket.synthesis_status === "Failed"
                    ? "Needs attention"
                    : ticket.synthesis_status || "Pending"}
                </span>

                {ticket.ai_priority && (
                  <span>
                    Suggested priority: {ticket.ai_priority}
                  </span>
                )}

                <span>
                  Priority chosen by:{" "}
                  {ticket.priority_source === "Admin"
                    ? "Team"
                    : "AI suggestion"}
                </span>
              </div>
            </div>

            <span
              className={`badge badge-${(
                ticket.priority || "Medium"
              ).toLowerCase()}`}
            >
              {ticket.priority || "Medium"}
            </span>
          </Link>
        ))}

        {!loading && tickets.length === 0 && (
          <div className="empty-state">
            <Filter size={26} />
            <b>No matching tickets</b>
            <p>Try changing or clearing your filters.</p>
          </div>
        )}
      </div>

      {total > 0 && (
        <div className="pagination-row">
          <span>Page {page} of {pages}</span>

          <div>
            <button
              className="secondary-button"
              disabled={page <= 1 || loading}
              onClick={() => setPage(current => current - 1)}
            >
              Previous
            </button>

            <button
              className="secondary-button"
              disabled={page >= pages || loading}
              onClick={() => setPage(current => current + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </>
  );
}