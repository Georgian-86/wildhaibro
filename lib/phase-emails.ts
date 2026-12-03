import QRCode from "qrcode";
import { getAdminClient } from "@/lib/supabase-admin";
import { getCollege, formatDateTime } from "@/lib/colleges";
import { phase2ClosesAt } from "@/lib/phase";
import { appBaseUrl } from "@/lib/app-url";
import { giftQrPayload } from "@/lib/codes";
import { eventConfig } from "@/config/event";

/**
 * Branded follow-up emails:
 *  - check-in: "Phase 2 unlocked, your free sample is waiting" (drives students to finish Phase 2)
 *  - gift:     "Free sample unlocked" with the gift QR to show at the counter
 * Both are best-effort: failures are logged and never block the scan or the claim.
 */

const ORANGE = "#F0410C";
const INK = "#0F0E0C";
const BONE = "#E4E1D8";
const MUTED = "#A6A39D";

/** Images always come from the live domain: preview deploys sit behind Vercel login. */
const IMG_BASE = (process.env.NEXT_PUBLIC_APP_URL || "https://wildhaibro.vigorspace.co").replace(/\/$/, "");
const BOTTLE_IMG: Record<string, string> = {
  edge: "bottle_edge.jpg",
  king: "bottle_king.jpg",
  icon: "bottle_icon.jpg",
  "hydra-energy": "bottle_hydra.jpg",
  "night-rider": "bottle_nightrider.jpg",
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Attachment = { filename: string; content: string; content_id: string };

async function send(to: string, subject: string, html: string, attachments: Attachment[] = []) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY missing; skipping email:", subject);
    return;
  }
  const from = process.env.RESEND_FROM_EMAIL || "Wild Hai Bro <info@vigorspace.co>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "User-Agent": "WildHaiBroApp/1.0" },
    body: JSON.stringify({ from, to: [to], subject, html, attachments }),
  });
  if (!res.ok) console.error("Resend API error:", subject, await res.json().catch(() => ({})));
}

function shell(preheader: string, body: string) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Wild Hai Bro</title><style>@media only screen and (max-width:480px){.em-outer{padding:8px 0 !important}.em-card{border-left-width:0 !important;border-right-width:0 !important;border-radius:0 !important}.em-body{padding:20px 16px !important}.em-h1{font-size:21px !important}.em-head{padding:10px 16px !important}}</style></head>
<body style="margin:0;padding:0;background-color:${INK};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BONE};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" class="em-outer" style="background-color:${INK};padding:20px 10px;"><tr><td align="center">
<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" class="em-card" style="max-width:540px;background-color:#171614;border:2px solid ${ORANGE};border-radius:4px;overflow:hidden;">
  <tr><td class="em-head" style="background-color:${ORANGE};padding:12px 20px;">
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0"><tr>
      <td style="color:${INK};font-weight:900;font-size:14px;letter-spacing:2px;text-transform:uppercase;">WILD HAI BRO &times; WILD STONE</td>
      <td align="right" style="color:${INK};font-weight:700;font-size:11px;letter-spacing:1px;">KOLKATA CAMPUS TOUR</td>
    </tr></table>
  </td></tr>
  <tr><td class="em-body" style="padding:24px 22px;">${body}
    <p style="margin:24px 0 0 0;color:#737069;font-size:11px;text-align:center;line-height:1.4;">Wild Stone &bull; Wild Hai Bro &times; Vigor Launchpad Kolkata Tour</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function button(href: string, label: string) {
  return `<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin:0 0 24px 0;"><tr><td align="center">
  <a href="${href}" target="_blank" style="display:block;background-color:${ORANGE};color:${INK};font-weight:900;font-size:15px;text-transform:uppercase;letter-spacing:1.5px;text-decoration:none;padding:16px 28px;border-radius:2px;text-align:center;">${label}</a>
</td></tr></table>`;
}

function steps(items: string[]) {
  return `<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#211F1C;border-left:3px solid ${ORANGE};margin:0 0 24px 0;"><tr><td style="padding:14px 16px;">
  ${items.map((t, i) => `<p style="margin:${i ? "8px" : "0"} 0 0 0;color:${MUTED};font-size:13px;line-height:1.45;"><strong style="color:${ORANGE};">${i + 1}.</strong> ${t}</p>`).join("")}
</td></tr></table>`;
}

export function checkInEmailHtml(d: { fullName: string; phase2Url: string; collegeName: string | null; closes: string | null }) {
  const firstName = esc(d.fullName.split(" ")[0] || "there");
  const college = d.collegeName ? { name: d.collegeName } : null;
  const closes = d.closes;
  const phase2Url = d.phase2Url;
  const body = `
    <p style="margin:0 0 6px 0;color:#22c55e;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">&#10003; PHASE 1 DONE &bull; YOU&apos;RE CHECKED IN</p>
    <h1 class="em-h1" style="margin:0 0 14px 0;color:${BONE};font-size:24px;font-weight:900;text-transform:uppercase;line-height:1.15;">${firstName}, YOUR FREE WILD STONE SAMPLE IS WAITING.</h1>
    <p style="margin:0 0 20px 0;color:${MUTED};font-size:14px;line-height:1.5;">
      Phase 2 is now unlocked${college ? ` at <strong style="color:${BONE};">${esc(college.name)}</strong>` : ""}. Two quick steps and a free Wild Stone perfume sample is yours. On the house.
    </p>
    <img src="${IMG_BASE}/campaign/all_bottles.jpg" width="492" alt="Wild Stone perfume range" style="display:block;width:100%;max-width:492px;height:auto;border-radius:4px;margin:0 0 20px 0;">
    ${steps([
      `Post an Instagram story tagging <strong style="color:${BONE};">@wildhaibro</strong> and upload the screenshot.`,
      `Pick the Wild Stone variant you liked best: ${eventConfig.products.map((x) => x.name).join(", ")}.`,
      `Get your gift QR and collect your <strong style="color:${BONE};">free sample</strong> at the counter.`,
    ])}
    ${button(phase2Url, "CLAIM MY FREE SAMPLE &rarr;")}
    ${closes ? `<p style="margin:0 0 8px 0;color:${ORANGE};font-size:12px;font-weight:700;text-align:center;text-transform:uppercase;letter-spacing:1px;">Phase 2 closes ${esc(closes)}. Samples are limited.</p>` : ""}
    <p style="margin:0;color:#737069;font-size:12px;text-align:center;">Bring your crew: every checked-in student gets one free sample.</p>`;
  return shell("Phase 2 is open. Two quick steps to your free Wild Stone sample.", body);
}

export function giftEmailHtml(d: { fullName: string; giftUrl: string; claimCode: string; variant: string }) {
  const claim = { claim_code: d.claimCode, variant: d.variant };
  const firstName = esc(d.fullName.split(" ")[0] || "there");
  const giftUrl = d.giftUrl;
  const product = eventConfig.products.find((x) => x.id === claim.variant);
  const variantName = esc(product?.name || claim.variant);
  const color = product?.color || ORANGE;
  const bottle = BOTTLE_IMG[claim.variant];

  const body = `
    <p style="margin:0 0 6px 0;color:${ORANGE};font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">&#127873; FREE SAMPLE UNLOCKED</p>
    <h1 class="em-h1" style="margin:0 0 14px 0;color:${BONE};font-size:24px;font-weight:900;text-transform:uppercase;line-height:1.15;">RESPECT, ${firstName}. WILD STONE ${variantName.toUpperCase()} IS YOURS.</h1>
    <p style="margin:0 0 20px 0;color:${MUTED};font-size:14px;line-height:1.5;">Show this QR at the Wild Hai Bro sample counter. Staff scan it once and hand over your free sample.</p>
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin:0 0 20px 0;border:2px solid ${color};border-radius:4px;"><tr>
      ${bottle ? `<td width="38%" style="padding:12px;vertical-align:middle;"><img src="${IMG_BASE}/campaign/${bottle}" width="160" alt="Wild Stone ${variantName}" style="display:block;width:100%;max-width:160px;height:auto;border-radius:2px;"></td>` : ""}
      <td style="padding:12px;vertical-align:middle;">
        <p style="margin:0;color:#737069;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Your pick</p>
        <p style="margin:2px 0 10px 0;color:${BONE};font-size:20px;font-weight:900;text-transform:uppercase;">${variantName}</p>
        <p style="margin:0;color:#737069;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Gift code</p>
        <p style="margin:2px 0 0 0;color:${ORANGE};font-size:20px;font-weight:900;font-family:monospace;letter-spacing:2px;">${esc(claim.claim_code)}</p>
      </td>
    </tr></table>
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin:0 0 20px 0;"><tr>
      <td align="center" style="background-color:${BONE};padding:16px;border-radius:4px;">
        <img src="cid:gift-qr" width="220" height="220" alt="Your free sample QR code" style="display:block;width:220px;height:220px;margin:0 auto;">
        <div style="margin-top:8px;color:${INK};font-family:monospace;font-size:12px;font-weight:700;letter-spacing:2px;">SHOW AT THE SAMPLE COUNTER &bull; ${esc(claim.claim_code)}</div>
      </td>
    </tr></table>
    ${button(giftUrl, "OPEN MY GIFT &rarr;")}
    <p style="margin:0;color:#737069;font-size:12px;text-align:center;">One sample per person. This code works once.</p>`;
  return shell(`Your gift code ${claim.claim_code}. Show the QR at the sample counter.`, body);
}

async function loadParticipant(participantId: string) {
  const { data } = await getAdminClient()
    .from("participants")
    .select("email, full_name, pass_token, college_id")
    .eq("id", participantId)
    .maybeSingle();
  return data;
}

/** Sent when staff mark the student present. Pushes them to finish Phase 2 and grab the free sample. */
export async function sendCheckInEmail(participantId: string) {
  try {
    const p = await loadParticipant(participantId);
    if (!p?.email) return;
    const college = await getCollege(p.college_id).catch(() => null);
    const html = checkInEmailHtml({
      fullName: p.full_name || "",
      phase2Url: `${appBaseUrl()}/s/${p.pass_token}`,
      collegeName: college?.name ?? null,
      closes: college ? formatDateTime(phase2ClosesAt({ endsAt: college.endsAt, graceMinutes: college.graceMinutes }).toISOString()) : null,
    });
    await send(p.email, "You're in! Your free Wild Stone sample is unlocked 🎁", html);
  } catch (e) {
    console.error("sendCheckInEmail failed:", e);
  }
}

/** Sent when the student picks their variant: the gift QR to show at the sample counter. */
export async function sendGiftEmail(participantId: string) {
  try {
    const p = await loadParticipant(participantId);
    if (!p?.email) return;
    const { data: claim } = await getAdminClient()
      .from("gift_claims")
      .select("claim_code, variant, voided_at, redeemed_at")
      .eq("participant_id", participantId)
      .maybeSingle();
    if (!claim || claim.voided_at || claim.redeemed_at) return;

    const product = eventConfig.products.find((x) => x.id === claim.variant);
    const qr = await QRCode.toBuffer(giftQrPayload(claim.claim_code), { type: "png", width: 440, margin: 2, errorCorrectionLevel: "M" });
    const html = giftEmailHtml({ fullName: p.full_name || "", giftUrl: `${appBaseUrl()}/s/${p.pass_token}`, claimCode: claim.claim_code, variant: claim.variant });
    await send(p.email, `Free sample unlocked: Wild Stone ${product?.name || claim.variant} 🎁 [${claim.claim_code}]`, html, [
      { filename: "gift-qr.png", content: qr.toString("base64"), content_id: "gift-qr" },
    ]);
  } catch (e) {
    console.error("sendGiftEmail failed:", e);
  }
}
