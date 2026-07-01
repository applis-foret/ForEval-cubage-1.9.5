// ForEval Cubage — configuration Supabase
// Version 1.9.5 — Trace de parcours GPS + authentification et licences
//
// IMPORTANT :
// - SUPABASE_URL n'est pas un secret.
// - SUPABASE_ANON_KEY / PUBLISHABLE_KEY est une clé publique utilisable côté navigateur.
// - Ne jamais mettre ici la service_role key, la secret key, le mot de passe de base ou le JWT secret.

window.FOREVAL_CONFIG = {
  SUPABASE_URL: "https://cunaxifbunsoqocjdqcz.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_lQ8hSKJMljAYw7imvVNJ4Q_GbSKVbo6",
  OFFLINE_DAYS: 30,
  MAX_DEVICES: 3
};
