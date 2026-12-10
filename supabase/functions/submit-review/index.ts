import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set([
  "https://teetoporb.com",
  "https://www.teetoporb.com"
]);

const ALLOWED_PROGRAMMES = new Set([
  "Computer Literacy & Microsoft Office Applications",
  "Web Design (E-commerce)",
  "Web Design (Coding)",
  "Graphics Design & Photoshop",
  "Content Creation & Digital Storytelling",
  "Branding, Graphic Production & Printing",
  "Digital Marketing & Product Design",
  "Business Startup & Entrepreneurship",
  "Virtual Assistant Training",
  "Business Registration, Trademark & Compliance Training",
  "Professional Writing & Business Communication",
  "Leadership & Professional Development",
  "Career Coaching & Development",
  "Freelancing & Remote Work",
  "Mentorship Hub",
  "HND to B.Sc. Conversion Programme"
]);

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
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "This website is not allowed to submit reviews." }, 403);

  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 12000) return json({ error: "The submission is too large." }, 413, origin);

  const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY") || "";
  const rateSalt = Deno.env.get("REVIEW_RATE_LIMIT_SALT") || "";
  const projectUrl = Deno.env.get("SUPABASE_URL") || "";
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS") || "";
  let serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!serviceRoleKey && secretKeysRaw) {
    try {
      const keys = JSON.parse(secretKeysRaw);
      serviceRoleKey = String(keys.default || "");
    } catch (_) { /* Report a generic setup error below. */ }
  }

  if (!turnstileSecret || !rateSalt || !projectUrl || !serviceRoleKey) {
    return json({ error: "The secure review service is not fully configured yet." }, 503, origin);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch (_) {
    return json({ error: "Please check the review form and try again." }, 400, origin);
  }

  const studentName = typeof body.studentName === "string" ? body.studentName.trim() : "";
  const programme = typeof body.programme === "string" ? body.programme.trim() : "";
  const reviewText = typeof body.reviewText === "string" ? body.reviewText.trim() : "";
  const rating = Number(body.rating);
  const turnstileToken = typeof body.turnstileToken === "string" ? body.turnstileToken : "";
  const consent = body.consent === true;
  const website = typeof body.website === "string" ? body.website.trim() : "";

  if (website) return json({ error: "The submission could not be accepted." }, 400, origin);
  if (studentName.length < 2 || studentName.length > 70) return json({ error: "Enter a name between 2 and 70 characters." }, 400, origin);
  if (!ALLOWED_PROGRAMMES.has(programme)) return json({ error: "Please select a programme from the list." }, 400, origin);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json({ error: "Please select a rating from 1 to 5 stars." }, 400, origin);
  if (reviewText.length < 20 || reviewText.length > 1200) return json({ error: "Your review must contain 20 to 1,200 characters." }, 400, origin);
  if (!consent) return json({ error: "Please confirm that your review may be published." }, 400, origin);
  if (!turnstileToken || turnstileToken.length > 2048) return json({ error: "Please complete the security check again." }, 400, origin);

  try {
    const ip = (request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0] || "unknown").trim();
    const verifyBody = new URLSearchParams({ secret: turnstileSecret, response: turnstileToken });
    if (ip && ip !== "unknown") verifyBody.set("remoteip", ip);
    const verifyResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: verifyBody,
      signal: AbortSignal.timeout(8000)
    });
    if (!verifyResponse.ok) return json({ error: "The security check could not be verified. Please try again." }, 502, origin);
    const verification = await verifyResponse.json();
    const expectedHostname = new URL(origin).hostname;
    if (!verification.success || verification.hostname !== expectedHostname || (verification.action && verification.action !== "student_review")) {
      return json({ error: "The security check failed. Please complete it again." }, 400, origin);
    }

    const fingerprint = await sha256(ip + "|" + rateSalt);
    const supabase = createClient(projectUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const { data: allowed, error: rateError } = await supabase.rpc("consume_review_rate_limit", {
      p_fingerprint: fingerprint,
      p_max_per_hour: 3
    });
    if (rateError) {
      console.error("Review rate-limit check failed:", rateError.message);
      return json({ error: "The review service is temporarily unavailable. Please try again later." }, 503, origin);
    }
    if (allowed !== true) return json({ error: "You have reached the review submission limit. Please try again later." }, 429, origin);

    const duplicateSince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data: duplicate, error: duplicateError } = await supabase
      .from("student_reviews")
      .select("id")
      .eq("programme", programme)
      .eq("student_name", studentName)
      .eq("review_text", reviewText)
      .gte("created_at", duplicateSince)
      .limit(1);
    if (duplicateError) {
      console.error("Review duplicate check failed:", duplicateError.message);
      return json({ error: "The review service is temporarily unavailable. Please try again later." }, 503, origin);
    }
    if (duplicate && duplicate.length) return json({ error: "This review appears to have already been submitted." }, 409, origin);

    const { data, error } = await supabase
      .from("student_reviews")
      .insert({
        student_name: studentName,
        programme,
        rating,
        review_text: reviewText,
        status: "published"
      })
      .select("id")
      .single();

    if (error) {
      console.error("Review insert failed:", error.message);
      return json({ error: "Your review could not be saved. Please try again later." }, 503, origin);
    }

    return json({ success: true, id: data.id, message: "Thank you. Your review has been published." }, 201, origin);
  } catch (error) {
    console.error("Review submission failed:", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "The review service is temporarily unavailable. Please try again later." }, 503, origin);
  }
});
