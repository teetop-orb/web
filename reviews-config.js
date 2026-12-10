/*
 * Public Teetop Orb review settings.
 * The Supabase anon/publishable key and Turnstile site key are designed for
 * browser use. NEVER put a Supabase service-role/secret key or Turnstile
 * secret key in this file.
 *
 * The Supabase project URL and publishable key are configured.
 * Add the public Cloudflare Turnstile site key here after creating the widget.
 * The private Turnstile secret belongs in Supabase Edge Function Secrets.
 */
window.TEETOP_REVIEWS_CONFIG = Object.freeze({
  supabaseUrl: "https://yxjgxurmuwagzjwmthxn.supabase.co",
  supabaseAnonKey: "sb_publishable_PTnk2p1ctG0uFW02hsNy9w_zqlkGOtd",
  turnstileSiteKey: "0x4AAAAAAGpT_9B_-KsDfFlT",
  submitFunctionName: "submit-review"
});