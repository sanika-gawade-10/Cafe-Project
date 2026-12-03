
const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const db = require("../config/db");
const { authenticate, requireRole } = require("../middleware/authMiddleware");
const checkEmail = require("../services/disifyService");
const { queueSynthesis } = require("../services/triageService");

const areas = ["Billing", "Bug", "Feature Request", "Account"];

const customerActivityLimiter = rateLimit({
 windowMs: 15 * 60 * 1000,
 limit: 20,
 standardHeaders: true,
 legacyHeaders: false,
 keyGenerator: req => `user:${req.user.id}`,
 skip: req => req.user?.role === "admin",
 message: {
  message: "Too many ticket updates. Please wait before sending another request."
 }
});

const validEmail = value =>
 typeof value === "string" &&
 /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

function customerTicket(ticket) {
 return {
  id: ticket.id,
  subject: ticket.subject,
  customer_email: ticket.customer_email,
  product_area: ticket.product_area,
  status: ticket.status,
  reply_count: ticket.reply_count,
  last_activity: ticket.last_activity,
  created_at: ticket.created_at
 };
}

function visibleTicket(ticket, user) {
 return user.role === "admin" || Number(ticket.user_id) === Number(user.id);
}

function createAgentNotification(ticket, message) {
 const snippet = message.trim().replace(/\s+/g, " ").slice(0, 220);

 const result = db.prepare(`
  INSERT INTO notifications(
   ticket_id, subject, customer_email, reply_snippet, priority, synthesis_status
  )
  VALUES(?, ?, ?, ?, ?, 'Pending')
 `).run(
  ticket.id,
  ticket.subject,
  ticket.customer_email,
  snippet,
  ticket.priority || "Medium"
 );

 return result.lastInsertRowid;
}

function enrichTicketDomain(ticketId, email) {
 checkEmail(email)
  .then(result => {
   if (result.status === "Unknown") return;

   db.prepare(`
    UPDATE tickets
    SET domain_flag = ?
    WHERE id = ?
   `).run(result.status, ticketId);
  })
  .catch(() => {
   // Ticket creation must not depend on the external enrichment service.
  });
}

// A message remains editable until the other side sends a later
// public reply. Internal notes and deleted messages do not lock it.
function canManageReply(reply, replies, user) {
 if (reply.is_deleted) return false;

 const sender = user.role === "admin" ? "Agent" : "Customer";

 if (reply.sender_type !== sender) return false;
 if (reply.sender_user_id && Number(reply.sender_user_id) !== Number(user.id)) return false;

 // Agents can manage their own private internal notes.
 if (reply.is_internal) {
  return user.role === "admin";
 }

 const otherSideReplied = replies.some(later =>
  later.id > reply.id &&
  later.sender_type !== reply.sender_type &&
  !later.is_internal &&
  !later.is_deleted
 );

 return !otherSideReplied;
}

// Recalculate public conversation information after a message is deleted.
function refreshTicketActivity(ticketId) {
 const ticket = db.prepare(`
  SELECT created_at
  FROM tickets
  WHERE id = ?
 `).get(ticketId);

 const remaining = db.prepare(`
  SELECT
   COUNT(*) AS reply_count,
   MAX(created_at) AS last_activity
  FROM replies
  WHERE ticket_id = ?
   AND is_internal = 0
   AND is_deleted = 0
 `).get(ticketId);

 db.prepare(`
  UPDATE tickets
  SET
   reply_count = ?,
   last_activity = ?
  WHERE id = ?
 `).run(
  remaining.reply_count,
  remaining.last_activity || ticket.created_at,
  ticketId
 );

 return remaining.reply_count;
}

// GET CUSTOMER TICKETS
router.get("/", authenticate, requireRole("customer"), (req, res) => {
 const tickets = db.prepare(`
  SELECT *
  FROM tickets
  WHERE user_id = ?
  ORDER BY last_activity DESC
 `).all(req.user.id);

 res.json({ tickets: tickets.map(customerTicket) });
});

// CREATE TICKET
router.post("/", authenticate, requireRole("customer"), customerActivityLimiter, async (req, res) => {
 const { subject, productArea, message } = req.body;

 if (
  typeof subject !== "string" ||
  !subject.trim() ||
  subject.trim().length > 160 ||
  !areas.includes(productArea) ||
  typeof message !== "string" ||
  !message.trim() ||
  message.trim().length > 10000
 ) {
  return res.status(400).json({
   message: "Enter a subject, valid product area and message."
  });
 }

 const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);

 if (!user) {
  return res.status(404).json({ message: "Customer account not found." });
 }

 if (!validEmail(user.email)) {
  return res.status(400).json({
   message: "Your account email address is not in a valid format. Please contact support."
  });
 }

 const now = new Date().toISOString();

 const create = db.transaction(() => {
  const result = db.prepare(`
   INSERT INTO tickets(
    user_id, subject, customer_email, product_area, status,
    priority, priority_source, domain_flag, reply_count,
    last_activity, synthesis_status
   )
   VALUES(?, ?, ?, ?, 'Open', 'Medium', 'AI', 'Unknown', 1, ?, 'Pending')
  `).run(
   user.id,
   subject.trim(),
   user.email,
   productArea,
   now
  );

  const id = result.lastInsertRowid;

  db.prepare(`
   INSERT INTO replies(ticket_id, sender_type, sender_user_id, message, is_internal)
   VALUES(?, 'Customer', ?, ?, 0)
  `).run(id, user.id, message.trim());

  const ticket = db.prepare("SELECT * FROM tickets WHERE id = ?").get(id);
  const notificationId = createAgentNotification(ticket, message);

  return { id, notificationId };
 });

 const { id, notificationId } = create();

 enrichTicketDomain(id, user.email);
 queueSynthesis(id, notificationId);

 const ticket = db.prepare("SELECT * FROM tickets WHERE id = ?").get(id);

 res.status(201).json({ ticket: customerTicket(ticket) });
});

// GET ONE TICKET AND ITS MESSAGES
router.get("/:id", authenticate, (req, res) => {
 const ticketId = Number(req.params.id);

 if (!Number.isInteger(ticketId)) {
  return res.status(400).json({ message: "Invalid ticket ID." });
 }

 const ticket = db.prepare(
  "SELECT * FROM tickets WHERE id = ?"
 ).get(ticketId);

 if (!ticket || !visibleTicket(ticket, req.user)) {
  return res.status(404).json({ message: "Ticket not found." });
 }

 const replies = db.prepare(`
  SELECT
   id,
   sender_type,
   sender_user_id,
   message,
   is_internal,
   is_deleted,
   edited_at,
   deleted_at,
   created_at
  FROM replies
  WHERE ticket_id = ?
   AND (? = 'admin' OR is_internal = 0)
  ORDER BY id
 `).all(ticket.id, req.user.role);

 const visibleReplies = replies.map(reply => ({
  ...reply,
  can_manage: canManageReply(reply, replies, req.user),
  can_moderate:
   req.user.role === "admin" &&
   reply.sender_type === "Customer" &&
   !reply.is_internal &&
   !reply.is_deleted
 }));

 if (req.user.role === "customer") {
  return res.json({
   ticket: {
    ...customerTicket(ticket),
    replies: visibleReplies
   }
  });
 }

 res.json({
  ticket: {
   ...ticket,
   replies: visibleReplies
  }
 });
});

// ADD A CUSTOMER REPLY OR AGENT REPLY / INTERNAL NOTE
router.post("/:id/replies", authenticate, customerActivityLimiter, (req, res) => {
 const ticketId = Number(req.params.id);

 if (!Number.isInteger(ticketId)) {
  return res.status(400).json({ message: "Invalid ticket ID." });
 }

 const ticket = db.prepare(
  "SELECT * FROM tickets WHERE id = ?"
 ).get(ticketId);

 if (!ticket || !visibleTicket(ticket, req.user)) {
  return res.status(404).json({ message: "Ticket not found." });
 }

 const { message, isInternal = false } = req.body;

 if (
  typeof message !== "string" ||
  !message.trim() ||
  message.trim().length > 10000
 ) {
  return res.status(400).json({
   message: "Enter a message (maximum 10,000 characters)."
  });
 }

 if (req.user.role === "customer" && isInternal) {
  return res.status(403).json({ message: "Not allowed." });
 }

 const internal = req.user.role === "admin" && isInternal;
 const sender = req.user.role === "admin" ? "Agent" : "Customer";
 const now = new Date().toISOString();

 const save = db.transaction(() => {
  db.prepare(`
   INSERT INTO replies(ticket_id, sender_type, sender_user_id, message, is_internal)
   VALUES(?, ?, ?, ?, ?)
  `).run(ticket.id, sender, req.user.id, message.trim(), internal ? 1 : 0);

  if (!internal) {
   db.prepare(`
    UPDATE tickets
    SET
     reply_count = reply_count + 1,
     last_activity = ?,
     status = CASE WHEN ? = 'Customer' THEN 'Open' ELSE status END
    WHERE id = ?
   `).run(now, sender, ticket.id);
  }

  if (sender === "Customer" && !internal) {
   return createAgentNotification(ticket, message);
  }

  return null;
 });

 const notificationId = save();

 if (sender === "Customer" && !internal) {
  queueSynthesis(ticket.id, notificationId);
 }

 res.status(201).json({
  message: "Reply added successfully."
 });
});

// EDIT OWN MESSAGE
router.patch("/:id/replies/:replyId", authenticate, customerActivityLimiter, (req, res) => {
 const ticketId = Number(req.params.id);
 const replyId = Number(req.params.replyId);
 const { message } = req.body;

 if (
  !Number.isInteger(ticketId) ||
  !Number.isInteger(replyId)
 ) {
  return res.status(400).json({
   message: "Invalid ticket or message ID."
  });
 }

 if (
  typeof message !== "string" ||
  !message.trim() ||
  message.trim().length > 10000
 ) {
  return res.status(400).json({
   message: "Enter a message (maximum 10,000 characters)."
  });
 }

 const ticket = db.prepare(
  "SELECT * FROM tickets WHERE id = ?"
 ).get(ticketId);

 if (!ticket || !visibleTicket(ticket, req.user)) {
  return res.status(404).json({ message: "Ticket not found." });
 }

 const replies = db.prepare(`
  SELECT *
  FROM replies
  WHERE ticket_id = ?
  ORDER BY id
 `).all(ticketId);

 const reply = replies.find(item => item.id === replyId);

 if (!reply || !canManageReply(reply, replies, req.user)) {
  return res.status(403).json({
   message: "You can no longer edit this message because the other side has replied, or it is not your message."
  });
 }

 const now = new Date().toISOString();

 db.prepare(`
  UPDATE replies
  SET message = ?, edited_at = ?
  WHERE id = ? AND ticket_id = ?
 `).run(message.trim(), now, replyId, ticketId);

 if (!reply.is_internal) {
  db.prepare(`
   UPDATE tickets
   SET last_activity = ?
   WHERE id = ?
  `).run(now, ticketId);

  // The public conversation changed, so refresh its AI synthesis.
  queueSynthesis(ticketId);
 }

 res.json({ message: "Message updated successfully." });
});

// DELETE OWN MESSAGE
router.delete("/:id/replies/:replyId", authenticate, customerActivityLimiter, (req, res) => {
 const ticketId = Number(req.params.id);
 const replyId = Number(req.params.replyId);

 if (
  !Number.isInteger(ticketId) ||
  !Number.isInteger(replyId)
 ) {
  return res.status(400).json({
   message: "Invalid ticket or message ID."
  });
 }

 const ticket = db.prepare(
  "SELECT * FROM tickets WHERE id = ?"
 ).get(ticketId);

 if (!ticket || !visibleTicket(ticket, req.user)) {
  return res.status(404).json({ message: "Ticket not found." });
 }

 const replies = db.prepare(`
  SELECT *
  FROM replies
  WHERE ticket_id = ?
  ORDER BY id
 `).all(ticketId);

 const reply = replies.find(item => item.id === replyId);

 if (!reply || !canManageReply(reply, replies, req.user)) {
  return res.status(403).json({
   message: "You can no longer delete this message because the other side has replied, or it is not your message."
  });
 }

 const now = new Date().toISOString();

 db.prepare(`
  UPDATE replies
  SET
   message = '',
   is_deleted = 1,
   deleted_at = ?,
   deleted_by = ?
  WHERE id = ? AND ticket_id = ?
 `).run(now, req.user.id, replyId, ticketId);

 if (!reply.is_internal) {
  refreshTicketActivity(ticketId);
  queueSynthesis(ticketId);
 }

 res.json({
  message: "Message deleted successfully."
 });
});

// ADMIN REMOVES A CUSTOMER MESSAGE AS ABUSIVE.
// A reason is mandatory and saved in the moderation audit log.
router.post(
 "/:id/replies/:replyId/moderate",
 authenticate,
 requireRole("admin"),
 (req, res) => {
  const ticketId = Number(req.params.id);
  const replyId = Number(req.params.replyId);
  const { reason } = req.body;

  if (
   !Number.isInteger(ticketId) ||
   !Number.isInteger(replyId)
  ) {
   return res.status(400).json({
    message: "Invalid ticket or message ID."
   });
  }

  if (
   typeof reason !== "string" ||
   !reason.trim() ||
   reason.trim().length > 500
  ) {
   return res.status(400).json({
    message: "Please provide a reason (maximum 500 characters)."
   });
  }

  const ticket = db.prepare(
   "SELECT * FROM tickets WHERE id = ?"
  ).get(ticketId);

  if (!ticket) {
   return res.status(404).json({ message: "Ticket not found." });
  }

  const reply = db.prepare(`
   SELECT *
   FROM replies
   WHERE id = ? AND ticket_id = ?
  `).get(replyId, ticketId);

  if (
   !reply ||
   reply.sender_type !== "Customer" ||
   reply.is_internal ||
   reply.is_deleted
  ) {
   return res.status(404).json({
    message: "Customer message not found or already removed."
   });
  }

  const now = new Date().toISOString();

  const moderate = db.transaction(() => {
   db.prepare(`
    UPDATE replies
    SET
     message = '',
     is_deleted = 1,
     deleted_at = ?,
     deleted_by = ?
    WHERE id = ? AND ticket_id = ?
   `).run(now, req.user.id, replyId, ticketId);

   db.prepare(`
    INSERT INTO reply_moderation_logs(
     reply_id, ticket_id, moderator_user_id, reason
    )
    VALUES(?, ?, ?, ?)
   `).run(replyId, ticketId, req.user.id, reason.trim());

   refreshTicketActivity(ticketId);
  });

  moderate();

  queueSynthesis(ticketId);

  res.json({
   message: "Customer message removed and moderation reason recorded."
  });
});

module.exports = router;
