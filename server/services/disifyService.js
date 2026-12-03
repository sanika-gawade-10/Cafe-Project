async function checkEmail(email) {
 const controller = new AbortController();
 const timer = setTimeout(
  () => controller.abort(),
  Number(process.env.DISIFY_TIMEOUT_MS || 7000)
 );

 try {
  const response = await fetch(
   process.env.DISIFY_URL || "https://disify.com/api/email",
   {
    method: "POST",
    redirect: "error",
    headers: {
     "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({ email }),
    signal: controller.signal
   }
  );

  if (!response.ok) {
   return {
    status: "Unknown",
    detail: `Email validation service returned HTTP ${response.status}.`
   };
  }

  const data = await response.json();

  if (typeof data.format !== "boolean") {
   return {
    status: "Unknown",
    detail: "Email validation service returned an unexpected response."
   };
  }

  if (!data.format) {
   return {
    status: "Invalid",
    detail: "Email format was rejected by the validation service."
   };
  }

  if (data.disposable === true) {
   return {
    status: "Suspicious",
    detail: "A disposable email provider was detected."
   };
  }

  if (data.disposable !== false) {
   return {
    status: "Unknown",
    detail: "Disposable-email result was inconclusive."
   };
  }

  return {
   status: "Normal",
   detail: data.dns === false
    ? "No disposable provider detected, but mail DNS could not be confirmed."
    : "No disposable-domain warning detected."
  };

 } catch (error) {
  return {
   status: "Unknown",
   detail: error.name === "AbortError"
    ? "Email validation service timed out."
    : "Email validation service is unavailable."
  };
 } finally {
  clearTimeout(timer);
 }
}

module.exports = checkEmail;
