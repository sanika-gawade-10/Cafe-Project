
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/AdminDashboard.css";
import { api } from "../services/api";
import {
  Ticket,
  Clock3,
  AlertTriangle,
  Sparkles,
  Bell,
  RefreshCw,
  Activity,
  MessageSquare,
  ArrowUpRight,
  ShieldCheck,
  CircleDollarSign
} from "lucide-react";

// Brew & Bloom chart colours
const chartColors = [
  "#B76545", // Terracotta
  "#8B9A79", // Sage
  "#C18A4A", // Warm gold
  "#7899A5", // Dusty blue
  "#B87982", // Muted rose
  "#9B829C"  // Muted plum
];

// Get a consistent colour based on chart category
function getChartColor(category, label, index) {
  const value = String(label || "")
    .trim()
    .toLowerCase();

  const palettes = {
    priority: {
      urgent: "#A94F4F",
      high: "#B76545",
      medium: "#C18A4A",
      low: "#8B9A79"
    },

    productArea: {
      billing: "#C18A4A",
      bug: "#B76545",
      "feature request": "#7899A5",
      account: "#8B9A79"
    },

    status: {
      open: "#8B9A79",
      closed: "#B87982",
      resolved: "#7899A5"
    }
  };

  return (
    palettes[category]?.[value] ||
    chartColors[index % chartColors.length]
  );
}

function money(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "Unavailable";
  }

  return `$${Number(value).toFixed(8)}`;
}

function duration(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "No replies yet";
  }

  const minutes = Math.round(Number(value));

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  return remaining ? `${hours}h ${remaining}m` : `${hours}h`;
}

function DonutChart({
  items = [],
  colors = chartColors,
  category = ""
}) {
  const safeItems = items.filter(
    item => Number(item.value) > 0
  );

  const total = safeItems.reduce(
    (sum, item) => sum + Number(item.value),
    0
  );

  const circumference = 2 * Math.PI * 42;
  let offset = 0;

  if (!total) {
    return (
      <div className="chart-empty">
        No ticket data available yet
      </div>
    );
  }

  return (
    <div className="donut-layout">
      <svg
        className="donut-chart"
        viewBox="0 0 120 120"
        role="img"
        aria-label="Ticket distribution chart"
      >
        <circle
          cx="60"
          cy="60"
          r="42"
          fill="none"
          stroke="#E8D9C9"
          strokeWidth="13"
        />

        {safeItems.map((item, index) => {
          const color = category
            ? getChartColor(category, item.label, index)
            : colors[index % colors.length];

          const length =
            (Number(item.value) / total) * circumference;

          const circle = (
            <circle
              key={item.label}
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke={color}
              strokeWidth="13"
              strokeLinecap="butt"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 60 60)"
            />
          );

          offset += length;

          return circle;
        })}

        <text
          x="60"
          y="56"
          textAnchor="middle"
          className="donut-total"
        >
          {total}
        </text>

        <text
          x="60"
          y="71"
          textAnchor="middle"
          className="donut-caption"
        >
          tickets
        </text>
      </svg>

      <div className="chart-legend">
        {safeItems.map((item, index) => {
          const color = category
            ? getChartColor(category, item.label, index)
            : colors[index % colors.length];

          return (
            <div key={item.label}>
              <span
                style={{
                  backgroundColor: color
                }}
              />
              <small>{item.label}</small>
              <b>{item.value}</b>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BarChart({
  items = [],
  colors = chartColors,
  category = ""
}) {
  const max = Math.max(
    1,
    ...items.map(item => Number(item.value) || 0)
  );

  if (!items.length) {
    return (
      <div className="chart-empty">
        No ticket data available yet
      </div>
    );
  }

  return (
    <div className="horizontal-bars">
      {items.map((item, index) => {
        const color = category
          ? getChartColor(category, item.label, index)
          : colors[index % colors.length];

        return (
          <div className="horizontal-bar-row" key={item.label}>
            <div className="horizontal-bar-label">
              <span>{item.label}</span>
              <b>{item.value}</b>
            </div>

            <div className="horizontal-bar-track">
              <span
                style={{
                  width: `${(Number(item.value) / max) * 100}%`,
                  background: `linear-gradient(90deg, ${color}, ${color}CC)`
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <section className="analytics-card">
      <div className="analytics-card-heading">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>

      {children}
    </section>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);

    try {
      const [
        statsData,
        ticketData,
        notificationData
      ] = await Promise.all([
        api("/admin/stats"),
        api("/admin/tickets?limit=100"),
        api("/admin/notifications?limit=5")
      ]);

      setStats(statsData);
      setRecent(ticketData.tickets.slice(0, 6));
      setAlerts(notificationData.notifications || []);
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const breakdowns = stats?.breakdowns || {};
  const ai = stats?.ai || {};

  return (
    <div className="cafe-dashboard-theme cafe-admin-dashboard">

      {/* PAGE HEADING */}
      <div className="page-heading admin-page-heading">
        <div>
          <div className="form-eyebrow">
            BREW & BLOOM · ADMINISTRATION
          </div>

          <h1>Support overview</h1>

          <p>
            Your workspace for monitoring customer requests,
            support activity and AI performance.
          </p>
        </div>

        <div className="heading-actions">
          <button
            className="secondary-button refresh-button"
            onClick={load}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? "spin-icon" : ""}
            />
            {loading ? "Refreshing..." : "Refresh"}
          </button>

          <Link
            className="button-link"
            to="/admin/tickets"
          >
            Manage tickets
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>

      {error && (
        <div className="form-error">
          {error}
        </div>
      )}

      {/* OVERVIEW STATISTICS */}
      <div className="stats-grid admin-stats-grid">

        <div className="stat-card admin-stat-card stat-coffee">
          <div className="admin-stat-top">
            <span>Total tickets</span>
            <div className="admin-stat-icon">
              <Ticket size={20} />
            </div>
          </div>

          <b>{stats?.total ?? "—"}</b>
          <small>All customer requests</small>
        </div>

        <div className="stat-card admin-stat-card stat-sage">
          <div className="admin-stat-top">
            <span>Open tickets</span>
            <div className="admin-stat-icon">
              <Clock3 size={20} />
            </div>
          </div>

          <b>{stats?.open ?? 0}</b>
          <small>Requests needing attention</small>
        </div>

        <div className="stat-card admin-stat-card stat-rose">
          <div className="admin-stat-top">
            <span>High + urgent</span>
            <div className="admin-stat-icon">
              <AlertTriangle size={20} />
            </div>
          </div>

          <b>
            {Number(stats?.high || 0) +
              Number(stats?.urgent || 0)}
          </b>

          <small>Priority support queue</small>
        </div>

        <div className="stat-card admin-stat-card stat-gold">
          <div className="admin-stat-top">
            <span>Avg. first response</span>
            <div className="admin-stat-icon">
              <MessageSquare size={20} />
            </div>
          </div>

          <b className="response-stat">
            {duration(stats?.averageFirstResponseMinutes)}
          </b>

          <small>Agent replies only</small>
        </div>

      </div>

      {/* TICKET ANALYTICS */}
      <div className="analytics-section-heading">
        <div>
          <span className="form-eyebrow">
            TICKET INTELLIGENCE
          </span>

          <h2>Understand your support queue</h2>

          <p className="admin-section-description">
            A visual breakdown of your current customer requests.
          </p>
        </div>

        <span className="analytics-period">
          <Activity size={15} />
          Current ticket data
        </span>
      </div>

      <div className="analytics-grid">

        <ChartCard
          title="Priority distribution"
          subtitle="Tickets grouped by their current priority"
        >
          <DonutChart
            items={breakdowns.priority || []}
            category="priority"
          />
        </ChartCard>

        <ChartCard
          title="Product areas"
          subtitle="Which areas receive the most support requests"
        >
          <BarChart
            items={breakdowns.productArea || []}
            category="productArea"
          />
        </ChartCard>

        <ChartCard
          title="Ticket status"
          subtitle="Overview of open and closed requests"
        >
          <DonutChart
            items={breakdowns.status || []}
            category="status"
          />
        </ChartCard>

      </div>

      {/* AI ANALYTICS */}
      <div className="analytics-section-heading ai-section-heading">
        <div>
          <span className="form-eyebrow">
            AI GOVERNANCE
          </span>

          <h2>AI usage and performance</h2>

          <p className="admin-section-description">
            Monitor synthesis activity, reliability and estimated costs.
          </p>
        </div>

        <span className="analytics-period ai-period">
          <Sparkles size={15} />
          Groq AI synthesis
        </span>
      </div>

      <section className="ai-overview-panel">

        <div className="ai-spend-block">
          <div className="ai-spend-icon">
            <CircleDollarSign size={22} />
          </div>

          <span>Total estimated AI cost</span>

          <strong>
            {stats ? money(ai.totalCost) : "—"}
          </strong>

          <small>
            Estimated using provider-reported usage
            and configured model rates.
          </small>
        </div>

        <div className="ai-usage-metrics">

          <div className="ai-metric-success">
            <span>Successful syntheses</span>
            <b>
              {Number(ai.successful || 0).toLocaleString()}
            </b>
          </div>

          <div className="ai-metric-failed">
            <span>Failed attempts</span>
            <b>
              {Number(ai.failedAttempts || 0).toLocaleString()}
            </b>
          </div>

          <div className="ai-metric-input">
            <span>Input tokens</span>
            <b>
              {Number(ai.inputTokens || 0).toLocaleString()}
            </b>
          </div>

          <div className="ai-metric-output">
            <span>Output tokens</span>
            <b>
              {Number(ai.outputTokens || 0).toLocaleString()}
            </b>
          </div>

          <div className="ai-metric-ticket">
            <span>Tickets currently failed</span>
            <b>
              {Number(stats?.failedTickets || 0).toLocaleString()}
            </b>
          </div>

          <div className="ai-metric-unknown">
            <span>Cost unavailable runs</span>
            <b>
              {Number(ai.unknownCostRuns || 0).toLocaleString()}
            </b>
          </div>

        </div>
      </section>

      {/* RECENT TICKETS AND ALERTS */}
      <div className="dashboard-lower-grid">

        <section className="dashboard-list-card">
          <div className="section-title">
            <div>
              <span className="form-eyebrow">
                CUSTOMER SUPPORT
              </span>
              <h2>Recent tickets</h2>
            </div>

            <Link to="/admin/tickets">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="ticket-list">
            {recent.map(ticket => (
              <Link
                className="ticket-row"
                to={`/tickets/${ticket.id}`}
                key={ticket.id}
              >
                <div>
                  <b>
                    #{ticket.id} · {ticket.subject}
                  </b>

                  <small>
                    {ticket.customer_email} · {ticket.product_area}
                  </small>
                </div>

                <span
                  className={`badge badge-${ticket.priority.toLowerCase()}`}
                >
                  {ticket.priority}
                </span>

                <span
                  className={`badge badge-${ticket.status.toLowerCase()}`}
                >
                  {ticket.status}
                </span>
              </Link>
            ))}

            {!recent.length && (
              <div className="empty-state">
                No tickets have been created yet.
              </div>
            )}
          </div>
        </section>

        <section className="dashboard-list-card">
          <div className="section-title">
            <div>
              <span className="form-eyebrow">
                NOTIFICATIONS
              </span>

              <h2>
                Customer alerts

                {Number(stats?.notificationsUnread || 0) > 0 && (
                  <span className="unread-count">
                    {stats.notificationsUnread} unread
                  </span>
                )}
              </h2>
            </div>

            <Link to="/admin/notifications">
              All alerts <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="alert-preview-list">
            {alerts.map(alert => (
              <Link
                to={`/tickets/${alert.ticket_id}`}
                className={`alert-preview ${
                  alert.is_read ? "" : "unread"
                }`}
                key={alert.id}
              >
                <span className="alert-preview-icon">
                  <Bell size={17} />
                </span>

                <span className="alert-preview-copy">
                  <b>
                    Ticket #{alert.ticket_id} · {alert.subject}
                  </b>

                  <small>
                    {alert.reply_snippet}
                  </small>

                  <em>
                    {new Date(alert.created_at).toLocaleString()}
                  </em>
                </span>

                <span
                  className={`badge badge-${(
                    alert.priority || "Medium"
                  ).toLowerCase()}`}
                >
                  {alert.priority}
                </span>
              </Link>
            ))}

            {!alerts.length && (
              <div className="empty-state">
                No customer alerts yet.
              </div>
            )}
          </div>
        </section>

      </div>

      {/* ADMIN NOTE */}
      <div className="dashboard-footnote">
        <ShieldCheck size={16} />
        AI priority is advisory. Administrators retain control
        and can override it at any time.
      </div>

    </div>
  );
}
