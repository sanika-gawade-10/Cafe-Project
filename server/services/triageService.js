
const db = require("../config/db");
const { synthesizeTicket } = require("./aiService");

const activeSynthesis = new Map();

async function performSynthesis(ticketId) {
 const ticket = db.prepare("SELECT * FROM tickets WHERE id = ?").get(ticketId);

 if (!ticket) {
  throw new Error("Ticket not found.");
 }

 // Only active public conversation messages are included in AI synthesis.
 const replies = db.prepare(`
  SELECT sender_type, message, is_internal
  FROM replies
  WHERE ticket_id = ?
    AND is_internal = 0
    AND is_deleted = 0
  ORDER BY id
 `).all(ticketId);

 db.prepare(`
  UPDATE tickets
  SET synthesis_status = 'Processing'
  WHERE id = ?
 `).run(ticketId);

 try {
  const result = await synthesizeTicket(ticket, replies);

  const saveResult = db.transaction(() => {
   db.prepare(`
    UPDATE tickets
    SET
     ai_summary = ?,
     ai_priority = ?,
     priority = CASE WHEN priority_source = 'Admin' THEN priority ELSE ? END,
     priority_updated_at = CASE WHEN priority_source = 'Admin' THEN priority_updated_at ELSE CURRENT_TIMESTAMP END,
     synthesis_cost = ?,
     input_tokens = ?,
     output_tokens = ?,
     total_synthesis_cost = CASE
      WHEN ? IS NULL OR total_synthesis_cost IS NULL THEN NULL
      ELSE total_synthesis_cost + ?
     END,
     total_input_tokens = CASE
      WHEN ? IS NULL THEN total_input_tokens
      ELSE COALESCE(total_input_tokens, 0) + ?
     END,
     total_output_tokens = CASE
      WHEN ? IS NULL THEN total_output_tokens
      ELSE COALESCE(total_output_tokens, 0) + ?
     END,
     synthesis_count = COALESCE(synthesis_count, 0) + 1,
     synthesis_status = 'Completed'
    WHERE id = ?
   `).run(
    result.summary,
    result.priority,
    result.priority,
    result.cost,
    result.inputTokens,
    result.outputTokens,
    result.cost,
    result.cost,
    result.inputTokens,
    result.inputTokens,
    result.outputTokens,
    result.outputTokens,
    ticketId
   );

   db.prepare(`
    INSERT INTO ai_synthesis_runs(
     ticket_id, status, input_tokens, output_tokens,
     cost, suggested_priority
    )
    VALUES(?, 'Completed', ?, ?, ?, ?)
   `).run(
    ticketId,
    result.inputTokens,
    result.outputTokens,
    result.cost,
    result.priority
   );
  });

  saveResult();

  console.log(
   `[AI synthesis] Ticket #${ticketId} completed. ` +
   `Input: ${result.inputTokens ?? "unavailable"}, ` +
   `Output: ${result.outputTokens ?? "unavailable"}`
  );

  return result;

 } catch (error) {
  db.prepare(`
   UPDATE tickets
   SET synthesis_status = 'Failed'
   WHERE id = ?
  `).run(ticketId);

  db.prepare(`
   INSERT INTO ai_synthesis_runs(ticket_id, status, error_message)
   VALUES(?, 'Failed', ?)
  `).run(ticketId, String(error.message || "AI synthesis failed.").slice(0, 500));

  console.error(`AI synthesis failed for ticket #${ticketId}:`, error.message);
  throw error;
 }
}

function updateNotificationResults(notificationIds, result, failed = false) {
 if (!notificationIds.length) return;

 const priority = db.prepare(
  "SELECT priority FROM tickets WHERE id = ?"
 ).get(result?.ticketId || 0)?.priority || "Medium";

 const update = db.prepare(`
  UPDATE notifications
  SET priority = ?, synthesis_status = ?
  WHERE id = ?
 `);

 const findNotification = db.prepare(`
  SELECT n.id, n.ticket_id, n.subject, n.customer_email, n.reply_snippet,
         n.priority, n.synthesis_status
  FROM notifications n
  WHERE n.id = ?
 `);

 const transaction = db.transaction(ids => {
  for (const id of ids) {
   update.run(priority, failed ? "Failed" : "Completed", id);
  }
 });

 transaction(notificationIds);

 for (const id of notificationIds) {
  const notification = findNotification.get(id);
  if (!notification) continue;

  console.log(
   `[Agent notification] Ticket #${notification.ticket_id} | ` +
   `${notification.subject} | ${notification.customer_email} | ` +
   `Reply: ${notification.reply_snippet} | ` +
   `Updated priority: ${notification.priority}`
  );
 }
}

async function executeJob(ticketId, job, throwOnFailure = false) {
 let lastResult = null;
 let lastError = null;

 while (true) {
  job.rerun = false;
  const currentNotificationIds = job.notificationIds.splice(0);
  let result = null;
  let failed = false;

  try {
   result = await performSynthesis(ticketId);
   lastResult = result;
   lastError = null;
  } catch (error) {
   failed = true;
   lastError = error;
  }

  updateNotificationResults(
   currentNotificationIds,
   result ? { ...result, ticketId } : { ticketId },
   failed
  );

  if (!job.rerun && job.notificationIds.length === 0) break;
 }

 if (throwOnFailure && lastError) throw lastError;
 return lastResult;
}

function queueSynthesis(ticketId, notificationId) {
 let job = activeSynthesis.get(ticketId);

 if (job) {
  if (notificationId) job.notificationIds.push(notificationId);
  job.rerun = true;
  return;
 }

 job = {
  rerun: false,
  notificationIds: notificationId ? [notificationId] : []
 };

 activeSynthesis.set(ticketId, job);

 executeJob(ticketId, job)
  .catch(error => console.error(`Background synthesis job failed for ticket #${ticketId}:`, error.message))
  .finally(() => {
   activeSynthesis.delete(ticketId);
  });
}

async function retrySynthesis(ticketId) {
 const id = Number(ticketId);

 if (activeSynthesis.has(id)) {
  throw new Error("Synthesis is already running for this ticket.");
 }

 const ticket = db.prepare("SELECT * FROM tickets WHERE id = ?").get(id);

 if (!ticket) {
  throw new Error("Ticket not found.");
 }

 if (ticket.synthesis_status !== "Failed") {
  throw new Error("Only failed AI synthesis can be retried.");
 }

 const job = { rerun: false, notificationIds: [] };
 activeSynthesis.set(id, job);

 try {
  return await executeJob(id, job, true);
 } finally {
  activeSynthesis.delete(id);
 }
}

module.exports = {
 queueSynthesis,
 retrySynthesis,
 performSynthesis
};
