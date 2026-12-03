import { randomInt } from "crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Single-use free-sample claim code, e.g. GIFT-7KQ2MX. */
export function generateClaimCode(): string {
  let out = "GIFT-";
  for (let i = 0; i < 6; i++) out += ALPHABET.charAt(randomInt(ALPHABET.length));
  return out;
}

/** Gift QR payload. Not a URL on purpose: a normal camera scan does nothing useful. */
export function giftQrPayload(code: string): string {
  return `WHB-GIFT:${code}`;
}
