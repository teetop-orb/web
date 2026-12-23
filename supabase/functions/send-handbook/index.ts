const ALLOWED_ORIGINS = new Set([
  "https://teetoporb.com",
  "https://www.teetoporb.com"
]);

const HANDBOOK_BUCKET = "private-handbook-documents";
const HANDBOOK_OBJECT = "student-handbook.pdf";
const HANDBOOK_FILENAME = "Teetop Orb Academy - Student Handbook.pdf";

const json = (body: Record<string, unknown>, status = 200, origin = "https://teetoporb.com") =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
      "Cache-Control": "no-store"
    }
  });

const sha256 = async (value: string): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

const readServerKey = (): { apiKey: string; authorization: string } => {
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS") || "";
  if (secretKeysRaw) {
    try {
      const keys = JSON.parse(secretKeysRaw);
      const key = typeof keys.default === "string" ? keys.default : "";
      if (key.startsWith("sb_secret_")) return { apiKey: key, authorization: "" };
    } catch (_) {
      console.error("Supabase secret-key environment variable is not valid JSON.");
    }
  }

  const legacyKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (legacyKey) return { apiKey: legacyKey, authorization: "Bearer " + legacyKey };
  return { apiKey: "", authorization: "" };
};

const restRequest = async (
  projectUrl: string,
  apiKey: string,
  authorization: string,
  path: string,
  init: RequestInit = {}
): Promise<Response> => {
  const headers = new Headers(init.headers || {});
  headers.set("apikey", apiKey);
  if (authorization) headers.set("Authorization", authorization);
  return fetch(projectUrl + path, { ...init, headers });
};

const toBase64 = (bytes: Uint8Array): string => {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
};

const updateRequestStatus = async (
  projectUrl: string,
  serverKey: { apiKey: string; authorization: string },
  id: string,
  patch: Record<string, unknown>
): Promise<void> => {
  const update = await restRequest(
    projectUrl,
    serverKey.apiKey,
    serverKey.authorization,
    "/rest/v1/handbook_downloads?id=eq." + encodeURIComponent(id),
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(patch)
    }
  );
  if (!update.ok) console.error("Handbook request status update failed:", update.status);
};

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin") || "";
  if (request.method === "OPTIONS") {
    if (!ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Vary": "Origin"
      }
    });
  }

  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "This website is not allowed to request the handbook." }, 403);
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 10000) return json({ error: "The request is too large." }, 413, origin);

  const projectUrl = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
  const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY") || "";
  const resendApiKey = Deno.env.get("RESEND_API_KEY") || "";
  const fromEmail = Deno.env.get("HANDBOOK_FROM_EMAIL") || "";
  const serverKey = readServerKey();
  const rateSalt = Deno.env.get("HANDBOOK_RATE_LIMIT_SALT") || serverKey.apiKey;

  if (!projectUrl || !turnstileSecret || !resendApiKey || !fromEmail || !serverKey.apiKey || !rateSalt) {
    return json({
      error: "Handbook email delivery is being configured. Please try again a little later."
    }, 503, origin);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch (_) {
    return json({ error: "Enter a valid email address and try again." }, 400, origin);
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const turnstileToken = typeof body.turnstileToken === "string" ? body.turnstileToken : "";
  const website = typeof body.website === "string" ? body.website.trim() : "";

  // Quietly accept honeypot submissions without sending email or saving data.
  if (website) return json({ success: true, message: "Please check your inbox for the handbook." }, 200, origin);

  const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
  if (email.length < 6 || email.length > 254 || !emailPattern.test(email)) {
    return json({ error: "Please enter a valid email address." }, 400, origin);
  }
  if (!turnstileToken || turnstileToken.length > 2048) {
    return json({ error: "Complete the security check before requesting the handbook." }, 400, origin);
  }

  try {
    const ip = (
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0] ||
      ""
    ).trim();
    if (!ip || ip.toLowerCase() === "unknown") {
      return json({ error: "We could not verify this request. Please try again." }, 503, origin);
    }

    const verificationBody = new URLSearchParams({
      secret: turnstileSecret,
      response: turnstileToken,
      remoteip: ip
    });
    const verificationResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: verificationBody,
      signal: AbortSignal.timeout(8000)
    });
    if (!verificationResponse.ok) {
      return json({ error: "The security check could not be verified. Please try again." }, 502, origin);
    }

    const verification = await verificationResponse.json();
    const expectedHostname = new URL(origin).hostname;
    if (!verification.success || verification.hostname !== expectedHostname || verification.action !== "student_handbook") {
      return json({ error: "The security check failed. Please complete it again." }, 400, origin);
    }

    const fingerprint = await sha256("teetop-student-handbook|" + ip + "|" + rateSalt);
    const rateResponse = await restRequest(
      projectUrl,
      serverKey.apiKey,
      serverKey.authorization,
      "/rest/v1/rpc/consume_handbook_request_rate_limit",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ p_fingerprint: fingerprint, p_max_per_hour: 3 })
      }
    );
    if (!rateResponse.ok) {
      console.error("Handbook rate-limit check failed:", rateResponse.status);
      return json({ error: "The handbook service is temporarily unavailable. Please try again later." }, 503, origin);
    }
    if (await rateResponse.json() !== true) {
      return json({ error: "Too many requests from this connection. Please try again later." }, 429, origin);
    }

    const recentQuery = new URLSearchParams({
      select: "id",
      email: "eq." + email,
      requested_at: "gte." + new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      email_status: "in.(pending,sent)",
      limit: "1"
    });
    const recentResponse = await restRequest(
      projectUrl,
      serverKey.apiKey,
      serverKey.authorization,
      "/rest/v1/handbook_downloads?" + recentQuery.toString(),
      { method: "GET" }
    );
    if (!recentResponse.ok) {
      console.error("Handbook duplicate check failed:", recentResponse.status);
      return json({ error: "The handbook service is temporarily unavailable. Please try again later." }, 503, origin);
    }
    const recentRows = await recentResponse.json();
    if (Array.isArray(recentRows) && recentRows.length) {
      return json({ error: "A handbook copy was requested for this email recently. Please check your inbox, including spam." }, 429, origin);
    }

    const insertResponse = await restRequest(
      projectUrl,
      serverKey.apiKey,
      serverKey.authorization,
      "/rest/v1/handbook_downloads",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify({ email, email_status: "pending" })
      }
    );
    if (!insertResponse.ok) {
      console.error("Handbook request insert failed:", insertResponse.status);
      return json({ error: "Your request could not be recorded. Please try again later." }, 503, origin);
    }
    const insertedRows = await insertResponse.json();
    const inserted = Array.isArray(insertedRows) ? insertedRows[0] : null;
    const requestId = typeof inserted?.id === "string" ? inserted.id : "";
    if (!requestId) {
      return json({ error: "Your request could not be completed. Please try again." }, 503, origin);
    }

    const handbookResponse = await restRequest(
      projectUrl,
      serverKey.apiKey,
      serverKey.authorization,
      "/storage/v1/object/" + HANDBOOK_BUCKET + "/" + HANDBOOK_OBJECT,
      { method: "GET" }
    );
    if (!handbookResponse.ok) {
      console.error("Private handbook file is unavailable:", handbookResponse.status);
      await updateRequestStatus(projectUrl, serverKey, requestId, {
        email_status: "failed",
        failure_code: "handbook_file_unavailable"
      });
      return json({ error: "The handbook file is being prepared. Please try again shortly." }, 503, origin);
    }

    const handbookBytes = new Uint8Array(await handbookResponse.arrayBuffer());
    if (!handbookBytes.length || handbookBytes.length > 3 * 1024 * 1024) {
      console.error("Private handbook PDF has an unexpected size:", handbookBytes.length);
      await updateRequestStatus(projectUrl, serverKey, requestId, {
        email_status: "failed",
        failure_code: "handbook_file_invalid"
      });
      return json({ error: "The handbook file is temporarily unavailable. Please try again later." }, 503, origin);
    }
    const handbookContent = toBase64(handbookBytes);

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + resendApiKey,
        "Content-Type": "application/json",
        "Idempotency-Key": "teetop-handbook-" + requestId
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: "Your Teetop Orb Academy Student Handbook",
        html: `<!doctype html>
<html><body style="margin:0;padding:28px;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;color:#122b4b">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden">
    <div style="padding:26px 30px;background:#0b2852;color:#ffffff">
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#b9d0ef">TEETOP ORB ACADEMY</p>
      <h1 style="margin:0;font-size:26px;line-height:1.2">Your Student Handbook is ready.</h1>
    </div>
    <div style="padding:30px">
      <p style="margin:0 0 14px;font-size:15px;line-height:1.7">Thank you for requesting the Teetop Orb Academy Student Handbook.</p>
      <p style="margin:0 0 22px;font-size:15px;line-height:1.7">The PDF is attached to this email so you can keep it and refer to it when you need it.</p>
      <p style="margin:0 0 24px;font-size:15px;line-height:1.7"><strong>Your PDF copy is attached.</strong> Save the attachment to your phone or computer so you can refer to it whenever you need it.</p>
      <p style="margin:0;color:#65758a;font-size:12px;line-height:1.7">This is a one-time handbook delivery email. Your address is not being added to a marketing mailing list.</p>
    </div>
  </div>
</body></html>`,
        text: "Thank you for requesting the Teetop Orb Academy Student Handbook. Your PDF copy is attached to this email.\n\nThis is a one-time handbook delivery email. Your address is not being added to a marketing mailing list.",
        attachments: [{
          filename: HANDBOOK_FILENAME,
          content: handbookContent,
          content_type: "application/pdf"
        }]
      })
    });

    const emailResult = await emailResponse.json().catch(() => ({}));
    if (!emailResponse.ok || typeof emailResult.id !== "string") {
      console.error("Resend handbook email failed:", emailResponse.status, emailResult?.message || emailResult?.name || "Unknown provider error");
      await updateRequestStatus(projectUrl, serverKey, requestId, {
        email_status: "failed",
        failure_code: "email_provider_error"
      });
      return json({ error: "We recorded your request, but could not send the email just now. Please try again later." }, 502, origin);
    }

    await updateRequestStatus(projectUrl, serverKey, requestId, {
      email_status: "sent",
      email_sent_at: new Date().toISOString(),
      provider_message_id: emailResult.id,
      failure_code: null
    });

    return json({
      success: true,
      message: "Your handbook has been emailed. Please check your inbox and spam folder."
    }, 200, origin);
  } catch (error) {
    console.error("Handbook email request failed:", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "The handbook service is temporarily unavailable. Please try again later." }, 503, origin);
  }
});
