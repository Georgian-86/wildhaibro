// Remembers the student's pass on this device so they can get back to it without the email.
// Browser storage only; every read/write is guarded (private mode, blocked storage).
const KEY = "whb_pass_token";
const TOKEN = /^wld_[a-z0-9]{4,40}$/;

export function savePassToken(token: string) {
  if (!TOKEN.test(token)) return;
  try {
    localStorage.setItem(KEY, token);
  } catch {
    /* storage unavailable */
  }
}

export function getSavedPassToken(): string | null {
  try {
    const t = localStorage.getItem(KEY);
    return t && TOKEN.test(t) ? t : null;
  } catch {
    return null;
  }
}
