export type ScanPayload =
  | { kind: "pass-token"; token: string }
  | { kind: "pass-code"; code: string }
  | { kind: "gift"; code: string }
  | { kind: "unknown" };

const TOKEN = /^wld_[a-z0-9]{4,40}$/;
const PASS_CODE = /^WILD-[A-Z0-9]{4}$/;
const GIFT_CODE = /^GIFT-[A-Z0-9]{6}$/;

/** Turn whatever the scanner read (or staff typed) into a lookup key. */
export function parseScan(raw: string): ScanPayload {
  const s = (raw || "").trim();
  if (!s) return { kind: "unknown" };

  if (/^WHB-GIFT:/i.test(s)) {
    const code = s.slice(9).trim().toUpperCase();
    return GIFT_CODE.test(code) ? { kind: "gift", code } : { kind: "unknown" };
  }
  const upper = s.toUpperCase();
  if (GIFT_CODE.test(upper)) return { kind: "gift", code: upper };
  if (PASS_CODE.test(upper)) return { kind: "pass-code", code: upper };
  if (TOKEN.test(s)) return { kind: "pass-token", token: s };

  // Pass QR (new: /pass/{token}) or legacy QR (/s/{token}).
  try {
    const url = new URL(s);
    const m = url.pathname.match(/^\/(?:pass|s)\/(wld_[a-z0-9]{4,40})\/?$/);
    if (m) return { kind: "pass-token", token: m[1] };
  } catch {
    /* not a URL */
  }
  return { kind: "unknown" };
}
