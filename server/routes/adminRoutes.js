const router = require("express").Router();
const db = require("../config/db");
const { authenticate, requireRole } = require("../middleware/authMiddleware");
const { retrySynthesis } = require("../services/triageService");

router.use(authenticate, requireRole("admin"));

function groupedCounts(column, table = "tickets") {
 return db.prepare(`
  SELECT COALESCE(${column}, 'Unknown') AS label, COUNT(*) AS value
  FROM ${table}
  GROUP BY ${column}
  ORDER BY value DESC
 `).all();
}

function lastSevenDays() {
 const dates = [];
 const today = new Date();

 for (let offset = 6; offset >= 0; offset -= 1) {
  const date = new Date(today);
  date.setDate(today.getDate() - offset);
  dates.push(date.toISOString().slice(0, 10));
 }

 return dates;
}

router.get("/stats", (req, res) => {
 const totals = db.prepare(`
  SELECT
   COUNT(*) AS total,
   SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END) AS open,
   SUM(CASE WHEN status = 'Closed' THEN 1 ELSE 0 END) AS closed,
   SUM(CASE WHEN priority = 'Urgent' THEN 1 ELSE 0 END) AS urgent,
   SUM(CASE WHEN priority = 'High' THEN 1 ELSE 0 END) AS high,
   SUM(CASE WHEN synthesis_status = 'Failed' THEN 1 ELSE 0 END) AS failedTickets,
   COALESCE(SUM(reply_count), 0) AS totalReplies
  FROM tickets
 `).get();

 const ai = db.prepare(`
  SELECT
   COALESCE(SUM(synthesis_count), 0) AS successful,
   COALESCE(SUM(total_input_tokens), 0) AS inputTokens,
   COALESCE(SUM(total_output_tokens), 0) AS outputTokens,
   CASE
    WHEN SUM(CASE WHEN synthesis_count > 0 AND total_synthesis_cost IS NULL THEN 1 ELSE 0 END) > 0
    THEN NULL
    ELSE COALESCE(SUM(total_synthesis_cost), 0)
   END AS totalCost
  FROM tickets
 `).get();

 const aiAttempts = db.prepare(`
  SELECT
   COUNT(*) AS totalAttempts,
   SUM(CASE WHEN status = 'Failed' THEN 1 ELSE 0 END) AS failedAttempts,
   SUM(CASE WHEN status = 'Completed' AND cost IS NULL THEN 1 ELSE 0 END) AS unknownCostRuns
  FROM ai_synthesis_runs
 `).get();

 const responseTime = db.prepare(`
  SELECT AVG(
   (julianday(first_agent.first_reply_at) - julianday(t.created_at)) * 1440
  ) AS averageMinutes
  FROM tickets t
  JOIN (
   SELECT ticket_id, MIN(created_at) AS first_reply_at
   FROM replies
   WHERE sender_type = 'Agent' AND is_internal = 0
   GROUP BY ticket_id
  ) first_agent ON first_agent.ticket_id = t.id
 `).get();

 const dateList = lastSevenDays();
 const trendRows = db.prepare(`
  SELECT date(created_at) AS day, COUNT(*) AS count
  FROM tickets
  WHERE date(created_at) >= date('now', '-6 days')
  GROUP BY date(created_at)
 `).all();
 const trendMap = new Map(trendRows.map(row => [row.day, row.count]));

 const costRows = db.prepare(`
  SELECT date(created_at) AS day, SUM(cost) AS cost
  FROM ai_synthesis_runs
  WHERE status = 'Completed'
    AND cost IS NOT NULL
    AND date(created_at) >= date('now', '-6 days')
  GROUP BY date(created_at)
 `).all();
 const costMap = new Map(costRows.map(row => [row.day, Number(row.cost || 0)]));

 const ticketTrend = dateList.map(day => ({
  day,
  label: new Date(`${day}T00:00:00`).toLocaleDateString("en", { weekday: "short" }),
  count: trendMap.get(day) || 0
 }));

 const aiCostTrend = dateList.map(day => ({
  day,
  label: new Date(`${day}T00:00:00`).toLocaleDateString("en", { weekday: "short" }),
  cost: costMap.get(day) || 0
 }));

 const notificationCount = db.prepare(
  "SELECT COUNT(*) AS count FROM notifications WHERE is_read = 0"
 ).get().count;

 res.json({
  ...totals,
  open: totals.open || 0,
  closed: totals.closed || 0,
  high: totals.high || 0,
  urgent: totals.urgent || 0,
  failedTickets: totals.failedTickets || 0,
  averageFirstResponseMinutes: responseTime.averageMinutes === null
   ? null
   : Math.max(0, Number(responseTime.averageMinutes)),
  notificationsUnread: notificationCount,
  ai: {
   ...ai,
   failedAttempts: aiAttempts.failedAttempts || 0,
   totalAttempts: aiAttempts.totalAttempts || 0,
   unknownCostRuns: aiAttempts.unknownCostRuns || 0
  },
  breakdowns: {
   status: groupedCounts("status"),
   priority: groupedCounts("priority"),
   productArea: groupedCounts("product_area"),
   domainFlag: groupedCounts("domain_flag"),
   synthesisStatus: groupedCounts("synthesis_status")
  },
  ticketTrend,
  aiCostTrend
 });
});

router.get("/notifications", (req, res) => {
 const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
 const notifications = db.prepare(`
  SELECT n.*, t.status AS ticket_status
  FROM notifications n
  JOIN tickets t ON t.id = n.ticket_id
  ORDER BY n.created_at DESC, n.id DESC
  LIMIT ?
 `).all(limit);

 res.json({ notifications });
});

router.patch("/notifications/read-all", (req, res) => {
 const result = db.prepare(`
  UPDATE notifications
  SET is_read = 1
  WHERE is_read = 0
 `).run();

 res.json({ message: "All notifications marked as read.", updated: result.changes });
});

router.patch("/notifications/:id/read", (req, res) => {
 const result = db.prepare(`
  UPDATE notifications
  SET is_read = 1
  WHERE id = ?
 `).run(req.params.id);

 if (!result.changes) {
  return res.status(404).json({ message: "Notification not found." });
 }

 res.json({ message: "Notification marked as read." });
});

router.get("/tickets", (req, res) => {
 const { status, priority, productArea, domainFlag, synthesisStatus, search } = req.query;
 const allowedStatuses = ["Open", "Closed"];
 const allowedPriorities = ["Low", "Medium", "High", "Urgent"];
 const allowedAreas = ["Billing", "Bug", "Feature Request", "Account"];
 const allowedDomainFlags = ["Normal", "Suspicious", "Invalid", "Unknown"];
 const allowedSynthesisStatuses = ["Pending", "Processing", "Completed", "Failed"];

 if (status && !allowedStatuses.includes(status)) {
  return res.status(400).json({ message: "Invalid status filter." });
 }
 if (priority && !allowedPriorities.includes(priority)) {
  return res.status(400).json({ message: "Invalid priority filter." });
 }
 if (productArea && !allowedAreas.includes(productArea)) {
  return res.status(400).json({ message: "Invalid product area filter." });
 }
 if (domainFlag && !allowedDomainFlags.includes(domainFlag)) {
  return res.status(400).json({ message: "Invalid domain flag filter." });
 }
 if (synthesisStatus && !allowedSynthesisStatuses.includes(synthesisStatus)) {
  return res.status(400).json({ message: "Invalid synthesis status filter." });
 }

 const page = Math.max(1, Number(req.query.page) || 1);
 const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
 const where = ["1 = 1"];
 const args = [];

 if (status) {
  where.push("status = ?");
  args.push(status);
 }
 if (priority) {
  where.push("priority = ?");
  args.push(priority);
 }
 if (productArea) {
  where.push("product_area = ?");
  args.push(productArea);
 }
 if (domainFlag) {
  where.push("domain_flag = ?");
  args.push(domainFlag);
 }
 if (synthesisStatus) {
  where.push("synthesis_status = ?");
  args.push(synthesisStatus);
 }
 if (search) {
  where.push("(subject LIKE ? OR customer_email LIKE ?)");
  args.push(`%${search}%`, `%${search}%`);
 }

 const whereSql = where.join(" AND ");
 const total = db.prepare(
  `SELECT COUNT(*) AS total FROM tickets WHERE ${whereSql}`
 ).get(...args).total;

 const tickets = db.prepare(`
  SELECT * FROM tickets
  WHERE ${whereSql}
  ORDER BY last_activity DESC, id DESC
  LIMIT ? OFFSET ?
 `).all(...args, limit, (page - 1) * limit);

 res.json({
  tickets,
  total,
  page,
  limit,
  pages: Math.max(1, Math.ceil(total / limit))
 });
});

router.patch("/tickets/:id", (req, res) => {
 const { status, priority, prioritySource } = req.body;
 const fields = [];
 const values = [];

 if (status !== undefined) {
  if (!["Open", "Closed"].includes(status)) {
   return res.status(400).json({ message: "Invalid status." });
  }
  fields.push("status = ?");
  values.push(status);
 }

 if (priority !== undefined) {
  if (!["Low", "Medium", "High", "Urgent"].includes(priority)) {
   return res.status(400).json({ message: "Invalid priority." });
  }
  fields.push("priority = ?");
  values.push(priority);

  const source = prioritySource || "Admin";
  if (!["AI", "Admin"].includes(source)) {
   return res.status(400).json({ message: "Invalid priority source." });
  }
  fields.push("priority_source = ?");
  values.push(source);
  fields.push("priority_updated_at = ?");
  values.push(new Date().toISOString());
 }

 if (!fields.length) {
  return res.status(400).json({ message: "Nothing to update." });
 }

 values.push(req.params.id);
 const result = db.prepare(`
  UPDATE tickets
  SET ${fields.join(", ")}
  WHERE id = ?
 `).run(...values);

 if (!result.changes) {
  return res.status(404).json({ message: "Ticket not found." });
 }

 res.json({ message: "Ticket updated." });
});

router.post("/tickets/:id/retry-ai", async (req, res) => {
 try {
  await retrySynthesis(req.params.id);
  res.json({ message: "AI synthesis completed." });
 } catch (error) {
  const status = error.message === "Ticket not found." ? 404
   : error.message.includes("Only failed") || error.message.includes("already running") ? 409
   : 503;

  res.status(status).json({ message: error.message });
 }
});

module.exports = router;
