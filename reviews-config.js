/*
 * Public Teetop Orb review settings.
 * The Supabase anon/publishable key and Turnstile site key are designed for
 * browser use. NEVER put a Supabase service-role/secret key or Turnstile
 * secret key in this file.
 *
 * Fill these three values after creating the Supabase project and Turnstile
 * widget. Until then, the site shows the review layout but keeps submissions
 * disabled and does not display invented review content.
 */
window.TEETOP_REVIEWS_CONFIG = Object.freeze({
  supabaseUrl: "https://yxjgxurmuwagzjwmthxn.supabase.co",
  supabaseAnonKey: "sb_publishable_PTnk2p1ctG0uFW02hsNy9w_zqlkGOtd",
  turnstileSiteKey: "",
  submitFunctionName: "submit-review"
});