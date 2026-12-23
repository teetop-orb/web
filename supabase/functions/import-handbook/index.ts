const ALLOWED_ORIGINS = new Set([
  "https://teetoporb.com",
  "https://www.teetoporb.com"
]);
const BUCKET = "private-handbook-documents";
const OBJECT_PATH = "student-handbook.pdf";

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

const readServerKey = (): { apiKey: string; authorization: string } => {
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS") || "";
  if (raw) {
    try {
      const keys = JSON.parse(raw);
      const key = typeof keys.default === "string" ? keys.default : "";
      if (key.startsWith("sb_secret_")) return { apiKey: key, authorization: "" };
    } catch (_) {}
  }
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  return legacy ? { apiKey: legacy, authorization: "Bearer " + legacy } : { apiKey: "", authorization: "" };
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
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "This website is not allowed to import the handbook." }, 403);
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);

  const projectUrl = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
  const publishableKey = request.headers.get("apikey") || "";
  const authorization = request.headers.get("authorization") || "";
  const serverKey = readServerKey();

  if (!projectUrl || !publishableKey || !authorization.startsWith("Bearer ") || !serverKey.apiKey) {
    return json({ error: "Administrator verification is unavailable." }, 503, origin);
  }

  try {
    // Verify the signed-in user with Supabase Auth, then confirm membership in review_admins.
    const userResponse = await fetch(projectUrl + "/auth/v1/user", {
      headers: { apikey: publishableKey, Authorization: authorization }
    });
    if (!userResponse.ok) return json({ error: "Please sign in to the review administration page again." }, 401, origin);
    const user = await userResponse.json();
    if (!user || typeof user.id !== "string") return json({ error: "Your administrator account could not be verified." }, 401, origin);

    const membershipResponse = await fetch(
      projectUrl + "/rest/v1/review_admins?select=user_id&user_id=eq." + encodeURIComponent(user.id),
      { headers: { apikey: publishableKey, Authorization: authorization } }
    );
    if (!membershipResponse.ok) return json({ error: "Administrator access could not be checked." }, 503, origin);
    const membership = await membershipResponse.json();
    if (!Array.isArray(membership) || !membership.length) {
      return json({ error: "Only an authorised review administrator can secure the handbook file." }, 403, origin);
    }

    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > 3 * 1024 * 1024) return json({ error: "The handbook file is larger than expected." }, 413, origin);
    const fileBytes = new Uint8Array(await request.arrayBuffer());
    if (!fileBytes.length || fileBytes.length > 3 * 1024 * 1024) {
      return json({ error: "The handbook PDF is empty or larger than expected." }, 400, origin);
    }
    const signature = new TextDecoder().decode(fileBytes.subarray(0, 5));
    if (signature !== "%PDF-") return json({ error: "The uploaded file is not a valid PDF." }, 400, origin);

    const storageHeaders = new Headers({
      apikey: serverKey.apiKey
    });
    if (serverKey.authorization) storageHeaders.set("Authorization", serverKey.authorization);

    const bucketResponse = await fetch(projectUrl + "/storage/v1/bucket", {
      method: "POST",
      headers: { ...Object.fromEntries(storageHeaders), "Content-Type": "application/json" },
      body: JSON.stringify({
        id: BUCKET,
        name: BUCKET,
        public: false,
        file_size_limit: 3145728,
        allowed_mime_types: ["application/pdf"]
      })
    });
    if (!bucketResponse.ok) {
      const message = await bucketResponse.text();
      const alreadyExists = bucketResponse.status === 409 || /already exists|duplicate/i.test(message);
      if (!alreadyExists) {
        console.error("Private handbook bucket creation failed:", bucketResponse.status, message.slice(0, 500));
        return json({ error: "Private file storage could not be prepared. Please try again." }, 503, origin);
      }
    }

    const uploadHeaders = new Headers(storageHeaders);
    uploadHeaders.set("Content-Type", "application/pdf");
    uploadHeaders.set("x-upsert", "true");
    uploadHeaders.set("Cache-Control", "no-store");
    const uploadResponse = await fetch(
      projectUrl + "/storage/v1/object/" + BUCKET + "/" + OBJECT_PATH,
      { method: "POST", headers: uploadHeaders, body: fileBytes }
    );
    if (!uploadResponse.ok) {
      const message = await uploadResponse.text();
      console.error("Private handbook upload failed:", uploadResponse.status, message.slice(0, 500));
      return json({ error: "The handbook could not be copied into private storage." }, 503, origin);
    }

    return json({
      success: true,
      message: "The Student Handbook PDF is now stored in a private Supabase bucket. The public website copy can now be removed.",
      bucket: BUCKET,
      object: OBJECT_PATH,
      bytes: fileBytes.length
    }, 200, origin);
  } catch (error) {
    console.error("Handbook private-storage import failed:", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "The private handbook storage step could not be completed. Please try again." }, 503, origin);
  }
});
