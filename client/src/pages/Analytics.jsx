
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

import {
  Activity,
  ArrowLeft,
  CircleDollarSign,
  RefreshCw,
  Sparkles
} from "lucide-react";

// Same Brew & Bloom palette as AdminDashboard
const colors = [
  "#B76545",
  "#8B9A79",
  "#C18A4A",
  "#7899A5",
  "#B87982",
  "#9B829C"
];

// Consistent colors for ticket categories
function getChartColor(category, label, index) {
  const value = String(label || "").trim().toLowerCase();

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

  return palettes[category]?.[value] || colors[index % colors.length];
}

function Donut({ items = [], title, category = "" }) {
  const values = items.filter(
    item => Number(item.value) > 0
  );

  const total = values.reduce(
    (sum, item) => sum + Number(item.value),
    0
  );

  if (!total) {
    return (
      <div className="chart-empty">
        There isn't enough information to show this chart yet.
      </div>
    );
  }

  const circumference = 2 * Math.PI * 43;
  let offset = 0;

  return (
    <div className="donut-layout">
      <svg
        viewBox="0 0 120 120"
        className="donut-chart"
        role="img"
        aria-label={title}
      >
        <circle
          cx="60"
          cy="60"
          r="43"
          fill="none"
          stroke="#E8D9C9"
          strokeWidth="13"
        />

        {values.map((item, index) => {
          const color = category
            ? getChartColor(category, item.label, index)
            : colors[index % colors.length];

          const length =
            (Number(item.value) / total) * circumference;

          const node = (
            <circle
              key={item.label}
              cx="60"
              cy="60"
              r="43"
              fill="none"
              stroke={color}
              strokeWidth="13"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 60 60)"
            />
          );

          offset += length;
          return node;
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
          y="70"
          textAnchor="middle"
          className="donut-caption"
        >
          tickets
        </text>
      </svg>

      <div className="chart-legend">
        {values.map((item, index) => {
          const color = category
            ? getChartColor(category, item.label, index)
            : colors[index % colors.length];

          return (
            <div key={item.label}>
              <span style={{ backgroundColor: color }} />
              <small>{item.label}</small>
              <b>{item.value}</b>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Bars({ items = [], category = "" }) {
  const max = Math.max(
    1,
    ...items.map(item => Number(item.value) || 0)
  );

  if (!items.length) {
    return (
      <div className="chart-empty">
        No data to display yet.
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
          <div
            className="horizontal-bar-row"
            key={item.label}
          >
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

function Trend({
  items = [],
  valueKey = "count",
  color = "#B76545",
  prefix = ""
}) {
  const width = 680;
  const height = 220;

  const pad = {
    left: 28,
    right: 20,
    top: 22,
    bottom: 36
  };

  const values = items.map(
    item => Number(item[valueKey]) || 0
  );

  const max = Math.max(1, ...values);

  if (
    !items.length ||
    values.every(value => value === 0)
  ) {
    return (
      <div className="chart-empty">
        No activity recorded during this period.
      </div>
    );
  }

  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const points = values.map((value, index) => ({
    x:
      pad.left +
      (items.length === 1
        ? plotW / 2
        : (index * plotW) / (items.length - 1)),
    y: pad.top + plotH - (value / max) * plotH,
    value,
    label: items[index].label
  }));

  const line = points
    .map(point => `${point.x},${point.y}`)
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="trend-chart"
      role="img"
      aria-label="Seven day activity trend"
    >
      {[0, 1, 2, 3].map(step => {
        const y = pad.top + (plotH * step) / 3;

        return (
          <line
            key={step}
            x1={pad.left}
            x2={width - pad.right}
            y1={y}
            y2={y}
            stroke="#E8D9C9"
            strokeDasharray="4 5"
          />
        );
      })}

      <polygon
        points={`${pad.left},${pad.top + plotH} ${line} ${pad.left + plotW},${pad.top + plotH}`}
        fill={color}
        opacity=".10"
      />

      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {points.map((point, index) => (
        <g key={index}>
          <circle
            cx={point.x}
            cy={point.y}
            r="5"
            fill="#fff"
            stroke={color}
            strokeWidth="2.5"
          />

          <text
            x={point.x}
            y={height - 10}
            textAnchor="middle"
            className="trend-label"
          >
            {point.label}
          </text>

          <text
            x={point.x}
            y={Math.max(13, point.y - 12)}
            textAnchor="middle"
            className="trend-value"
          >
            {prefix}
            {valueKey === "cost"
              ? point.value.toFixed(5)
              : point.value}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Card({ title, subtitle, children, wide = false }) {
  return (
    <section
      className={`analytics-card analytics-polished-card ${
        wide ? "analytics-wide" : ""
      }`}
    >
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

function money(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "Not available";
  }

  return `$${Number(value).toFixed(6)}`;
}

export default function Analytics() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);

    try {
      const data = await api("/admin/stats");
      setStats(data);
      setError("");
    } catch (loadError) {
      setError(
        loadError.message || "Insights could not be loaded."
      );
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
    <div className="cafe-dashboard-theme analytics-page">

      {/* Heading */}
      <div className="page-heading admin-page-heading">
        <div>
          <Link
            className="back-link analytics-back"
            to="/admin"
          >
            <ArrowLeft size={14} />
            Back to overview
          </Link>

          <div className="form-eyebrow">
            THE BIGGER PICTURE
          </div>

          <h1>Support insights</h1>

          <p>
            Explore ticket patterns, customer needs and
            how AI assistance is performing.
          </p>
        </div>

        <button
          className="secondary-button refresh-button"
          onClick={load}
          disabled={loading}
        >
          <RefreshCw
            size={15}
            className={loading ? "spin-icon" : ""}
          />
          Refresh insights
        </button>
      </div>

      {error && (
        <div className="form-error">{error}</div>
      )}

      {/* Summary cards */}
      <div className="analytics-highlight-row">
        <article>
          <span>All conversations</span>
          <b>{stats?.total ?? "—"}</b>
          <small>Across every category</small>
        </article>

        <article>
          <span>Open conversations</span>
          <b>{stats?.open ?? 0}</b>
          <small>Currently awaiting resolution</small>
        </article>

        <article>
          <span>AI reviews completed</span>
          <b>{Number(ai.successful || 0).toLocaleString()}</b>
          <small>Conversation reviews</small>
        </article>

        <article>
          <span>Estimated AI spend</span>
          <b>{money(ai.totalCost)}</b>
          <small>Based on configured provider rates</small>
        </article>
      </div>

      {/* Ticket charts */}
      <div className="analytics-section-heading">
        <div>
          <span className="form-eyebrow">
            CUSTOMER SUPPORT
          </span>

          <h2>What is happening across the desk?</h2>
        </div>

        <span className="analytics-period">
          <Activity size={13} />
          Current ticket totals
        </span>
      </div>

      <div className="analytics-grid">
        <Card
          title="Priority mix"
          subtitle="How many conversations fall into each attention level"
        >
          <Donut
            items={breakdowns.priority || []}
            title="Ticket priority distribution"
            category="priority"
          />
        </Card>

        <Card
          title="Conversation status"
          subtitle="Requests that are open or already resolved"
        >
          <Donut
            items={breakdowns.status || []}
            title="Ticket status distribution"
            category="status"
          />
        </Card>

        <Card
          title="Topics customers contact us about"
          subtitle="Ticket volume grouped by product area"
        >
          <Bars
            items={breakdowns.productArea || []}
            category="productArea"
          />
        </Card>

        <Card
          title="Email address checks"
          subtitle="Results from the email domain screening step"
        >
          <Bars items={breakdowns.domainFlag || []} />
        </Card>

        <Card
          title="New conversations over the last 7 days"
          subtitle="Daily count of tickets created"
          wide
        >
          <Trend
            items={stats?.ticketTrend || []}
            color="#B76545"
          />
        </Card>

        <Card
          title="Estimated AI spend over the last 7 days"
          subtitle="Daily estimated cost of completed AI reviews"
          wide
        >
          <Trend
            items={stats?.aiCostTrend || []}
            valueKey="cost"
            color="#8B9A79"
            prefix="$"
          />
        </Card>
      </div>

      {/* AI activity */}
      <div className="analytics-section-heading ai-section-heading">
        <div>
          <span className="form-eyebrow">
            AI ASSISTANCE
          </span>

          <h2>
            How well is the assistant supporting the team?
          </h2>
        </div>

        <span className="analytics-period">
          <Sparkles size={13} />
          Advisory, not automatic decisions
        </span>
      </div>

      <section className="ai-overview-panel analytics-ai-panel">
        <div className="ai-spend-block">
          <div className="ai-spend-icon">
            <CircleDollarSign size={20} />
          </div>

          <span>Estimated total AI spend</span>

          <strong>{money(ai.totalCost)}</strong>

          <small>
            This is an estimate based on successful AI
            reviews and the configured model rates.
          </small>
        </div>

        <div className="ai-usage-metrics">
          <div>
            <span>Reviews completed successfully</span>
            <b>{Number(ai.successful || 0).toLocaleString()}</b>
          </div>

          <div>
            <span>Attempts that need attention</span>
            <b>{Number(ai.failedAttempts || 0).toLocaleString()}</b>
          </div>

          <div>
            <span>Tickets with an AI issue</span>
            <b>{Number(stats?.failedTickets || 0).toLocaleString()}</b>
          </div>

          <div>
            <span>Reviews with unavailable cost</span>
            <b>{Number(ai.unknownCostRuns || 0).toLocaleString()}</b>
          </div>

          <div>
            <span>Total review attempts</span>
            <b>{Number(ai.totalAttempts || 0).toLocaleString()}</b>
          </div>

          <div>
            <span>First response average</span>
            <b>
              {stats?.averageFirstResponseMinutes == null
                ? "—"
                : `${Math.round(stats.averageFirstResponseMinutes)} min`}
            </b>
          </div>
        </div>
      </section>

      <p className="analytics-disclaimer">
        <Sparkles size={15} />
        AI-generated summaries and priority suggestions
        are intended to help staff work faster. Please
        review each case and make the final decision.
      </p>

      {loading && (
        <div className="page-loading">
          Refreshing insights…
        </div>
      )}
    </div>
  );
}
